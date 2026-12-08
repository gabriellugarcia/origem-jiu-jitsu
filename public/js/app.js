// Núcleo do app: API, utilidades, login, layout e roteador.
const App = (() => {
  const estado = { me: null, rotas: [], nav: null };

  // ---------- API ----------
  async function api(metodo, url, corpo) {
    const r = await fetch(url, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : {},
      body: corpo ? JSON.stringify(corpo) : undefined,
      credentials: 'same-origin',
    });
    let dados = null;
    try { dados = await r.json(); } catch {}
    if (r.status === 401 && url !== '/api/login' && url !== '/api/senha') { telaLogin(); throw new Error('Sessão expirada'); }
    if (!r.ok) throw new Error(dados?.erro || 'Algo deu errado');
    return dados;
  }

  // ---------- utilidades ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dataBR = d => (d ? d.slice(0, 10).split('-').reverse().join('/') : '—');
  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const compBR = c => (c ? `${MESES[Number(c.slice(5, 7)) - 1]}/${c.slice(0, 4)}` : '—');
  const compLongo = c => `${MESES_LONGOS[Number(c.slice(5, 7)) - 1]} de ${c.slice(0, 4)}`;
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const diasTxt = arr => (arr || []).slice().sort().map(d => DIAS[d]).join(', ');
  const horario = t => (t.hora_inicio ? `${t.hora_inicio}${t.hora_fim ? '–' + t.hora_fim : ''}` : '');
  const pad = n => String(n).padStart(2, '0');
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const mesAtual = () => hoje().slice(0, 7);
  const somaMes = (c, n) => { let [a, m] = c.split('-').map(Number); m += n; while (m > 12) { m -= 12; a++; } while (m < 1) { m += 12; a--; } return `${a}-${pad(m)}`; };
  const diaSemana = d => DIAS_LONGOS[new Date(d + 'T12:00:00').getDay()];
  const iniciais = n => String(n || '?').trim().split(/\s+/).filter(Boolean).map((p, i, a) => (i === 0 || i === a.length - 1 ? p[0] : '')).join('').toUpperCase().slice(0, 2);
  const soDigitos = s => String(s || '').replace(/\D/g, '');
  const whatsLink = (tel, msg) => {
    let n = soDigitos(tel);
    if (!n) return null;
    if (n.length <= 11) n = '55' + n;
    return `https://wa.me/${n}?text=${encodeURIComponent(msg || '')}`;
  };

  const STATUS_MENS = { pago: ['ok', 'Pago'], pendente: ['warn', 'A vencer'], atrasado: ['bad', 'Atrasado'], isento: ['info', 'Isento'] };
  const tagMens = s => `<span class="tag ${STATUS_MENS[s]?.[0] || ''}">${STATUS_MENS[s]?.[1] || s}</span>`;
  const STATUS_PRES = { presente: ['ok', 'Presente'], falta: ['bad', 'Falta'], justificada: ['info', 'Justificada'] };
  const tagPres = s => `<span class="tag ${STATUS_PRES[s]?.[0] || ''}">${STATUS_PRES[s]?.[1] || s}</span>`;
  const STATUS_JUST = { pendente: ['warn', 'Em análise'], aceita: ['ok', 'Aceita'], recusada: ['bad', 'Recusada'] };
  const tagJust = s => `<span class="tag ${STATUS_JUST[s]?.[0] || ''}">${STATUS_JUST[s]?.[1] || s}</span>`;

  // ---------- faixas ----------
  const CORES = { Branca: '#f1f1ee', Cinza: '#8d8f94', Amarela: '#e8c32e', Laranja: '#e8792b', Verde: '#3b9a4f', Azul: '#2f5fbf', Roxa: '#6c3aa4', Marrom: '#6b4024', Preta: '#141414', Coral: '#d9534f', Vermelha: '#c4302b' };
  const FAIXAS = ['Branca', 'Cinza-Branca', 'Cinza', 'Cinza-Preta', 'Amarela-Branca', 'Amarela', 'Amarela-Preta', 'Laranja-Branca', 'Laranja', 'Laranja-Preta', 'Verde-Branca', 'Verde', 'Verde-Preta', 'Azul', 'Roxa', 'Marrom', 'Preta', 'Coral', 'Vermelha-Branca', 'Vermelha'];
  function faixa(nome, graus = 0, grande = false) {
    const [base, meio] = String(nome || 'Branca').split('-');
    const cor = CORES[base] || '#ccc';
    // Faixas de mestre: blocos alternados (coral = vermelho/preto; vermelha e branca).
    const blocos = base === 'Coral' ? ['#c4302b', '#141414'] : nome === 'Vermelha-Branca' ? ['#c4302b', '#f1f1ee'] : null;
    const faixas = blocos ? Array.from({ length: 6 }, (_, i) => `<i style="background:${blocos[i % 2]}"></i>`).join('')
      : meio ? `<i style="background:${cor}"></i><i style="background:${CORES[meio]}"></i><i style="background:${cor}"></i>` : `<i style="background:${cor}"></i>`;
    const g = Math.max(0, Math.min(6, Number(graus) || 0));
    return `<div class="faixa ${base === 'Preta' ? 'preta' : ''} ${grande ? 'grande' : ''}" title="Faixa ${esc(nome)} · ${g} grau(s)"><div class="cor${blocos ? ' blocos' : ''}">${faixas}</div><div class="ponta">${'<b></b>'.repeat(g)}</div></div>`;
  }

  // ---------- ícones (traço) ----------
  const P = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    alunos: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M16 4.1a4 4 0 0 1 0 7.8M22 21c0-3.2-2-5.9-5-6.7"/>',
    turmas: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    dinheiro: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10v4M18 10v4"/>',
    professor: '<path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5"/>',
    just: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6M9 14l2 2 4-4"/>',
    aviso: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    mais: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z"/>',
    perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    mais1: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    voltar: '<path d="m15 18-6-6 6-6"/>',
    whats: '<path d="M3 21l1.7-5A9 9 0 1 1 8 19.3L3 21Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2L9 9.5Z"/>',
    copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    livro: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5v0A2.5 2.5 0 0 0 6.5 24"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H19"/><path d="M9 7h6"/>',
    chave: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M14 9l2 2"/>',
  };
  const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  // ---------- toast / modal ----------
  let tTimer;
  function toast(msg, erro = false) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = 'on' + (erro ? ' erro' : '');
    clearTimeout(tTimer); tTimer = setTimeout(() => { t.className = ''; }, 2800);
  }

  function modal({ titulo, corpo, rodape = '', largo = false, aoAbrir }) {
    const fundo = document.createElement('div');
    fundo.className = 'modal-fundo';
    fundo.innerHTML = `<div class="modal ${largo ? 'largo' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="modal-topo"><h2>${esc(titulo)}</h2><button class="btn sm fantasma" data-fechar aria-label="Fechar">${ic('x')}</button></div>
      <div class="modal-corpo">${corpo}</div>
      ${rodape ? `<div class="modal-rodape">${rodape}</div>` : ''}
    </div>`;
    const fechar = () => { fundo.remove(); document.removeEventListener('keydown', esc_); };
    const esc_ = e => { if (e.key === 'Escape') fechar(); };
    fundo.addEventListener('click', e => { if (e.target === fundo || e.target.closest('[data-fechar]')) fechar(); });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(fundo);
    const el = fundo.querySelector('.modal');
    aoAbrir?.(el, fechar);
    el.querySelector('input:not([type=hidden]):not([type=checkbox]), select, textarea')?.focus({ preventScroll: true });
    return { el, fechar };
  }

  function confirmar(texto, { titulo = 'Confirmar', botao = 'Confirmar', perigo = false } = {}) {
    return new Promise(resolve => {
      let ok = false;
      const m = modal({
        titulo, corpo: `<p style="margin:0">${texto}</p>`,
        rodape: `<button class="btn" data-fechar>Cancelar</button><button class="btn ${perigo ? 'perigo' : 'prim'}" data-ok>${esc(botao)}</button>`,
        aoAbrir: (el, fechar) => el.querySelector('[data-ok]').onclick = () => { ok = true; fechar(); resolve(true); },
      });
      const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!ok) resolve(false); } });
      obs.observe(document.body, { childList: true });
    });
  }

  function lerForm(form) {
    const o = {};
    for (const el of form.elements) {
      if (!el.name || el.disabled) continue;
      if (el.name.endsWith('[]')) {
        const k = el.name.slice(0, -2); o[k] = o[k] || [];
        if (el.checked) o[k].push(el.value);
      } else if (el.type === 'checkbox') o[el.name] = el.checked;
      else o[el.name] = el.value;
    }
    return o;
  }

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); toast('Copiado!'); }
    catch { prompt('Copie o texto abaixo:', texto); }
  }

  // Envia o formulário com tratamento de erro e botão desabilitado.
  async function enviando(botao, fn) {
    const txt = botao?.innerHTML;
    if (botao) { botao.disabled = true; botao.textContent = 'Salvando…'; }
    try { return await fn(); }
    catch (e) { toast(e.message, true); throw e; }
    finally { if (botao) { botao.disabled = false; botao.innerHTML = txt; } }
  }

  // ---------- login ----------
  function telaLogin() {
    estado.me = null; estado.nav = null;
    document.getElementById('app').innerHTML = `
      <div class="login"><div class="login-box">
        <div class="login-topo">
          <div class="marca-logo" role="img" aria-label="ORIGEM Escola de Jiu-Jitsu"></div>
          <h1>Acesse sua conta</h1>
          <p>Área do aluno e administração</p>
        </div>
        <form class="card pilha" id="form-login" autocomplete="on">
          <label class="campo"><span>Usuário</span><input name="usuario" autocomplete="username" autocapitalize="none" required></label>
          <label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
          <button class="btn prim bloco" type="submit">Entrar</button>
        </form>
        <p class="muted small" style="text-align:center;margin-top:18px">Ainda não tem acesso? Fale com seu professor.<br>
          <a href="https://instagram.com/origemescolajiujitsu_sjb" target="_blank" rel="noopener">@origemescolajiujitsu_sjb</a></p>
      </div></div>`;
    document.getElementById('form-login').onsubmit = async e => {
      e.preventDefault();
      const b = e.target.querySelector('button');
      try {
        await enviando(b, () => api('POST', '/api/login', lerForm(e.target)));
        location.hash = '#/';
        iniciar();
      } catch {}
    };
  }

  function telaTrocarSenha(obrigatorio) {
    const conteudo = `
      <form class="pilha" id="form-senha">
        ${obrigatorio ? `<p class="muted" style="margin:0">Bem-vindo(a)! Por segurança, crie uma senha só sua para continuar.</p>` : ''}
        <label class="campo"><span>Senha atual${obrigatorio ? ' (a que você recebeu)' : ''}</span><input name="atual" type="password" autocomplete="current-password" required></label>
        <label class="campo"><span>Nova senha (mínimo 6 caracteres)</span><input name="nova" type="password" minlength="6" autocomplete="new-password" required></label>
        <label class="campo"><span>Repita a nova senha</span><input name="nova2" type="password" minlength="6" autocomplete="new-password" required></label>
        <button class="btn prim bloco" type="submit">Salvar nova senha</button>
      </form>`;
    const enviar = async (form, depois) => {
      const d = lerForm(form);
      if (d.nova !== d.nova2) return toast('As senhas não conferem', true);
      try { await enviando(form.querySelector('button'), () => api('POST', '/api/senha', d)); toast('Senha alterada!'); depois(); } catch {}
    };
    if (obrigatorio) {
      document.getElementById('app').innerHTML = `<div class="login"><div class="login-box">
        <div class="login-topo"><div class="marca-logo" role="img" aria-label="ORIGEM"></div><h1>Primeiro acesso</h1><p>Crie sua senha pessoal</p></div>
        <div class="card">${conteudo}</div>
        <p style="text-align:center"><button class="btn fantasma sm" id="sair-ts">Sair</button></p></div></div>`;
      document.getElementById('sair-ts').onclick = sair;
      document.getElementById('form-senha').onsubmit = e => { e.preventDefault(); enviar(e.target, iniciar); };
    } else {
      modal({ titulo: 'Trocar senha', corpo: conteudo, aoAbrir: (el, fechar) => {
        el.querySelector('form').onsubmit = e => { e.preventDefault(); enviar(e.target, fechar); };
      } });
    }
  }

  async function sair() {
    try { await api('POST', '/api/logout'); } catch {}
    location.hash = '';
    telaLogin();
  }

  // ---------- layout e rotas ----------
  function rota(papel, padrao, fn) {
    const nomes = [];
    const re = new RegExp('^' + padrao.replace(/:(\w+)/g, (_, n) => { nomes.push(n); return '([^/]+)'; }) + '$');
    estado.rotas.push({ papel, re, nomes, fn });
  }

  function montarShell(nav) {
    estado.nav = nav;
    const me = estado.me;
    const links = nav.itens.map(i => `<a href="${i.href}" data-nav="${i.href}">${ic(i.ic)}<span>${i.rotulo}</span>${i.badge ? `<span class="badge-nav" data-badge="${i.href}" hidden></span>` : ''}</a>`).join('');
    const barra = nav.barra.map(i => i.href
      ? `<a href="${i.href}" data-nav="${i.href}">${ic(i.ic)}<span>${i.rotulo}</span></a>`
      : `<button type="button" data-acao="${i.acao}">${ic(i.ic)}<span>${i.rotulo}</span></button>`).join('');
    document.getElementById('app').innerHTML = `
      <div class="shell">
        <aside class="lateral">
          <div class="marca"><div class="marca-logo"></div><div><div class="marca-nome">ORIGEM</div><div class="marca-sub">${me.papel === 'admin' ? 'ADMINISTRAÇÃO' : 'ÁREA DO ALUNO'}</div></div></div>
          <nav>${links}</nav>
          <div class="rodape">
            <div class="item" style="padding:10px 12px"><div class="avatar">${esc(iniciais(me.nome))}</div><div class="corpo"><div class="titulo">${esc(me.nome)}</div><div class="sub">@${esc(me.username)}</div></div></div>
            <button class="sair" data-acao="senha">${ic('chave')}<span>Trocar senha</span></button>
            <button class="sair" data-acao="sair">${ic('sair')}<span>Sair</span></button>
          </div>
        </aside>
        <main class="conteudo">
          <div class="topo-mobile"><div class="marca"><div class="marca-logo" style="width:32px;height:32px"></div><div class="marca-nome">ORIGEM</div></div><div id="topo-acao"></div></div>
          <div id="view"></div>
        </main>
      </div>
      <div class="navbar"><nav>${barra}</nav></div>`;
    document.getElementById('app').addEventListener('click', e => {
      const a = e.target.closest('[data-acao]');
      if (!a) return;
      if (a.dataset.acao === 'sair') sair();
      if (a.dataset.acao === 'senha') telaTrocarSenha(false);
      if (a.dataset.acao === 'mais') menuMais();
    });
  }

  function menuMais() {
    const itens = estado.nav.itens.filter(i => !estado.nav.barra.some(b => b.href === i.href));
    modal({
      titulo: 'Menu',
      corpo: `<div class="lista">${itens.map(i => `<a class="item" href="${i.href}" data-fechar>${ic(i.ic)}<div class="corpo"><div class="titulo">${i.rotulo}</div></div></a>`).join('')}
        <div class="item clicavel" data-acao-m="senha">${ic('chave')}<div class="corpo"><div class="titulo">Trocar senha</div></div></div>
        <div class="item clicavel" data-acao-m="sair" style="color:var(--bad)">${ic('sair')}<div class="corpo"><div class="titulo">Sair</div></div></div></div>`,
      aoAbrir: (el, fechar) => el.addEventListener('click', e => {
        const a = e.target.closest('[data-acao-m]');
        if (!a) return;
        fechar();
        a.dataset.acaoM === 'sair' ? sair() : telaTrocarSenha(false);
      }),
    });
  }

  function marcarNav(caminho) {
    document.querySelectorAll('[data-nav]').forEach(a => {
      const h = a.dataset.nav.slice(1);
      a.classList.toggle('ativo', h === '/' ? caminho === '/' : caminho.startsWith(h));
    });
    const maisAtivo = estado.nav && !estado.nav.barra.some(b => b.href && (b.href.slice(1) === '/' ? caminho === '/' : caminho.startsWith(b.href.slice(1))));
    document.querySelector('[data-acao="mais"]')?.classList.toggle('ativo', !!maisAtivo);
  }

  let renderId = 0;
  async function navegar() {
    if (!estado.me) return;
    const caminho = (location.hash.slice(1) || '/').split('?')[0];
    const r = estado.rotas.find(r => r.papel === estado.me.papel && r.re.test(caminho));
    const view = document.getElementById('view');
    if (!view) return;
    marcarNav(caminho);
    document.getElementById('topo-acao').innerHTML = '';
    if (!r) { view.innerHTML = `<div class="vazio">Página não encontrada. <a href="#/">Voltar ao início</a></div>`; return; }
    const params = {};
    caminho.match(r.re).slice(1).forEach((v, i) => { params[r.nomes[i]] = decodeURIComponent(v); });
    const id = ++renderId;
    try {
      await r.fn(view, params, () => id === renderId);
    } catch (e) {
      if (id === renderId) view.innerHTML = `<div class="vazio">Não foi possível carregar: ${esc(e.message)}<br><br><button class="btn" onclick="App.navegar()">Tentar de novo</button></div>`;
    }
    window.scrollTo(0, 0);
  }

  async function iniciar() {
    try {
      estado.me = await api('GET', '/api/me');
    } catch { return; }
    if (estado.me.trocar_senha) return telaTrocarSenha(true);
    montarShell(estado.me.papel === 'admin' ? window.Admin.nav : window.Aluno.nav);
    if (estado.me.papel === 'admin') window.Admin.atualizarBadges?.();
    navegar();
  }

  window.addEventListener('hashchange', navegar);

  return {
    estado, api, esc, brl, dataBR, compBR, compLongo, DIAS, DIAS_LONGOS, diasTxt, horario, hoje, mesAtual, somaMes, diaSemana,
    iniciais, whatsLink, tagMens, tagPres, tagJust, faixa, FAIXAS, ic, toast, modal, confirmar, lerForm, copiar, enviando,
    rota, navegar, iniciar, sair, telaTrocarSenha, MESES,
  };
})();
