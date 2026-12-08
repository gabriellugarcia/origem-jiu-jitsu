// Servidor HTTP do app ORIGEM: arquivos estáticos + API JSON.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  db, pronto, hashSenha, conferirSenha, gerarSenha, gerarUsername,
  hoje, agora, mesAtual, somaMes, gerarMensalidades, statusMensalidade, getConfig,
} = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, '..', 'public');
const SESSAO_DIAS = 30;
// Atrás de um proxy (Railway, Render, Nginx…) o IP real e o protocolo vêm nos cabeçalhos X-Forwarded-*.
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const ehHttps = req => req.socket.encrypted || (TRUST_PROXY && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');
const ipDe = req => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress;
const cookieSessao = (req, valor, maxAge) => `origem_sessao=${valor}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${ehHttps(req) ? '; Secure' : ''}`;

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const falha = (status, msg) => { throw new HttpError(status, msg); };

// ---------- roteador ----------
const rotas = [];
function rota(metodo, padrao, papel, fn) {
  const nomes = [];
  const re = new RegExp('^' + padrao.replace(/:(\w+)/g, (_, n) => { nomes.push(n); return '([^/]+)'; }) + '$');
  rotas.push({ metodo, re, nomes, papel, fn });
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = '';
    req.on('data', c => { dados += c; if (dados.length > 1e6) { reject(new HttpError(413, 'Corpo muito grande')); req.destroy(); } });
    req.on('end', () => {
      if (!dados) return resolve({});
      try { resolve(JSON.parse(dados)); } catch { reject(new HttpError(400, 'JSON inválido')); }
    });
    req.on('error', reject);
  });
}

function lerCookie(req, nome) {
  const c = req.headers.cookie || '';
  const m = c.split(';').map(s => s.trim()).find(s => s.startsWith(nome + '='));
  return m ? decodeURIComponent(m.slice(nome.length + 1)) : null;
}

async function usuarioDaSessao(req) {
  const token = lerCookie(req, 'origem_sessao');
  if (!token) return null;
  const s = await db.prepare(`SELECT u.* FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token = ? AND s.expira > ?`).get(token, Date.now());
  return s || null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.webp': 'image/webp',
};

function servirEstatico(req, res, url) {
  let arquivo = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));
  if (!arquivo.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) arquivo = path.join(PUBLIC, 'index.html');
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(arquivo).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(arquivo).pipe(res);
}

function json(res, status, corpo, extras = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extras });
  res.end(JSON.stringify(corpo));
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (ehHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  // Em produção, manda quem chegou por http para https.
  if (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'http' && url.pathname !== '/api/saude') {
    res.writeHead(301, { Location: `https://${req.headers.host}${req.url}` });
    return res.end();
  }
  if (!url.pathname.startsWith('/api/')) return servirEstatico(req, res, url);
  try {
    // Bloqueia pedidos que alteram dados vindos de outros sites.
    if (req.method !== 'GET' && req.headers.origin) {
      let host = '';
      try { host = new URL(req.headers.origin).host; } catch {}
      if (host !== req.headers.host) falha(403, 'Origem não permitida');
    }
    const r = rotas.find(r => r.metodo === req.method && r.re.test(url.pathname));
    if (!r) falha(404, 'Rota não encontrada');
    const params = {};
    url.pathname.match(r.re).slice(1).forEach((v, i) => { params[r.nomes[i]] = decodeURIComponent(v); });
    const usuario = await usuarioDaSessao(req);
    if (r.papel) {
      if (!usuario) falha(401, 'Faça login para continuar');
      if (r.papel !== 'logado' && usuario.papel !== r.papel) falha(403, 'Acesso não permitido');
    }
    const corpo = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await lerCorpo(req) : {};
    const ctx = { req, res, params, query: Object.fromEntries(url.searchParams), body: corpo, usuario };
    const out = await r.fn(ctx);
    if (!res.headersSent) json(res, 200, out ?? { ok: true });
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    const status = e instanceof HttpError ? e.status : 500;
    json(res, status, { erro: e instanceof HttpError ? e.message : 'Erro interno do servidor' });
  }
});

// ---------- helpers de dados ----------
const txt = v => (v === undefined || v === null ? null : String(v).trim() || null);
const num = (v, d = 0) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? d : Number(v));
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function idade(nasc) {
  if (!nasc) return null;
  const n = new Date(nasc + 'T12:00:00'), h = new Date();
  let i = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) i--;
  return i;
}

function turmaComExtras(t) {
  if (!t) return t;
  return { ...t, dias: JSON.parse(t.dias || '[]') };
}

async function listarTurmas(where = '', ...args) {
  return (await db.prepare(`
    SELECT t.*, p.nome AS professor_nome,
      (SELECT COUNT(*) FROM aluno_turmas at JOIN alunos a ON a.id = at.aluno_id WHERE at.turma_id = t.id AND a.ativo = 1) AS total_alunos
    FROM turmas t LEFT JOIN professores p ON p.id = t.professor_id ${where}
    ORDER BY t.ativo DESC, t.nome`).all(...args)).map(turmaComExtras);
}

async function turmasDoAluno(alunoId) {
  return await listarTurmas('WHERE t.id IN (SELECT turma_id FROM aluno_turmas WHERE aluno_id = ?)', alunoId);
}

function mensalidadesComStatus(rows) {
  const h = hoje();
  return rows.map(m => ({ ...m, status: statusMensalidade(m, h) }));
}

async function frequencia(alunoId, dias = 30) {
  const desde = new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10);
  const r = await db.prepare(`SELECT status, COUNT(*) AS n FROM presencas WHERE aluno_id = ? AND data >= ? GROUP BY status`).all(alunoId, desde);
  const c = { presente: 0, falta: 0, justificada: 0 };
  r.forEach(x => { c[x.status] = x.n; });
  const total = c.presente + c.falta + c.justificada;
  return { ...c, total, percentual: (c.presente + c.falta) ? Math.round((c.presente / (c.presente + c.falta)) * 100) : null };
}

function proximaAula(turmas) {
  const agora = new Date();
  let melhor = null;
  for (const t of turmas) {
    if (!t.ativo) continue;
    for (let d = 0; d < 8; d++) {
      const dia = new Date(agora); dia.setDate(agora.getDate() + d);
      if (!t.dias.includes(dia.getDay())) continue;
      const [hh, mm] = (t.hora_inicio || '00:00').split(':').map(Number);
      dia.setHours(hh, mm, 0, 0);
      if (dia < agora && d === 0) continue;
      if (!melhor || dia < melhor.quando) melhor = { quando: dia, turma: t };
      break;
    }
  }
  if (!melhor) return null;
  const q = melhor.quando;
  const pad = n => String(n).padStart(2, '0');
  return {
    data: `${q.getFullYear()}-${pad(q.getMonth() + 1)}-${pad(q.getDate())}`,
    dia_semana: DIAS[q.getDay()], hora_inicio: melhor.turma.hora_inicio, hora_fim: melhor.turma.hora_fim,
    turma: melhor.turma.nome, professor: melhor.turma.professor_nome,
  };
}

async function salvarAluno(id, b) {
  if (!txt(b.nome)) falha(400, 'Informe o nome do aluno');
  const campos = {
    nome: txt(b.nome), nascimento: txt(b.nascimento), cpf: txt(b.cpf), telefone: txt(b.telefone), email: txt(b.email),
    endereco: txt(b.endereco), faixa: txt(b.faixa) || 'Branca', graus: num(b.graus), mensalidade: num(b.mensalidade),
    dia_vencimento: Math.min(31, Math.max(1, num(b.dia_vencimento, 10))), data_inicio: txt(b.data_inicio) || hoje(),
    saude: txt(b.saude), obs: txt(b.obs), resp_nome: txt(b.resp_nome), resp_cpf: txt(b.resp_cpf),
    resp_telefone: txt(b.resp_telefone), resp_email: txt(b.resp_email), resp_parentesco: txt(b.resp_parentesco),
    ativo: b.ativo === undefined ? 1 : (b.ativo ? 1 : 0),
  };
  const i = idade(campos.nascimento);
  if (i !== null && i < 18 && !campos.resp_nome) falha(400, 'Aluno menor de 18 anos: informe os dados do responsável');
  const chaves = Object.keys(campos);
  let alunoId = id;
  if (id) {
    const antigo = await db.prepare('SELECT * FROM alunos WHERE id = ?').get(id);
    if (!antigo) falha(404, 'Aluno não encontrado');
    await db.prepare(`UPDATE alunos SET ${chaves.map(k => `${k} = ?`).join(', ')} WHERE id = ?`).run(...chaves.map(k => campos[k]), id);
    // Valor ou vencimento mudou: atualiza mensalidades em aberto que ainda não venceram.
    if (antigo.mensalidade !== campos.mensalidade) {
      await db.prepare(`UPDATE mensalidades SET valor = ? WHERE aluno_id = ? AND pago_em IS NULL AND isento = 0 AND vencimento >= ?`).run(campos.mensalidade, id, hoje());
    }
    if (antigo.faixa !== campos.faixa || antigo.graus !== campos.graus) {
      await db.prepare('INSERT INTO graduacoes (aluno_id, faixa, graus, data) VALUES (?, ?, ?, ?)').run(id, campos.faixa, campos.graus, hoje());
    }
  } else {
    campos.criado_em = agora(); chaves.push('criado_em');
    alunoId = (await db.prepare(`INSERT INTO alunos (${chaves.join(', ')}) VALUES (${chaves.map(() => '?').join(', ')})`).run(...chaves.map(k => campos[k]))).lastInsertRowid;
    await db.prepare('INSERT INTO graduacoes (aluno_id, faixa, graus, data, obs) VALUES (?, ?, ?, ?, ?)').run(alunoId, campos.faixa, campos.graus, campos.data_inicio, 'Matrícula');
  }
  if (Array.isArray(b.turmas)) {
    await db.prepare('DELETE FROM aluno_turmas WHERE aluno_id = ?').run(alunoId);
    const ins = await db.prepare('INSERT OR IGNORE INTO aluno_turmas (aluno_id, turma_id) VALUES (?, ?)');
    for (const t of b.turmas) await ins.run(alunoId, Number(t));
  }
  return alunoId;
}

async function transacao(fn) { return fn(); } // no Turso cada comando grava na hora; lotes atômicos usam db.batch

// ---------- autenticação ----------
const tentativas = new Map();
rota('POST', '/api/login', null, async ({ req, res, body }) => {
  const ip = ipDe(req);
  const t = tentativas.get(ip) || { n: 0, ate: 0 };
  if (t.ate > Date.now()) falha(429, 'Muitas tentativas. Aguarde alguns minutos.');
  const u = await db.prepare('SELECT * FROM usuarios WHERE username = ?').get(String(body.usuario || '').trim().toLowerCase());
  if (!u || !conferirSenha(String(body.senha || ''), u.senha_hash)) {
    t.n++; if (t.n >= 8) { t.ate = Date.now() + 5 * 60e3; t.n = 0; }
    tentativas.set(ip, t);
    falha(401, 'Usuário ou senha incorretos');
  }
  tentativas.delete(ip);
  if (u.papel === 'aluno') {
    const a = await db.prepare('SELECT ativo FROM alunos WHERE id = ?').get(u.aluno_id);
    if (!a || !a.ativo) falha(403, 'Seu acesso está inativo. Fale com a academia.');
  }
  const token = crypto.randomBytes(32).toString('hex');
  await db.prepare('DELETE FROM sessoes WHERE expira < ?').run(Date.now());
  await db.prepare('INSERT INTO sessoes (token, usuario_id, expira) VALUES (?, ?, ?)').run(token, u.id, Date.now() + SESSAO_DIAS * 864e5);
  res.setHeader('Set-Cookie', cookieSessao(req, token, SESSAO_DIAS * 86400));
  return { papel: u.papel, trocar_senha: !!u.trocar_senha };
});

rota('POST', '/api/logout', null, async ({ req, res }) => {
  const token = lerCookie(req, 'origem_sessao');
  if (token) await db.prepare('DELETE FROM sessoes WHERE token = ?').run(token);
  res.setHeader('Set-Cookie', cookieSessao(req, '', 0));
  return { ok: true };
});

rota('GET', '/api/me', 'logado', async ({ usuario }) => {
  const cfg = await getConfig();
  const base = { id: usuario.id, username: usuario.username, papel: usuario.papel, trocar_senha: !!usuario.trocar_senha, escola: cfg.escola, instagram: cfg.instagram };
  if (usuario.papel === 'aluno') {
    const a = await db.prepare('SELECT nome, faixa, graus FROM alunos WHERE id = ?').get(usuario.aluno_id);
    return { ...base, nome: a?.nome, faixa: a?.faixa, graus: a?.graus };
  }
  return { ...base, nome: usuario.nome || usuario.username };
});

rota('POST', '/api/senha', 'logado', async ({ usuario, body }) => {
  if (!conferirSenha(String(body.atual || ''), usuario.senha_hash)) falha(400, 'Senha atual incorreta');
  const nova = String(body.nova || '');
  if (nova.length < 6) falha(400, 'A nova senha precisa ter pelo menos 6 caracteres');
  await db.prepare('UPDATE usuarios SET senha_hash = ?, trocar_senha = 0 WHERE id = ?').run(hashSenha(nova), usuario.id);
  return { ok: true };
});

// ---------- ADMIN: painel ----------
rota('GET', '/api/admin/dashboard', 'admin', async () => {
  await gerarMensalidades();
  const h = hoje(), mes = mesAtual();
  const ativos = (await db.prepare('SELECT COUNT(*) n FROM alunos WHERE ativo = 1').get()).n;
  const mesRows = await db.prepare(`SELECT m.* FROM mensalidades m JOIN alunos a ON a.id = m.aluno_id WHERE m.competencia = ? AND m.isento = 0`).all(mes);
  const previsto = mesRows.reduce((s, m) => s + m.valor, 0);
  const recebidoComp = mesRows.filter(m => m.pago_em).reduce((s, m) => s + (m.valor_pago ?? m.valor), 0);
  const recebidoCaixa = (await db.prepare(`SELECT COALESCE(SUM(COALESCE(valor_pago, valor)),0) s FROM mensalidades WHERE substr(pago_em,1,7) = ?`).get(mes)).s;

  const inadimplentes = await db.prepare(`
    SELECT a.id, a.nome, a.telefone, a.resp_nome, a.resp_telefone,
      COUNT(m.id) AS qtd, SUM(m.valor) AS total, MIN(m.vencimento) AS desde
    FROM mensalidades m JOIN alunos a ON a.id = m.aluno_id
    WHERE m.pago_em IS NULL AND m.isento = 0 AND m.vencimento < ? AND a.ativo = 1
    GROUP BY a.id ORDER BY desde`).all(h);
  const totalAtraso = inadimplentes.reduce((s, i) => s + i.total, 0);

  const historico = [];
  for (let i = 5; i >= 0; i--) {
    const c = somaMes(mes, -i);
    const r = await db.prepare(`SELECT COALESCE(SUM(valor),0) prev, COALESCE(SUM(CASE WHEN pago_em IS NOT NULL THEN COALESCE(valor_pago, valor) END),0) rec FROM mensalidades WHERE competencia = ? AND isento = 0`).get(c);
    historico.push({ competencia: c, previsto: r.prev, recebido: r.rec });
  }

  const em7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const proximos = mensalidadesComStatus(await db.prepare(`
    SELECT m.*, a.nome FROM mensalidades m JOIN alunos a ON a.id = m.aluno_id
    WHERE m.pago_em IS NULL AND m.isento = 0 AND m.vencimento BETWEEN ? AND ? AND a.ativo = 1 ORDER BY m.vencimento`).all(h, em7));
  const ultimosPagamentos = await db.prepare(`
    SELECT m.*, a.nome FROM mensalidades m JOIN alunos a ON a.id = m.aluno_id
    WHERE m.pago_em IS NOT NULL ORDER BY m.pago_em DESC, m.id DESC LIMIT 8`).all();

  const diaSemana = new Date().getDay();
  const aulasHoje = (await listarTurmas('WHERE t.ativo = 1')).filter(t => t.dias.includes(diaSemana));
  const justPendentes = (await db.prepare(`SELECT COUNT(*) n FROM justificativas WHERE status = 'pendente'`).get()).n;
  const aniversariantes = await db.prepare(`SELECT id, nome, nascimento FROM alunos WHERE ativo = 1 AND substr(nascimento,6,2) = ? ORDER BY substr(nascimento,9,2)`).all(mes.slice(5, 7));

  return {
    mes, ativos, previsto, recebido: recebidoComp, recebidoCaixa, aReceber: Math.max(0, previsto - recebidoComp),
    inadimplentes, totalAtraso, historico, proximos, ultimosPagamentos, aulasHoje, justPendentes, aniversariantes,
  };
});

// ---------- ADMIN: professores ----------
rota('GET', '/api/admin/professores', 'admin', async () =>
  await db.prepare(`SELECT p.*, (SELECT COUNT(*) FROM turmas t WHERE t.professor_id = p.id AND t.ativo = 1) AS total_turmas FROM professores p ORDER BY p.ativo DESC, p.nome`).all());

async function salvarProfessor(id, b) {
  if (!txt(b.nome)) falha(400, 'Informe o nome do professor');
  const v = [txt(b.nome), txt(b.telefone), txt(b.email), txt(b.faixa), txt(b.especialidades), txt(b.bio), b.ativo === undefined || b.ativo ? 1 : 0];
  if (id) { await db.prepare('UPDATE professores SET nome=?, telefone=?, email=?, faixa=?, especialidades=?, bio=?, ativo=? WHERE id=?').run(...v, id); return id; }
  return (await db.prepare('INSERT INTO professores (nome, telefone, email, faixa, especialidades, bio, ativo) VALUES (?,?,?,?,?,?,?)').run(...v)).lastInsertRowid;
}
rota('POST', '/api/admin/professores', 'admin', async ({ body }) => ({ id: await salvarProfessor(null, body) }));
rota('PUT', '/api/admin/professores/:id', 'admin', async ({ params, body }) => ({ id: await salvarProfessor(Number(params.id), body) }));
rota('DELETE', '/api/admin/professores/:id', 'admin', async ({ params }) => {
  const id = Number(params.id);
  await db.batch([['UPDATE turmas SET professor_id = NULL WHERE professor_id = ?', id], ['DELETE FROM professores WHERE id = ?', id]]);
});

// ---------- ADMIN: turmas ----------
rota('GET', '/api/admin/turmas', 'admin', async () => await listarTurmas());

async function salvarTurma(id, b) {
  if (!txt(b.nome)) falha(400, 'Informe o nome da turma');
  const dias = (Array.isArray(b.dias) ? b.dias : []).map(Number).filter(d => d >= 0 && d <= 6);
  if (!dias.length) falha(400, 'Escolha pelo menos um dia da semana');
  const v = [txt(b.nome), txt(b.categoria), JSON.stringify(dias), txt(b.hora_inicio), txt(b.hora_fim), b.professor_id ? Number(b.professor_id) : null, b.ativo === undefined || b.ativo ? 1 : 0];
  if (id) { await db.prepare('UPDATE turmas SET nome=?, categoria=?, dias=?, hora_inicio=?, hora_fim=?, professor_id=?, ativo=? WHERE id=?').run(...v, id); return id; }
  return (await db.prepare('INSERT INTO turmas (nome, categoria, dias, hora_inicio, hora_fim, professor_id, ativo) VALUES (?,?,?,?,?,?,?)').run(...v)).lastInsertRowid;
}
rota('POST', '/api/admin/turmas', 'admin', async ({ body }) => ({ id: await salvarTurma(null, body) }));
rota('PUT', '/api/admin/turmas/:id', 'admin', async ({ params, body }) => ({ id: await salvarTurma(Number(params.id), body) }));
rota('DELETE', '/api/admin/turmas/:id', 'admin', async ({ params }) => {
  const id = Number(params.id);
  await db.batch([
    ['DELETE FROM aluno_turmas WHERE turma_id = ?', id],
    ['DELETE FROM presencas WHERE turma_id = ?', id],
    ['UPDATE justificativas SET turma_id = NULL WHERE turma_id = ?', id],
    ['DELETE FROM turmas WHERE id = ?', id],
  ]);
});

rota('GET', '/api/admin/turmas/:id/chamada', 'admin', async ({ params, query }) => {
  const id = Number(params.id), data = query.data || hoje();
  const turma = (await listarTurmas('WHERE t.id = ?', id))[0];
  if (!turma) falha(404, 'Turma não encontrada');
  const alunos = await db.prepare(`
    SELECT a.id, a.nome, a.faixa, a.graus, p.status, p.origem,
      (SELECT j.status FROM justificativas j WHERE j.aluno_id = a.id AND j.data = ? AND (j.turma_id = ? OR j.turma_id IS NULL) ORDER BY j.id DESC LIMIT 1) AS justificativa
    FROM aluno_turmas at JOIN alunos a ON a.id = at.aluno_id
    LEFT JOIN presencas p ON p.aluno_id = a.id AND p.turma_id = ? AND p.data = ?
    WHERE at.turma_id = ? AND a.ativo = 1 ORDER BY a.nome`).all(data, id, id, data, id);
  return { turma, data, alunos };
});

rota('POST', '/api/admin/turmas/:id/chamada', 'admin', async ({ params, body }) => {
  const id = Number(params.id), data = txt(body.data) || hoje();
  const up = await db.prepare(`INSERT INTO presencas (aluno_id, turma_id, data, status, origem) VALUES (?, ?, ?, ?, 'chamada')
    ON CONFLICT (aluno_id, turma_id, data) DO UPDATE SET status = excluded.status, origem = 'chamada'`);
  const del = await db.prepare('DELETE FROM presencas WHERE aluno_id = ? AND turma_id = ? AND data = ?');
  await transacao(async () => {
    for (const r of body.registros || []) {
      if (['presente', 'falta', 'justificada'].includes(r.status)) await up.run(Number(r.aluno_id), id, data, r.status);
      else await del.run(Number(r.aluno_id), id, data);
    }
  });
  return { ok: true };
});

// ---------- ADMIN: alunos ----------
rota('GET', '/api/admin/alunos', 'admin', async () => {
  await gerarMensalidades();
  const h = hoje();
  return await db.prepare(`
    SELECT a.id, a.nome, a.telefone, a.nascimento, a.faixa, a.graus, a.mensalidade, a.dia_vencimento, a.ativo, a.resp_nome,
      (SELECT GROUP_CONCAT(t.nome, ', ') FROM aluno_turmas at JOIN turmas t ON t.id = at.turma_id WHERE at.aluno_id = a.id) AS turmas,
      (SELECT COUNT(*) FROM mensalidades m WHERE m.aluno_id = a.id AND m.pago_em IS NULL AND m.isento = 0 AND m.vencimento < ?) AS atrasadas,
      u.username
    FROM alunos a LEFT JOIN usuarios u ON u.aluno_id = a.id
    ORDER BY a.ativo DESC, a.nome`).all(h);
});

rota('POST', '/api/admin/alunos', 'admin', async ({ body }) => await transacao(async () => {
  const id = await salvarAluno(null, body);
  const a = await db.prepare('SELECT nome FROM alunos WHERE id = ?').get(id);
  const username = await gerarUsername(a.nome), senha = gerarSenha();
  await db.prepare(`INSERT INTO usuarios (username, nome, senha_hash, papel, aluno_id, trocar_senha) VALUES (?, ?, ?, 'aluno', ?, 1)`).run(username, a.nome, hashSenha(senha), id);
  await gerarMensalidades(true);
  return { id, credenciais: { usuario: username, senha } };
}));

rota('GET', '/api/admin/alunos/:id', 'admin', async ({ params }) => {
  await gerarMensalidades();
  const id = Number(params.id);
  const aluno = await db.prepare('SELECT a.*, u.username FROM alunos a LEFT JOIN usuarios u ON u.aluno_id = a.id WHERE a.id = ?').get(id);
  if (!aluno) falha(404, 'Aluno não encontrado');
  aluno.idade = idade(aluno.nascimento);
  aluno.turmas = await turmasDoAluno(id);
  return {
    aluno,
    mensalidades: mensalidadesComStatus(await db.prepare('SELECT * FROM mensalidades WHERE aluno_id = ? ORDER BY competencia DESC').all(id)),
    presencas: await db.prepare(`SELECT p.*, t.nome AS turma FROM presencas p LEFT JOIN turmas t ON t.id = p.turma_id WHERE p.aluno_id = ? ORDER BY p.data DESC LIMIT 60`).all(id),
    justificativas: await db.prepare(`SELECT j.*, t.nome AS turma FROM justificativas j LEFT JOIN turmas t ON t.id = j.turma_id WHERE j.aluno_id = ? ORDER BY j.data DESC`).all(id),
    graduacoes: await db.prepare('SELECT * FROM graduacoes WHERE aluno_id = ? ORDER BY data DESC, id DESC').all(id),
    frequencia: await frequencia(id),
  };
});

rota('PUT', '/api/admin/alunos/:id', 'admin', async ({ params, body }) => await transacao(async () => {
  const id = await salvarAluno(Number(params.id), body);
  const a = await db.prepare('SELECT nome FROM alunos WHERE id = ?').get(id);
  await db.prepare('UPDATE usuarios SET nome = ? WHERE aluno_id = ?').run(a.nome, id);
  await gerarMensalidades(true);
  return { id };
}));

rota('DELETE', '/api/admin/alunos/:id', 'admin', async ({ params }) => {
  const id = Number(params.id);
  await db.batch([
    ['DELETE FROM sessoes WHERE usuario_id IN (SELECT id FROM usuarios WHERE aluno_id = ?)', id],
    ['DELETE FROM usuarios WHERE aluno_id = ?', id],
    ...['aluno_turmas', 'mensalidades', 'presencas', 'justificativas', 'graduacoes'].map(t => [`DELETE FROM ${t} WHERE aluno_id = ?`, id]),
    ['DELETE FROM alunos WHERE id = ?', id],
  ]);
});

rota('POST', '/api/admin/alunos/:id/reset-senha', 'admin', async ({ params }) => {
  const id = Number(params.id);
  const a = await db.prepare('SELECT nome FROM alunos WHERE id = ?').get(id);
  if (!a) falha(404, 'Aluno não encontrado');
  const senha = gerarSenha();
  let u = await db.prepare('SELECT username FROM usuarios WHERE aluno_id = ?').get(id);
  if (u) await db.prepare('UPDATE usuarios SET senha_hash = ?, trocar_senha = 1 WHERE aluno_id = ?').run(hashSenha(senha), id);
  else {
    u = { username: await gerarUsername(a.nome) };
    await db.prepare(`INSERT INTO usuarios (username, nome, senha_hash, papel, aluno_id, trocar_senha) VALUES (?, ?, ?, 'aluno', ?, 1)`).run(u.username, a.nome, hashSenha(senha), id);
  }
  await db.prepare('DELETE FROM sessoes WHERE usuario_id IN (SELECT id FROM usuarios WHERE aluno_id = ?)').run(id);
  return { usuario: u.username, senha };
});

rota('POST', '/api/admin/alunos/:id/graduacao', 'admin', async ({ params, body }) => {
  const id = Number(params.id);
  if (!txt(body.faixa)) falha(400, 'Informe a faixa');
  await db.prepare('INSERT INTO graduacoes (aluno_id, faixa, graus, data, obs) VALUES (?, ?, ?, ?, ?)').run(id, txt(body.faixa), num(body.graus), txt(body.data) || hoje(), txt(body.obs));
  await db.prepare('UPDATE alunos SET faixa = ?, graus = ? WHERE id = ?').run(txt(body.faixa), num(body.graus), id);
});

// ---------- ADMIN: financeiro ----------
rota('GET', '/api/admin/mensalidades', 'admin', async ({ query }) => {
  await gerarMensalidades();
  const mes = query.mes || mesAtual();
  let rows = mensalidadesComStatus(await db.prepare(`
    SELECT m.*, a.nome, a.telefone, a.resp_telefone FROM mensalidades m JOIN alunos a ON a.id = m.aluno_id
    WHERE m.competencia = ? ORDER BY a.nome`).all(mes));
  const resumo = { total: 0, pago: 0, pendente: 0, atrasado: 0, isento: 0 };
  rows.forEach(m => { if (m.status !== 'isento') resumo.total += m.valor; resumo[m.status] += m.status === 'pago' ? (m.valor_pago ?? m.valor) : m.valor; });
  if (query.status) rows = rows.filter(m => m.status === query.status);
  return { mes, resumo, mensalidades: rows };
});

rota('POST', '/api/admin/mensalidades/:id/pagar', 'admin', async ({ params, body }) => {
  const m = await db.prepare('SELECT * FROM mensalidades WHERE id = ?').get(Number(params.id));
  if (!m) falha(404, 'Mensalidade não encontrada');
  await db.prepare('UPDATE mensalidades SET pago_em = ?, valor_pago = ?, forma = ?, obs = ?, isento = 0 WHERE id = ?')
    .run(txt(body.data) || hoje(), num(body.valor, m.valor), txt(body.forma) || 'PIX', txt(body.obs), m.id);
});
rota('POST', '/api/admin/mensalidades/:id/estornar', 'admin', async ({ params }) => {
  await db.prepare('UPDATE mensalidades SET pago_em = NULL, valor_pago = NULL, forma = NULL, isento = 0 WHERE id = ?').run(Number(params.id));
});
rota('POST', '/api/admin/mensalidades/:id/isentar', 'admin', async ({ params, body }) => {
  await db.prepare('UPDATE mensalidades SET isento = 1, pago_em = NULL, valor_pago = NULL, obs = ? WHERE id = ?').run(txt(body.obs), Number(params.id));
});

// ---------- ADMIN: justificativas e avisos ----------
rota('GET', '/api/admin/justificativas', 'admin', async ({ query }) => {
  const filtro = query.status ? 'WHERE j.status = ?' : '';
  return await db.prepare(`SELECT j.*, a.nome, t.nome AS turma FROM justificativas j JOIN alunos a ON a.id = j.aluno_id LEFT JOIN turmas t ON t.id = j.turma_id ${filtro}
    ORDER BY CASE j.status WHEN 'pendente' THEN 0 ELSE 1 END, j.data DESC LIMIT 200`).all(...(query.status ? [query.status] : []));
});
rota('POST', '/api/admin/justificativas/:id', 'admin', async ({ params, body }) => {
  const j = await db.prepare('SELECT * FROM justificativas WHERE id = ?').get(Number(params.id));
  if (!j) falha(404, 'Justificativa não encontrada');
  if (!['aceita', 'recusada'].includes(body.status)) falha(400, 'Status inválido');
  await transacao(async () => {
    await db.prepare('UPDATE justificativas SET status = ?, resposta = ? WHERE id = ?').run(body.status, txt(body.resposta), j.id);
    if (j.turma_id) {
      if (body.status === 'aceita') {
        await db.prepare(`INSERT INTO presencas (aluno_id, turma_id, data, status, origem) VALUES (?, ?, ?, 'justificada', 'justificativa')
          ON CONFLICT (aluno_id, turma_id, data) DO UPDATE SET status = 'justificada'`).run(j.aluno_id, j.turma_id, j.data);
      } else {
        await db.prepare(`UPDATE presencas SET status = 'falta' WHERE aluno_id = ? AND turma_id = ? AND data = ? AND status = 'justificada'`).run(j.aluno_id, j.turma_id, j.data);
      }
    }
  });
});

rota('GET', '/api/admin/avisos', 'admin', async () => await db.prepare('SELECT * FROM avisos ORDER BY criado_em DESC, id DESC').all());
rota('POST', '/api/admin/avisos', 'admin', async ({ body }) => {
  if (!txt(body.titulo)) falha(400, 'Informe o título do aviso');
  await db.prepare(`INSERT INTO avisos (titulo, texto, criado_em) VALUES (?, ?, ?)`).run(txt(body.titulo), txt(body.texto), agora());
});
rota('DELETE', '/api/admin/avisos/:id', 'admin', async ({ params }) => { await db.prepare('DELETE FROM avisos WHERE id = ?').run(Number(params.id)); });

// ---------- ADMIN: configurações e administradores ----------
rota('GET', '/api/admin/config', 'admin', async () => ({
  config: await getConfig(),
  admins: await db.prepare(`SELECT id, username, nome FROM usuarios WHERE papel = 'admin' ORDER BY id`).all(),
}));
rota('PUT', '/api/admin/config', 'admin', async ({ body }) => {
  const up = await db.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor');
  for (const k of ['escola', 'instagram', 'pix', 'telefone', 'endereco']) if (k in body) await up.run(k, txt(body[k]) || '');
});
rota('POST', '/api/admin/admins', 'admin', async ({ body }) => {
  const username = String(body.usuario || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,}$/.test(username)) falha(400, 'Usuário inválido (use letras, números, ponto; mínimo 3)');
  if (await db.prepare('SELECT 1 FROM usuarios WHERE username = ?').get(username)) falha(400, 'Esse usuário já existe');
  const senha = gerarSenha();
  await db.prepare(`INSERT INTO usuarios (username, nome, senha_hash, papel, trocar_senha) VALUES (?, ?, ?, 'admin', 1)`).run(username, txt(body.nome) || username, hashSenha(senha));
  return { usuario: username, senha };
});
rota('DELETE', '/api/admin/admins/:id', 'admin', async ({ params, usuario }) => {
  const id = Number(params.id);
  if (id === usuario.id) falha(400, 'Você não pode remover o próprio acesso');
  await db.batch([['DELETE FROM sessoes WHERE usuario_id = ?', id], [`DELETE FROM usuarios WHERE id = ? AND papel = 'admin'`, id]]);
});

// ---------- ÁREA DO ALUNO ----------
async function alunoAtual(usuario) {
  const a = await db.prepare('SELECT * FROM alunos WHERE id = ?').get(usuario.aluno_id);
  if (!a) falha(404, 'Cadastro não encontrado');
  return a;
}

rota('GET', '/api/aluno/inicio', 'aluno', async ({ usuario }) => {
  await gerarMensalidades();
  const a = await alunoAtual(usuario);
  const turmas = await turmasDoAluno(a.id);
  const abertas = mensalidadesComStatus(await db.prepare(`SELECT * FROM mensalidades WHERE aluno_id = ? AND pago_em IS NULL AND isento = 0 ORDER BY vencimento`).all(a.id));
  const dia = new Date().getDay(), h = hoje();
  const checkin = await Promise.all(turmas.filter(t => t.ativo && t.dias.includes(dia)).map(async t => ({
    turma_id: t.id, turma: t.nome, hora_inicio: t.hora_inicio, hora_fim: t.hora_fim,
    feito: !!await db.prepare(`SELECT 1 FROM presencas WHERE aluno_id = ? AND turma_id = ? AND data = ? AND status = 'presente'`).get(a.id, t.id, h),
  })));
  const cfg = await getConfig();
  return {
    aluno: { nome: a.nome, faixa: a.faixa, graus: a.graus, mensalidade: a.mensalidade, dia_vencimento: a.dia_vencimento },
    turmas, proxima: proximaAula(turmas), abertas, checkin,
    frequencia: await frequencia(a.id), pix: cfg.pix, escola: cfg.escola, telefone: cfg.telefone,
    avisos: await db.prepare('SELECT * FROM avisos ORDER BY criado_em DESC, id DESC LIMIT 5').all(),
    aulas_mes: (await db.prepare(`SELECT COUNT(*) n FROM presencas WHERE aluno_id = ? AND status = 'presente' AND substr(data,1,7) = ?`).get(a.id, mesAtual())).n,
  };
});

rota('GET', '/api/aluno/pagamentos', 'aluno', async ({ usuario }) => {
  await gerarMensalidades();
  const a = await alunoAtual(usuario);
  const cfg = await getConfig();
  return { mensalidades: mensalidadesComStatus(await db.prepare('SELECT * FROM mensalidades WHERE aluno_id = ? ORDER BY competencia DESC').all(a.id)), pix: cfg.pix, telefone: cfg.telefone };
});

rota('GET', '/api/aluno/aulas', 'aluno', async ({ usuario }) => {
  const a = await alunoAtual(usuario);
  return {
    turmas: await turmasDoAluno(a.id),
    presencas: await db.prepare(`SELECT p.*, t.nome AS turma FROM presencas p LEFT JOIN turmas t ON t.id = p.turma_id WHERE p.aluno_id = ? ORDER BY p.data DESC LIMIT 120`).all(a.id),
    justificativas: await db.prepare(`SELECT j.*, t.nome AS turma FROM justificativas j LEFT JOIN turmas t ON t.id = j.turma_id WHERE j.aluno_id = ? ORDER BY j.criado_em DESC LIMIT 50`).all(a.id),
    frequencia: await frequencia(a.id), frequencia90: await frequencia(a.id, 90),
    total_aulas: (await db.prepare(`SELECT COUNT(*) n FROM presencas WHERE aluno_id = ? AND status = 'presente'`).get(a.id)).n,
  };
});

rota('POST', '/api/aluno/justificativas', 'aluno', async ({ usuario, body }) => {
  const a = await alunoAtual(usuario);
  const data = txt(body.data), motivo = txt(body.motivo);
  if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) falha(400, 'Informe a data da aula');
  if (!motivo) falha(400, 'Descreva o motivo da falta');
  const turmaId = body.turma_id ? Number(body.turma_id) : null;
  if (turmaId && !await db.prepare('SELECT 1 FROM aluno_turmas WHERE aluno_id = ? AND turma_id = ?').get(a.id, turmaId)) falha(400, 'Turma inválida');
  if (await db.prepare(`SELECT 1 FROM justificativas WHERE aluno_id = ? AND data = ? AND COALESCE(turma_id,0) = COALESCE(?,0) AND status != 'recusada'`).get(a.id, data, turmaId)) falha(400, 'Você já enviou uma justificativa para essa aula');
  await db.prepare('INSERT INTO justificativas (aluno_id, turma_id, data, motivo, criado_em) VALUES (?, ?, ?, ?, ?)').run(a.id, turmaId, data, motivo, agora());
});

rota('POST', '/api/aluno/checkin', 'aluno', async ({ usuario, body }) => {
  const a = await alunoAtual(usuario);
  const turmaId = Number(body.turma_id);
  const t = (await turmasDoAluno(a.id)).find(t => t.id === turmaId);
  if (!t) falha(400, 'Turma inválida');
  if (!t.dias.includes(new Date().getDay())) falha(400, 'Essa turma não tem aula hoje');
  await db.prepare(`INSERT INTO presencas (aluno_id, turma_id, data, status, origem) VALUES (?, ?, ?, 'presente', 'checkin')
    ON CONFLICT (aluno_id, turma_id, data) DO UPDATE SET status = 'presente'`).run(a.id, turmaId, hoje());
});

rota('GET', '/api/aluno/perfil', 'aluno', async ({ usuario }) => {
  const a = await alunoAtual(usuario);
  return {
    aluno: { ...a, idade: idade(a.nascimento), username: usuario.username },
    turmas: await turmasDoAluno(a.id),
    graduacoes: await db.prepare('SELECT * FROM graduacoes WHERE aluno_id = ? ORDER BY data DESC, id DESC').all(a.id),
    professores: await db.prepare(`SELECT DISTINCT p.nome, p.faixa, p.especialidades FROM professores p JOIN turmas t ON t.professor_id = p.id JOIN aluno_turmas at ON at.turma_id = t.id WHERE at.aluno_id = ?`).all(a.id),
  };
});

// ---------- saúde e backup ----------
rota('GET', '/api/saude', null, async () => ({ ok: true }));

rota('GET', '/api/admin/backup', 'admin', async ({ res }) => {
  const tabelas = await db.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream%' AND name NOT LIKE 'libsql_%' ORDER BY name`).all();
  const valor = v => (v === null || v === undefined ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
  const linhas = [`-- Backup ORIGEM Jiu-Jitsu — ${agora()}`, 'PRAGMA foreign_keys = OFF;', 'BEGIN TRANSACTION;'];
  for (const t of tabelas) {
    if (t.name === 'sessoes') continue; // sessões de login não precisam ir para o backup
    linhas.push(`DROP TABLE IF EXISTS "${t.name}";`, t.sql + ';');
    for (const r of await db.prepare(`SELECT * FROM "${t.name}"`).all()) {
      const cols = Object.keys(r);
      linhas.push(`INSERT INTO "${t.name}" (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${cols.map(c => valor(r[c])).join(', ')});`);
    }
  }
  linhas.push('COMMIT;', 'PRAGMA foreign_keys = ON;');
  const conteudo = linhas.join('\n') + '\n';
  res.writeHead(200, {
    'Content-Type': 'application/sql; charset=utf-8',
    'Content-Disposition': `attachment; filename="origem-backup-${hoje()}.sql"`,
  });
  res.end(conteudo);
});

// Desligamento limpo (a hospedagem envia SIGTERM ao atualizar o app).
for (const sinal of ['SIGTERM', 'SIGINT']) {
  process.on(sinal, () => {
    servidor.close(() => { try { db.close(); } catch {} process.exit(0); });
    setTimeout(() => process.exit(0), 5000).unref();
  });
}

pronto.then(() => servidor.listen(PORT, () => {
  console.log(`\n  ORIGEM rodando em http://localhost:${PORT}\n`);
})).catch(e => { console.error("Não foi possível abrir o banco de dados:", e.message); process.exit(1); });
