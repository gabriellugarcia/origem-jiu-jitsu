// Banco de dados (libSQL / SQLite) e funções de apoio.
// - Sem configuração: usa o arquivo local data/origem.db.
// - Com TURSO_DATABASE_URL + TURSO_AUTH_TOKEN: usa o banco gratuito na nuvem (Turso).
const { createClient } = require('@libsql/client');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');

const REMOTO = !!process.env.TURSO_DATABASE_URL;
let url = process.env.TURSO_DATABASE_URL;
if (!REMOTO) {
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  url = 'file:' + path.join(DATA_DIR, 'origem.db').replace(/\\/g, '/');
}
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

// Mesma "cara" do SQLite síncrono, mas assíncrona: await db.prepare(sql).get(...)
const arg = v => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const linha = r => (r ? { ...r } : undefined);
const db = {
  remoto: REMOTO,
  prepare(sql) {
    const exec = args => client.execute({ sql, args: args.map(arg) });
    return {
      get: async (...a) => linha((await exec(a)).rows[0]),
      all: async (...a) => (await exec(a)).rows.map(linha),
      run: async (...a) => { const r = await exec(a); return { changes: r.rowsAffected, lastInsertRowid: Number(r.lastInsertRowid ?? 0) }; },
    };
  },
  exec: sql => client.executeMultiple(sql),
  // Vários comandos numa ida só ao banco, de forma atômica: [[sql, ...args], ...]
  batch: lista => (lista.length ? client.batch(lista.map(([sql, ...a]) => ({ sql, args: a.map(arg) })), 'write') : Promise.resolve([])),
  close: () => client.close(),
};

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT);

CREATE TABLE IF NOT EXISTS professores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL, telefone TEXT, email TEXT, faixa TEXT, especialidades TEXT, bio TEXT,
  ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS turmas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL, categoria TEXT, dias TEXT NOT NULL DEFAULT '[]',
  hora_inicio TEXT, hora_fim TEXT,
  professor_id INTEGER REFERENCES professores(id) ON DELETE SET NULL,
  ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS alunos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  nascimento TEXT, cpf TEXT, telefone TEXT, email TEXT, endereco TEXT,
  faixa TEXT DEFAULT 'Branca', graus INTEGER DEFAULT 0,
  mensalidade REAL NOT NULL DEFAULT 0,
  dia_vencimento INTEGER NOT NULL DEFAULT 10,
  data_inicio TEXT, saude TEXT, obs TEXT,
  resp_nome TEXT, resp_cpf TEXT, resp_telefone TEXT, resp_email TEXT, resp_parentesco TEXT,
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT
);

CREATE TABLE IF NOT EXISTS aluno_turmas (
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  turma_id INTEGER NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
  PRIMARY KEY (aluno_id, turma_id)
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE, nome TEXT, senha_hash TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('admin','aluno')),
  aluno_id INTEGER REFERENCES alunos(id) ON DELETE CASCADE,
  trocar_senha INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS sessoes (
  token TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS mensalidades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  competencia TEXT NOT NULL, valor REAL NOT NULL, vencimento TEXT NOT NULL,
  pago_em TEXT, valor_pago REAL, forma TEXT,
  isento INTEGER NOT NULL DEFAULT 0, obs TEXT,
  UNIQUE (aluno_id, competencia)
);

CREATE TABLE IF NOT EXISTS presencas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  turma_id INTEGER NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('presente','falta','justificada')),
  origem TEXT DEFAULT 'chamada',
  UNIQUE (aluno_id, turma_id, data)
);

CREATE TABLE IF NOT EXISTS justificativas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  turma_id INTEGER REFERENCES turmas(id) ON DELETE SET NULL,
  data TEXT NOT NULL, motivo TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente', resposta TEXT,
  criado_em TEXT
);

CREATE TABLE IF NOT EXISTS graduacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  faixa TEXT NOT NULL, graus INTEGER DEFAULT 0, data TEXT NOT NULL, obs TEXT
);

CREATE TABLE IF NOT EXISTS avisos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL, texto TEXT,
  criado_em TEXT
);

CREATE INDEX IF NOT EXISTS idx_mens_aluno ON mensalidades(aluno_id);
CREATE INDEX IF NOT EXISTS idx_mens_comp ON mensalidades(competencia);
CREATE INDEX IF NOT EXISTS idx_pres_aluno ON presencas(aluno_id, data);
CREATE INDEX IF NOT EXISTS idx_sessoes_usuario ON sessoes(usuario_id);
`;

// ---------- utilidades ----------
function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function conferirSenha(senha, armazenado) {
  const [salt, hash] = String(armazenado).split(':');
  if (!salt || !hash) return false;
  const teste = crypto.scryptSync(senha, salt, 64);
  return crypto.timingSafeEqual(teste, Buffer.from(hash, 'hex'));
}
function gerarSenha() {
  const alfabeto = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 8; i++) s += alfabeto[crypto.randomInt(alfabeto.length)];
  return s;
}
function semAcento(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
}
async function gerarUsername(nome) {
  const partes = semAcento(nome).split(/\s+/).filter(Boolean);
  const base = partes.length > 1 ? `${partes[0]}.${partes[partes.length - 1]}` : (partes[0] || 'aluno');
  const usados = new Set((await db.prepare(`SELECT username FROM usuarios WHERE username = ? OR username LIKE ?`).all(base, base + '%')).map(r => r.username));
  let u = base, n = 2;
  while (usados.has(u)) u = `${base}${n++}`;
  return u;
}

const pad = n => String(n).padStart(2, '0');
function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function agora() {
  const d = new Date();
  return `${hoje()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function mesAtual() { return hoje().slice(0, 7); }
function somaMes(comp, n) {
  let [a, m] = comp.split('-').map(Number);
  m += n;
  while (m > 12) { m -= 12; a++; }
  while (m < 1) { m += 12; a--; }
  return `${a}-${pad(m)}`;
}
function vencimentoDe(comp, dia) {
  const [a, m] = comp.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  return `${comp}-${pad(Math.min(Math.max(1, dia || 10), ultimo))}`;
}

// Gera automaticamente as mensalidades de cada aluno ativo, do mês de início até o mês atual.
// Roda no máximo uma vez por minuto (ou na hora, com forcar = true) e grava tudo numa ida só.
let ultimaGeracao = 0;
async function gerarMensalidades(forcar = false) {
  if (!forcar && Date.now() - ultimaGeracao < 60e3) return;
  ultimaGeracao = Date.now();
  const atual = mesAtual();
  const alunos = await db.prepare('SELECT id, mensalidade, dia_vencimento, data_inicio, criado_em FROM alunos WHERE ativo = 1 AND mensalidade > 0').all();
  const existentes = new Set((await db.prepare(`SELECT aluno_id || '|' || competencia AS k FROM mensalidades`).all()).map(r => r.k));
  const novos = [];
  for (const a of alunos) {
    let comp = (a.data_inicio || a.criado_em || hoje()).slice(0, 7);
    let guard = 0;
    while (comp <= atual && guard++ < 240) {
      if (!existentes.has(`${a.id}|${comp}`)) {
        novos.push(['INSERT OR IGNORE INTO mensalidades (aluno_id, competencia, valor, vencimento) VALUES (?, ?, ?, ?)', a.id, comp, a.mensalidade, vencimentoDe(comp, a.dia_vencimento)]);
      }
      comp = somaMes(comp, 1);
    }
  }
  await db.batch(novos);
}

function statusMensalidade(m, ref = hoje()) {
  if (m.isento) return 'isento';
  if (m.pago_em) return 'pago';
  return m.vencimento < ref ? 'atrasado' : 'pendente';
}

async function getConfig() {
  const cfg = { escola: 'ORIGEM Escola de Jiu-Jitsu', instagram: '@origemescolajiujitsu_sjb', pix: '', telefone: '', endereco: '' };
  for (const r of await db.prepare('SELECT chave, valor FROM config').all()) cfg[r.chave] = r.valor;
  return cfg;
}

// ---------- criação das tabelas e dados iniciais ----------
async function preparar() {
  if (!REMOTO) await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec(ESQUEMA);
  const temAdmin = await db.prepare(`SELECT 1 FROM usuarios WHERE papel = 'admin'`).get();
  if (!temAdmin) {
    await db.prepare(`INSERT INTO usuarios (username, nome, senha_hash, papel, trocar_senha) VALUES (?, ?, ?, 'admin', 1)`)
      .run('admin', 'Administrador', hashSenha(process.env.ADMIN_SENHA_INICIAL || 'origem123'));
    console.log(`Usuário admin criado: admin / ${process.env.ADMIN_SENHA_INICIAL ? '(senha definida em ADMIN_SENHA_INICIAL)' : 'origem123'} — troque no primeiro acesso`);
  }
  if (!await db.prepare('SELECT 1 FROM professores').get()) {
    // Dados iniciais tirados dos cartazes da academia (podem ser editados no app).
    const prof = db.prepare(`INSERT INTO professores (nome, faixa, especialidades, bio) VALUES (?, ?, ?, ?)`);
    const marcela = (await prof.run('Marcela Borges', 'Preta', 'Turma Feminina, Jiu-Jitsu', '1º grau na faixa preta / CBJJE')).lastInsertRowid;
    const oswaldo = (await prof.run('Oswaldo', 'Preta', 'Jiu-Jitsu Kids, Jiu-Jitsu', '3º grau na faixa preta / CBJJE')).lastInsertRowid;
    const T = 'INSERT INTO turmas (nome, categoria, dias, hora_inicio, hora_fim, professor_id) VALUES (?, ?, ?, ?, ?, ?)';
    await db.batch([
      [T, 'Turma Feminina – Ter/Qui', 'Feminino', JSON.stringify([2, 4]), '18:00', '19:00', marcela],
      [T, 'Turma Feminina – Sábado', 'Feminino', JSON.stringify([6]), '13:00', '14:00', marcela],
      [T, 'Turma Kids – 16h', 'Kids', JSON.stringify([1, 3, 5]), '16:00', '17:00', oswaldo],
      [T, 'Turma Kids – 19h40', 'Kids', JSON.stringify([1, 3]), '19:40', '20:40', oswaldo],
      ['INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)', 'telefone', '+55 16 99238-5323'],
      ['INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)', 'endereco', 'Rua Capitão Basto, 666'],
    ]);
  }
  console.log(`Banco de dados: ${REMOTO ? 'Turso (nuvem)' : url.slice(5)}`);
}
const pronto = preparar();

module.exports = {
  db, pronto, hashSenha, conferirSenha, gerarSenha, gerarUsername,
  hoje, agora, mesAtual, somaMes, vencimentoDe, gerarMensalidades, statusMensalidade, getConfig,
};
