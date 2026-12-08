// Telas do administrador (professores / donos da academia).
window.Admin = (() => {
  const { api, esc, brl, dataBR, compBR, compLongo, diasTxt, horario, hoje, mesAtual, somaMes, diaSemana, iniciais, whatsLink,
    tagMens, tagPres, tagJust, faixa, FAIXAS, ic, toast, modal, confirmar, lerForm, copiar, enviando, rota, navegar, DIAS, MESES } = App;

  const nav = {
    itens: [
      { href: '#/', rotulo: 'Painel', ic: 'painel' },
      { href: '#/alunos', rotulo: 'Alunos', ic: 'alunos' },
      { href: '#/turmas', rotulo: 'Turmas', ic: 'turmas' },
      { href: '#/financeiro', rotulo: 'Financeiro', ic: 'dinheiro' },
      { href: '#/professores', rotulo: 'Professores', ic: 'professor' },
      { href: '#/justificativas', rotulo: 'Justificativas', ic: 'just', badge: true },
      { href: '#/avisos', rotulo: 'Avisos', ic: 'aviso' },
      { href: '#/jiujitsu', rotulo: 'Jiu-Jitsu', ic: 'livro' },
      { href: '#/config', rotulo: 'Configurações', ic: 'config' },
    ],
    barra: [
      { href: '#/', rotulo: 'Painel', ic: 'painel' },
      { href: '#/alunos', rotulo: 'Alunos', ic: 'alunos' },
      { href: '#/turmas', rotulo: 'Turmas', ic: 'turmas' },
      { href: '#/financeiro', rotulo: 'Financeiro', ic: 'dinheiro' },
      { acao: 'mais', rotulo: 'Mais', ic: 'mais' },
    ],
  };

  async function atualizarBadges() {
    try {
      const l = await api('GET', '/api/admin/justificativas?status=pendente');
      document.querySelectorAll('[data-badge="#/justificativas"]').forEach(b => { b.hidden = !l.length; b.textContent = l.length; });
    } catch {}
  }

  const cab = (titulo, sub = '', acoes = '') => `<div class="topo"><div><h1>${titulo}</h1>${sub ? `<div class="muted small" style="margin-top:4px">${sub}</div>` : ''}</div>${acoes ? `<div class="acoes">${acoes}</div>` : ''}</div>`;
  const vazio = t => `<div class="vazio">${t}</div>`;
  const telAluno = a => a.resp_telefone && !a.telefone ? a.resp_telefone : (a.telefone || a.resp_telefone);
  const linkWhats = (tel, msg, rotulo = 'WhatsApp', cls = 'btn sm') => {
    const l = whatsLink(tel, msg);
    return l ? `<a class="${cls}" href="${l}" target="_blank" rel="noopener">${ic('whats')}${rotulo ? `<span>${rotulo}</span>` : ''}</a>` : '';
  };
  const msgCobranca = (nome, total, qtd) => `Olá, ${nome.split(' ')[0]}! Tudo bem? Aqui é da ORIGEM Jiu-Jitsu. Consta em aberto ${qtd > 1 ? `${qtd} mensalidades` : 'uma mensalidade'} no total de ${brl(total)}. Se já pagou, por favor desconsidere. Qualquer dúvida estamos à disposição. OSS!`;

  // ================= PAINEL =================
  rota('admin', '/', async (view, _, vivo) => {
    const d = await api('GET', '/api/admin/dashboard');
    if (!vivo()) return;
    const pct = d.previsto ? Math.round((d.recebido / d.previsto) * 100) : 0;
    const max = Math.max(1, ...d.historico.map(h => Math.max(h.previsto, h.recebido)));
    const DIA = App.DIAS_LONGOS[new Date().getDay()];
    view.innerHTML = `
      ${cab('Painel', `Resumo de ${compLongo(d.mes)}`, `<a class="btn prim" href="#/alunos/novo">${ic('mais1')}<span>Novo aluno</span></a>`)}
      ${d.justPendentes ? `<a class="card item" href="#/justificativas" style="margin-bottom:14px;border-color:#1d6b3f">${ic('just')}<div class="corpo"><div class="titulo">${d.justPendentes} justificativa(s) de falta aguardando sua análise</div></div><span class="tag warn">Ver</span></a>` : ''}
      <div class="grid g4">
        <div class="card kpi destaque"><div class="rotulo">Recebido no mês</div><div class="valor">${brl(d.recebido)}</div>
          <div class="progresso" style="margin:10px 0 6px"><i style="width:${Math.min(100, pct)}%"></i></div><div class="det">${pct}% de ${brl(d.previsto)} previsto</div></div>
        <div class="card kpi"><div class="rotulo">A receber</div><div class="valor">${brl(d.aReceber)}</div><div class="det">deste mês, ainda em aberto</div></div>
        <div class="card kpi ${d.inadimplentes.length ? 'alerta' : ''}"><div class="rotulo">Em atraso</div><div class="valor">${brl(d.totalAtraso)}</div><div class="det">${d.inadimplentes.length} aluno(s) inadimplente(s)</div></div>
        <div class="card kpi"><div class="rotulo">Alunos ativos</div><div class="valor">${d.ativos}</div><div class="det">${d.aulasHoje.length} aula(s) hoje</div></div>
      </div>

      <div class="grid g2 secao">
        <div class="card">
          <div class="card-titulo"><h2>Recebimentos — últimos 6 meses</h2></div>
          <div class="barras">${d.historico.map(h => `
            <div class="col ${h.competencia === d.mes ? 'atual' : ''}" title="${compBR(h.competencia)}: recebido ${brl(h.recebido)} de ${brl(h.previsto)}">
              <div class="par"><div class="b prev" style="height:${(h.previsto / max) * 100}%"></div><div class="b rec" style="height:${(h.recebido / max) * 100}%"></div></div>
              <div class="rot">${MESES[Number(h.competencia.slice(5)) - 1]}</div>
            </div>`).join('')}</div>
          <div class="legenda" style="margin-top:12px"><span><i style="background:var(--accent)"></i>Recebido</span><span><i style="background:var(--surface-2);box-shadow:inset 0 0 0 1px var(--border)"></i>Previsto</span></div>
        </div>

        <div class="card">
          <div class="card-titulo"><h2>Inadimplentes</h2>${d.inadimplentes.length ? `<a href="#/financeiro?status=atrasado" class="small">Ver no financeiro</a>` : ''}</div>
          ${d.inadimplentes.length ? `<div class="lista">${d.inadimplentes.slice(0, 6).map(i => `
            <div class="item">
              <a href="#/alunos/${i.id}" class="avatar" style="color:var(--bad)">${esc(iniciais(i.nome))}</a>
              <a class="corpo" href="#/alunos/${i.id}" style="color:inherit"><div class="titulo">${esc(i.nome)}</div><div class="sub">${i.qtd} mensalidade(s) · desde ${dataBR(i.desde)}</div></a>
              <div class="num" style="font-weight:700;color:var(--bad)">${brl(i.total)}</div>
              ${linkWhats(telAluno(i), msgCobranca(i.nome, i.total, i.qtd), '', 'btn sm')}
            </div>`).join('')}</div>${d.inadimplentes.length > 6 ? `<div class="muted small" style="margin-top:10px">+ ${d.inadimplentes.length - 6} outro(s)</div>` : ''}`
          : vazio('Nenhum aluno em atraso. 🥋')}
        </div>
      </div>

      <div class="grid g3 secao">
        <div class="card">
          <div class="card-titulo"><h2>Aulas de hoje</h2><span class="muted small">${DIA}</span></div>
          ${d.aulasHoje.length ? `<div class="lista">${d.aulasHoje.map(t => `
            <a class="item" href="#/turmas/${t.id}/chamada"><div class="corpo"><div class="titulo">${esc(t.nome)}</div><div class="sub">${horario(t)} · ${esc(t.professor_nome || 'Sem professor')} · ${t.total_alunos} aluno(s)</div></div><span class="tag">Chamada</span></a>`).join('')}</div>`
          : vazio('Sem aulas hoje.')}
        </div>
        <div class="card">
          <div class="card-titulo"><h2>Vencem em 7 dias</h2></div>
          ${d.proximos.length ? `<div class="lista">${d.proximos.map(m => `
            <a class="item" href="#/alunos/${m.aluno_id}"><div class="corpo"><div class="titulo">${esc(m.nome)}</div><div class="sub">${dataBR(m.vencimento)}</div></div><div class="num">${brl(m.valor)}</div></a>`).join('')}</div>`
          : vazio('Nenhum vencimento próximo.')}
        </div>
        <div class="card">
          <div class="card-titulo"><h2>Últimos pagamentos</h2></div>
          ${d.ultimosPagamentos.length ? `<div class="lista">${d.ultimosPagamentos.map(m => `
            <a class="item" href="#/alunos/${m.aluno_id}"><div class="corpo"><div class="titulo">${esc(m.nome)}</div><div class="sub">${dataBR(m.pago_em)} · ${esc(m.forma || '')} · ${compBR(m.competencia)}</div></div><div class="num" style="color:var(--ok)">${brl(m.valor_pago ?? m.valor)}</div></a>`).join('')}</div>`
          : vazio('Nenhum pagamento registrado ainda.')}
        </div>
      </div>

      ${d.aniversariantes.length ? `<div class="card secao"><div class="card-titulo"><h2>🎂 Aniversariantes do mês</h2></div>
        <div class="acoes">${d.aniversariantes.map(a => `<a class="tag" href="#/alunos/${a.id}" style="height:28px">${esc(a.nome)} · ${a.nascimento.slice(8, 10)}/${a.nascimento.slice(5, 7)}</a>`).join('')}</div></div>` : ''}
    `;
  });

  // ================= ALUNOS =================
  rota('admin', '/alunos', async (view, _, vivo) => {
    const alunos = await api('GET', '/api/admin/alunos');
    if (!vivo()) return;
    let filtro = 'ativos', termo = '';
    view.innerHTML = `
      ${cab('Alunos', `${alunos.filter(a => a.ativo).length} ativo(s)`, `<a class="btn prim" href="#/alunos/novo">${ic('mais1')}<span>Novo aluno</span></a>`)}
      <div class="acoes" style="margin-bottom:14px;align-items:center">
        <div class="busca">${ic('busca')}<input type="search" id="busca" placeholder="Buscar por nome, turma ou telefone"></div>
      </div>
      <div class="tabs" id="filtros">
        <button data-f="ativos" class="ativo">Ativos</button><button data-f="atraso">Em atraso</button><button data-f="menores">Menores</button><button data-f="inativos">Inativos</button><button data-f="todos">Todos</button>
      </div>
      <div class="card" id="lista"></div>`;
    const idade = n => { if (!n) return null; const d = new Date(n + 'T12:00'), h = new Date(); let i = h.getFullYear() - d.getFullYear(); if (h < new Date(h.getFullYear(), d.getMonth(), d.getDate())) i--; return i; };
    const desenhar = () => {
      const t = termo.toLowerCase();
      const l = alunos.filter(a => {
        if (filtro === 'ativos' && !a.ativo) return false;
        if (filtro === 'inativos' && a.ativo) return false;
        if (filtro === 'atraso' && !(a.atrasadas > 0 && a.ativo)) return false;
        if (filtro === 'menores' && !(idade(a.nascimento) !== null && idade(a.nascimento) < 18)) return false;
        return !t || [a.nome, a.turmas, a.telefone, a.username].some(v => String(v || '').toLowerCase().includes(t));
      });
      document.getElementById('lista').innerHTML = l.length ? `<div class="lista">${l.map(a => `
        <a class="item" href="#/alunos/${a.id}">
          <div class="avatar">${esc(iniciais(a.nome))}</div>
          <div class="corpo"><div class="titulo">${esc(a.nome)}</div><div class="sub">${esc(a.turmas || 'Sem turma')} · ${brl(a.mensalidade)} dia ${a.dia_vencimento}</div></div>
          <span class="so-desktop">${faixa(a.faixa, a.graus)}</span>
          ${!a.ativo ? '<span class="tag">Inativo</span>' : a.atrasadas ? `<span class="tag bad">${a.atrasadas} em atraso</span>` : '<span class="tag ok">Em dia</span>'}
        </a>`).join('')}</div>` : vazio(alunos.length ? 'Nenhum aluno encontrado.' : 'Nenhum aluno cadastrado ainda. Comece clicando em “Novo aluno”.');
    };
    document.getElementById('busca').oninput = e => { termo = e.target.value; desenhar(); };
    document.getElementById('filtros').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      filtro = b.dataset.f;
      document.querySelectorAll('#filtros button').forEach(x => x.classList.toggle('ativo', x === b));
      desenhar();
    };
    desenhar();
  });

  async function formAluno(view, id, vivo) {
    const [turmas, dados] = await Promise.all([api('GET', '/api/admin/turmas'), id ? api('GET', `/api/admin/alunos/${id}`) : null]);
    if (!vivo()) return;
    const a = dados?.aluno || { faixa: 'Branca', graus: 0, dia_vencimento: 10, data_inicio: hoje(), ativo: 1, turmas: [] };
    const minhas = new Set((a.turmas || []).map(t => t.id));
    const v = k => esc(a[k] ?? '');
    view.innerHTML = `
      ${cab(id ? 'Editar aluno' : 'Novo aluno', id ? esc(a.nome) : 'Preencha os dados. O acesso do aluno é gerado automaticamente.', `<a class="btn" href="${id ? `#/alunos/${id}` : '#/alunos'}">Cancelar</a>`)}
      <form id="form-aluno" class="pilha" novalidate>
        <fieldset><legend>Dados do aluno</legend><div class="form-grid">
          <label class="campo inteira"><span>Nome completo *</span><input name="nome" value="${v('nome')}" required></label>
          <label class="campo"><span>Data de nascimento</span><input type="date" name="nascimento" value="${v('nascimento')}"></label>
          <label class="campo"><span>CPF</span><input name="cpf" value="${v('cpf')}" inputmode="numeric" placeholder="000.000.000-00"></label>
          <label class="campo"><span>Telefone / WhatsApp</span><input name="telefone" value="${v('telefone')}" inputmode="tel" placeholder="(00) 00000-0000"></label>
          <label class="campo"><span>E-mail</span><input type="email" name="email" value="${v('email')}"></label>
          <label class="campo inteira"><span>Endereço</span><input name="endereco" value="${v('endereco')}"></label>
        </div></fieldset>

        <fieldset id="bloco-resp"><legend>Responsável</legend>
          <p class="muted small" style="margin:0 0 12px" id="aviso-resp">Obrigatório para alunos menores de 18 anos.</p>
          <div class="form-grid">
          <label class="campo"><span>Nome do responsável</span><input name="resp_nome" value="${v('resp_nome')}"></label>
          <label class="campo"><span>Parentesco</span><input name="resp_parentesco" value="${v('resp_parentesco')}" placeholder="Mãe, pai, avó…" list="parentescos"></label>
          <label class="campo"><span>CPF do responsável</span><input name="resp_cpf" value="${v('resp_cpf')}" inputmode="numeric"></label>
          <label class="campo"><span>Telefone / WhatsApp</span><input name="resp_telefone" value="${v('resp_telefone')}" inputmode="tel"></label>
          <label class="campo inteira"><span>E-mail do responsável</span><input type="email" name="resp_email" value="${v('resp_email')}"></label>
        </div>
        <datalist id="parentescos"><option>Mãe</option><option>Pai</option><option>Avó</option><option>Avô</option><option>Tia</option><option>Tio</option><option>Responsável legal</option></datalist>
        </fieldset>

        <fieldset><legend>Turmas e horários</legend>
          ${turmas.length ? `<div class="check-lista">${turmas.filter(t => t.ativo || minhas.has(t.id)).map(t => `
            <label><input type="checkbox" name="turmas[]" value="${t.id}" ${minhas.has(t.id) ? 'checked' : ''}>
              <div><div style="font-weight:600">${esc(t.nome)}</div><div class="muted small">${diasTxt(t.dias)} · ${horario(t)}${t.professor_nome ? ` · Prof. ${esc(t.professor_nome)}` : ''}</div></div></label>`).join('')}</div>`
          : `<p class="muted" style="margin:0">Nenhuma turma cadastrada. <a href="#/turmas">Cadastre uma turma</a> primeiro.</p>`}
        </fieldset>

        <fieldset><legend>Graduação</legend><div class="form-grid">
          <label class="campo"><span>Faixa</span><select name="faixa">${FAIXAS.map(f => `<option ${a.faixa === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          <label class="campo"><span>Graus</span><select name="graus">${[0, 1, 2, 3, 4, 5, 6].map(g => `<option ${Number(a.graus) === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
          <div class="inteira" id="previa-faixa">${faixa(a.faixa, a.graus, true)}</div>
        </div></fieldset>

        <fieldset><legend>Mensalidade</legend><div class="form-grid">
          <label class="campo"><span>Valor da mensalidade (R$) *</span><input name="mensalidade" type="number" step="0.01" min="0" inputmode="decimal" value="${a.mensalidade ?? ''}" placeholder="150,00" required></label>
          <label class="campo"><span>Dia do pagamento (vencimento)</span><select name="dia_vencimento">${Array.from({ length: 31 }, (_, i) => i + 1).map(d => `<option ${Number(a.dia_vencimento) === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
          <label class="campo"><span>Data de início</span><input type="date" name="data_inicio" value="${v('data_inicio')}"></label>
          <div class="muted small" style="align-self:end;padding-bottom:10px">As mensalidades são geradas automaticamente todo mês a partir da data de início.</div>
        </div></fieldset>

        <fieldset><legend>Observações</legend><div class="form-grid">
          <label class="campo"><span>Saúde (alergias, lesões, restrições)</span><textarea name="saude">${v('saude')}</textarea></label>
          <label class="campo"><span>Observações gerais</span><textarea name="obs">${v('obs')}</textarea></label>
          ${id ? `<label class="inteira" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="ativo" ${a.ativo ? 'checked' : ''}> Aluno ativo (desmarque para pausar mensalidades e o acesso ao app)</label>` : ''}
        </div></fieldset>

        <div class="acoes" style="justify-content:flex-end"><a class="btn" href="${id ? `#/alunos/${id}` : '#/alunos'}">Cancelar</a><button class="btn prim" type="submit">${id ? 'Salvar alterações' : 'Cadastrar aluno'}</button></div>
      </form>`;
    const form = document.getElementById('form-aluno');
    const nasc = form.nascimento;
    const atualizarResp = () => {
      const n = nasc.value; let menor = false;
      if (n) { const d = new Date(n + 'T12:00'), h = new Date(); let i = h.getFullYear() - d.getFullYear(); if (h < new Date(h.getFullYear(), d.getMonth(), d.getDate())) i--; menor = i < 18; }
      document.getElementById('aviso-resp').textContent = menor ? 'Aluno menor de 18 anos — dados do responsável são obrigatórios.' : 'Opcional para maiores de 18 anos (contato de emergência).';
      document.getElementById('bloco-resp').style.borderColor = menor ? 'var(--accent)' : '';
      form.resp_nome.required = menor;
    };
    nasc.onchange = atualizarResp; atualizarResp();
    const previa = () => { document.getElementById('previa-faixa').innerHTML = faixa(form.faixa.value, form.graus.value, true); };
    form.faixa.onchange = previa; form.graus.onchange = previa;
    form.onsubmit = async e => {
      e.preventDefault();
      if (!form.nome.value.trim()) { toast('Informe o nome do aluno', true); return form.nome.focus(); }
      if (form.resp_nome.required && !form.resp_nome.value.trim()) { toast('Informe o nome do responsável', true); return form.resp_nome.focus(); }
      const d = lerForm(form);
      if (!id) d.ativo = true;
      try {
        const r = await enviando(form.querySelector('button[type=submit]'), () => api(id ? 'PUT' : 'POST', id ? `/api/admin/alunos/${id}` : '/api/admin/alunos', d));
        if (id) { toast('Dados salvos'); location.hash = `#/alunos/${id}`; }
        else { location.hash = `#/alunos/${r.id}`; mostrarCredenciais(d.nome, r.credenciais, d.telefone || d.resp_telefone, true); }
      } catch {}
    };
  }
  rota('admin', '/alunos/novo', (view, _, vivo) => formAluno(view, null, vivo));
  rota('admin', '/alunos/:id/editar', (view, p, vivo) => formAluno(view, Number(p.id), vivo));

  function mostrarCredenciais(nome, cred, telefone, novo) {
    const link = location.origin;
    const msg = `Olá, ${String(nome).split(' ')[0]}! Seu acesso ao app da ORIGEM Jiu-Jitsu:\n\n🔗 ${link}\n👤 Usuário: ${cred.usuario}\n🔑 Senha: ${cred.senha}\n\nNo primeiro acesso você vai criar sua própria senha. OSS!`;
    const w = whatsLink(telefone, msg);
    modal({
      titulo: novo ? 'Aluno cadastrado!' : 'Nova senha gerada',
      corpo: `<p style="margin-top:0">Envie estes dados de acesso para <b>${esc(nome)}</b>. A senha aparece só agora — no primeiro login o aluno cria a própria senha.</p>
        <div class="credenciais"><div>Usuário: <b>${esc(cred.usuario)}</b></div><div>Senha: <b>${esc(cred.senha)}</b></div></div>`,
      rodape: `<button class="btn" data-copiar>${ic('copiar')}<span>Copiar</span></button>${w ? `<a class="btn prim" href="${w}" target="_blank" rel="noopener">${ic('whats')}<span>Enviar no WhatsApp</span></a>` : '<button class="btn prim" data-fechar>Pronto</button>'}`,
      aoAbrir: el => { el.querySelector('[data-copiar]').onclick = () => copiar(msg); },
    });
  }

  function modalPagamento(m, aoSalvar) {
    modal({
      titulo: `Registrar pagamento — ${compBR(m.competencia)}`,
      corpo: `<form class="form-grid" id="form-pag">
        ${m.nome ? `<div class="inteira"><b>${esc(m.nome)}</b><div class="muted small">Vencimento ${dataBR(m.vencimento)} · ${brl(m.valor)}</div></div>` : ''}
        <label class="campo"><span>Data do pagamento</span><input type="date" name="data" value="${hoje()}" required></label>
        <label class="campo"><span>Valor pago (R$)</span><input type="number" step="0.01" min="0" name="valor" value="${m.valor}" inputmode="decimal" required></label>
        <label class="campo inteira"><span>Forma de pagamento</span><select name="forma"><option>PIX</option><option>Dinheiro</option><option>Cartão de débito</option><option>Cartão de crédito</option><option>Transferência</option></select></label>
        <label class="campo inteira"><span>Observação (opcional)</span><input name="obs" placeholder="Ex.: pagou com desconto"></label>
      </form>`,
      rodape: `<button class="btn" data-fechar>Cancelar</button><button class="btn prim" data-salvar>${ic('check')}<span>Confirmar pagamento</span></button>`,
      aoAbrir: (el, fechar) => {
        el.querySelector('[data-salvar]').onclick = async e => {
          try { await enviando(e.currentTarget, () => api('POST', `/api/admin/mensalidades/${m.id}/pagar`, lerForm(el.querySelector('form')))); toast('Pagamento registrado'); fechar(); aoSalvar(); } catch {}
        };
      },
    });
  }

  async function acoesMensalidade(m, aoMudar) {
    if (m.status === 'pago' || m.status === 'isento') {
      const ok = await confirmar(m.status === 'pago'
        ? `Desfazer o pagamento de <b>${compBR(m.competencia)}</b> (${brl(m.valor_pago ?? m.valor)} em ${dataBR(m.pago_em)})? A mensalidade volta a ficar em aberto.`
        : `Remover a isenção de <b>${compBR(m.competencia)}</b>? A mensalidade volta a ficar em aberto.`, { titulo: m.status === 'pago' ? 'Estornar pagamento' : 'Remover isenção', botao: 'Sim, reabrir', perigo: true });
      if (!ok) return;
      await api('POST', `/api/admin/mensalidades/${m.id}/estornar`); toast('Mensalidade reaberta'); aoMudar();
    } else modalPagamento(m, aoMudar);
  }

  async function isentar(m, aoMudar) {
    const ok = await confirmar(`Isentar a mensalidade de <b>${compBR(m.competencia)}</b>${m.nome ? ` de ${esc(m.nome)}` : ''}? Ela deixa de contar como pendente (ex.: bolsista, férias, lesão).`, { titulo: 'Isentar mensalidade', botao: 'Isentar' });
    if (!ok) return;
    await api('POST', `/api/admin/mensalidades/${m.id}/isentar`, {}); toast('Mensalidade isenta'); aoMudar();
  }

  rota('admin', '/alunos/:id', async (view, p, vivo) => {
    const id = Number(p.id);
    const d = await api('GET', `/api/admin/alunos/${id}`);
    if (!vivo()) return;
    const a = d.aluno;
    const atrasadas = d.mensalidades.filter(m => m.status === 'atrasado');
    const totalAtraso = atrasadas.reduce((s, m) => s + m.valor, 0);
    const tel = telAluno(a);
    const aba = sessionStorage.getItem('aba-aluno') || 'pagamentos';
    const linha = (r, v) => v ? `<div class="linha"><span>${r}</span><span>${v}</span></div>` : '';
    view.innerHTML = `
      <a href="#/alunos" class="btn sm fantasma" style="margin:0 0 10px -8px">${ic('voltar')}<span>Alunos</span></a>
      <div class="card" style="margin-bottom:14px">
        <div class="item" style="padding:0;align-items:flex-start;flex-wrap:wrap">
          <div class="avatar" style="width:56px;height:56px;font-size:18px">${esc(iniciais(a.nome))}</div>
          <div class="corpo">
            <h1 style="white-space:normal">${esc(a.nome)}</h1>
            <div class="sub" style="margin:4px 0 10px">${a.idade !== null ? `${a.idade} anos · ` : ''}${esc(a.turmas.map(t => t.nome).join(', ') || 'Sem turma')} · @${esc(a.username || '—')}</div>
            <div class="acoes" style="align-items:center">${faixa(a.faixa, a.graus)}
              ${!a.ativo ? '<span class="tag">Inativo</span>' : atrasadas.length ? `<span class="tag bad">${atrasadas.length} em atraso · ${brl(totalAtraso)}</span>` : '<span class="tag ok">Mensalidades em dia</span>'}
              ${d.frequencia.percentual !== null ? `<span class="tag">Frequência 30d: ${d.frequencia.percentual}%</span>` : ''}</div>
          </div>
        </div>
        <div class="divisor"></div>
        <div class="acoes">
          <a class="btn sm" href="#/alunos/${id}/editar">Editar</a>
          <button class="btn sm" id="bt-grad">Graduar</button>
          <button class="btn sm" id="bt-senha">${ic('chave')}<span>Gerar nova senha</span></button>
          ${atrasadas.length ? linkWhats(tel, msgCobranca(a.nome, totalAtraso, atrasadas.length), 'Cobrar no WhatsApp') : linkWhats(tel, `Olá, ${a.nome.split(' ')[0]}! `)}
          <button class="btn sm perigo" id="bt-excluir" style="margin-left:auto">Excluir</button>
        </div>
      </div>
      <div class="tabs" id="abas">
        ${[['pagamentos', 'Pagamentos'], ['presencas', 'Presenças'], ['dados', 'Dados'], ['graduacao', 'Graduação']].map(([k, r]) => `<button data-aba="${k}" class="${aba === k ? 'ativo' : ''}">${r}</button>`).join('')}
      </div>
      <div id="aba-conteudo"></div>`;

    const abas = {
      pagamentos: () => `<div class="card">${d.mensalidades.length ? `<div class="lista">${d.mensalidades.map(m => `
        <div class="item">
          <div class="corpo"><div class="titulo">${compBR(m.competencia)}</div><div class="sub">${m.status === 'pago' ? `Pago em ${dataBR(m.pago_em)} · ${esc(m.forma || '')}` : `Vence ${dataBR(m.vencimento)}`}${m.obs ? ` · ${esc(m.obs)}` : ''}</div></div>
          <div class="num" style="font-weight:600">${brl(m.status === 'pago' ? (m.valor_pago ?? m.valor) : m.valor)}</div>
          ${tagMens(m.status)}
          <div class="acoes">
            ${m.status === 'pago' || m.status === 'isento' ? `<button class="btn sm fantasma" data-m="${m.id}" data-op="reabrir">Desfazer</button>` : `<button class="btn sm ok" data-m="${m.id}" data-op="pagar">Receber</button><button class="btn sm fantasma" data-m="${m.id}" data-op="isentar">Isentar</button>`}
          </div>
        </div>`).join('')}</div>` : vazio(a.mensalidade > 0 ? 'Nenhuma mensalidade gerada ainda.' : 'Sem valor de mensalidade definido (aluno isento/bolsista).')}</div>`,
      presencas: () => `<div class="card">
        <div class="grid g3" style="margin-bottom:14px">
          <div><div class="muted small">Presenças (30 dias)</div><div style="font-size:22px;font-weight:700;color:var(--ok)">${d.frequencia.presente}</div></div>
          <div><div class="muted small">Faltas</div><div style="font-size:22px;font-weight:700;color:var(--bad)">${d.frequencia.falta}</div></div>
          <div><div class="muted small">Justificadas</div><div style="font-size:22px;font-weight:700;color:var(--info)">${d.frequencia.justificada}</div></div>
        </div>
        ${d.justificativas.filter(j => j.status === 'pendente').map(j => `<div class="aviso" style="margin-bottom:12px"><b>Justificativa pendente</b> — ${dataBR(j.data)}: “${esc(j.motivo)}” <a href="#/justificativas">analisar</a></div>`).join('')}
        ${d.presencas.length ? `<div class="lista">${d.presencas.map(pr => `<div class="item"><div class="corpo"><div class="titulo">${dataBR(pr.data)} · ${diaSemana(pr.data)}</div><div class="sub">${esc(pr.turma || '')}${pr.origem === 'checkin' ? ' · check-in pelo app' : ''}</div></div>${tagPres(pr.status)}</div>`).join('')}</div>` : vazio('Nenhuma presença registrada ainda.')}
      </div>`,
      dados: () => `<div class="grid g2">
        <div class="card"><h2 style="margin-bottom:10px">Aluno</h2>
          ${linha('Nascimento', a.nascimento ? `${dataBR(a.nascimento)} (${a.idade} anos)` : '')}${linha('CPF', esc(a.cpf))}${linha('Telefone', esc(a.telefone))}${linha('E-mail', esc(a.email))}${linha('Endereço', esc(a.endereco))}
          ${linha('Início', dataBR(a.data_inicio))}${linha('Mensalidade', `${brl(a.mensalidade)} · todo dia ${a.dia_vencimento}`)}${linha('Usuário do app', '@' + esc(a.username || '—'))}
        </div>
        <div class="pilha">
          ${a.resp_nome ? `<div class="card"><h2 style="margin-bottom:10px">Responsável</h2>${linha('Nome', esc(a.resp_nome))}${linha('Parentesco', esc(a.resp_parentesco))}${linha('CPF', esc(a.resp_cpf))}${linha('Telefone', esc(a.resp_telefone))}${linha('E-mail', esc(a.resp_email))}</div>` : ''}
          <div class="card"><h2 style="margin-bottom:10px">Turmas</h2>${a.turmas.length ? a.turmas.map(t => `<div class="linha"><span>${esc(t.nome)}</span><span>${diasTxt(t.dias)} · ${horario(t)}</span></div>`).join('') : '<span class="muted">Nenhuma</span>'}</div>
          ${a.saude || a.obs ? `<div class="card"><h2 style="margin-bottom:10px">Observações</h2>${a.saude ? `<p style="margin:0 0 8px"><b>Saúde:</b> ${esc(a.saude)}</p>` : ''}${a.obs ? `<p style="margin:0">${esc(a.obs)}</p>` : ''}</div>` : ''}
        </div>
      </div>`,
      graduacao: () => `<div class="card"><div style="margin-bottom:16px">${faixa(a.faixa, a.graus, true)}<div style="margin-top:8px;font-weight:600">Faixa ${esc(a.faixa)} · ${a.graus} grau(s)</div></div>
        <div class="lista">${d.graduacoes.map(g => `<div class="item">${faixa(g.faixa, g.graus)}<div class="corpo"><div class="titulo">${esc(g.faixa)} · ${g.graus} grau(s)</div><div class="sub">${dataBR(g.data)}${g.obs ? ` · ${esc(g.obs)}` : ''}</div></div></div>`).join('')}</div></div>`,
    };
    const mostrar = k => {
      sessionStorage.setItem('aba-aluno', k);
      document.querySelectorAll('#abas button').forEach(b => b.classList.toggle('ativo', b.dataset.aba === k));
      document.getElementById('aba-conteudo').innerHTML = abas[k]();
    };
    mostrar(abas[aba] ? aba : 'pagamentos');
    document.getElementById('abas').onclick = e => { const b = e.target.closest('button'); if (b) mostrar(b.dataset.aba); };
    document.getElementById('aba-conteudo').onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      const m = d.mensalidades.find(x => x.id === Number(b.dataset.m));
      if (b.dataset.op === 'isentar') isentar(m, navegar); else acoesMensalidade(m, navegar);
    };
    document.getElementById('bt-senha').onclick = async () => {
      if (!await confirmar(`Gerar uma nova senha para <b>${esc(a.nome)}</b>? A senha atual deixa de funcionar.`, { botao: 'Gerar senha' })) return;
      try { const c = await api('POST', `/api/admin/alunos/${id}/reset-senha`); mostrarCredenciais(a.nome, c, tel, false); navegar(); } catch (e) { toast(e.message, true); }
    };
    document.getElementById('bt-excluir').onclick = async () => {
      if (!await confirmar(`Excluir <b>${esc(a.nome)}</b> definitivamente? Todo o histórico de pagamentos e presenças será apagado e não pode ser recuperado.<br><br>Dica: para apenas pausar, edite o aluno e desmarque “Aluno ativo”.`, { titulo: 'Excluir aluno', botao: 'Excluir definitivamente', perigo: true })) return;
      try { await api('DELETE', `/api/admin/alunos/${id}`); toast('Aluno excluído'); location.hash = '#/alunos'; } catch (e) { toast(e.message, true); }
    };
    document.getElementById('bt-grad').onclick = () => modal({
      titulo: 'Registrar graduação',
      corpo: `<form class="form-grid">
        <label class="campo"><span>Nova faixa</span><select name="faixa">${FAIXAS.map(f => `<option ${a.faixa === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
        <label class="campo"><span>Graus</span><select name="graus">${[0, 1, 2, 3, 4, 5, 6].map(g => `<option ${Math.min(6, a.graus + 1) === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label class="campo"><span>Data</span><input type="date" name="data" value="${hoje()}"></label>
        <label class="campo"><span>Observação</span><input name="obs" placeholder="Ex.: exame de faixa"></label>
        <div class="inteira" data-previa>${faixa(a.faixa, Math.min(6, a.graus + 1), true)}</div></form>`,
      rodape: `<button class="btn" data-fechar>Cancelar</button><button class="btn prim" data-salvar>Salvar graduação</button>`,
      aoAbrir: (el, fechar) => {
        const f = el.querySelector('form');
        f.onchange = () => { el.querySelector('[data-previa]').innerHTML = faixa(f.faixa.value, f.graus.value, true); };
        el.querySelector('[data-salvar]').onclick = async e => {
          try { await enviando(e.currentTarget, () => api('POST', `/api/admin/alunos/${id}/graduacao`, lerForm(f))); toast('Graduação registrada. OSS!'); fechar(); sessionStorage.setItem('aba-aluno', 'graduacao'); navegar(); } catch {}
        };
      },
    });
  });

  // ================= TURMAS =================
  rota('admin', '/turmas', async (view, _, vivo) => {
    const [turmas, profs] = await Promise.all([api('GET', '/api/admin/turmas'), api('GET', '/api/admin/professores')]);
    if (!vivo()) return;
    const porDia = [1, 2, 3, 4, 5, 6, 0].map(d => ({ d, t: turmas.filter(t => t.ativo && t.dias.includes(d)).sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || '')) }));
    view.innerHTML = `
      ${cab('Turmas', `${turmas.filter(t => t.ativo).length} turma(s) ativa(s)`, `<button class="btn prim" id="nova-turma">${ic('mais1')}<span>Nova turma</span></button>`)}
      ${turmas.length ? `<div class="grid g3">${turmas.map(t => `
        <div class="card" style="${t.ativo ? '' : 'opacity:.55'}">
          <div class="card-titulo" style="margin-bottom:6px"><h2>${esc(t.nome)}</h2>${t.categoria ? `<span class="tag">${esc(t.categoria)}</span>` : ''}</div>
          <div class="muted small">${diasTxt(t.dias)} · ${horario(t)}</div>
          <div class="muted small">${t.professor_nome ? `Professor: ${esc(t.professor_nome)}` : 'Sem professor definido'}</div>
          <div style="margin:12px 0 14px;font-weight:600">${t.total_alunos} aluno(s)${t.ativo ? '' : ' · inativa'}</div>
          <div class="acoes"><a class="btn sm prim" href="#/turmas/${t.id}/chamada">Fazer chamada</a><button class="btn sm" data-editar="${t.id}">Editar</button></div>
        </div>`).join('')}</div>` : vazio('Nenhuma turma cadastrada ainda.')}
      ${turmas.some(t => t.ativo) ? `<div class="card secao"><div class="card-titulo"><h2>Grade semanal</h2></div><div class="rolagem"><table class="tabela"><tbody>
        ${porDia.filter(x => x.t.length).map(x => `<tr><td style="width:110px;font-weight:600">${App.DIAS_LONGOS[x.d]}</td><td><div class="acoes">${x.t.map(t => `<span class="tag" style="height:28px">${horario(t)} · ${esc(t.nome)}</span>`).join('')}</div></td></tr>`).join('')}
      </tbody></table></div></div>` : ''}`;
    document.getElementById('nova-turma').onclick = () => modalTurma(null, profs);
    view.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => modalTurma(turmas.find(t => t.id === Number(b.dataset.editar)), profs));
  });

  function modalTurma(t, profs) {
    t = t || { dias: [], ativo: 1 };
    modal({
      titulo: t.id ? 'Editar turma' : 'Nova turma',
      corpo: `<form class="form-grid">
        <label class="campo inteira"><span>Nome da turma *</span><input name="nome" value="${esc(t.nome || '')}" placeholder="Ex.: Turma Kids" required></label>
        <label class="campo"><span>Categoria</span><input name="categoria" value="${esc(t.categoria || '')}" placeholder="Kids, Adulto, Feminino, Competição…" list="cats"></label>
        <datalist id="cats"><option>Kids</option><option>Juvenil</option><option>Adulto</option><option>Feminino</option><option>Iniciantes</option><option>Competição</option><option>No-Gi</option></datalist>
        <label class="campo"><span>Professor</span><select name="professor_id"><option value="">—</option>${profs.filter(p => p.ativo || p.id === t.professor_id).map(p => `<option value="${p.id}" ${p.id === t.professor_id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>
        <div class="campo inteira"><span class="muted small" style="display:block;margin-bottom:6px">Dias da semana *</span><div class="dias-escolha">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="dias[]" value="${d}" ${t.dias.includes(d) ? 'checked' : ''}><span>${DIAS[d]}</span></label>`).join('')}</div></div>
        <label class="campo"><span>Início</span><input type="time" name="hora_inicio" value="${esc(t.hora_inicio || '')}" required></label>
        <label class="campo"><span>Término</span><input type="time" name="hora_fim" value="${esc(t.hora_fim || '')}"></label>
        ${t.id ? `<label class="inteira" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="ativo" ${t.ativo ? 'checked' : ''}> Turma ativa</label>` : ''}
      </form>`,
      rodape: `${t.id ? '<button class="btn perigo" data-excluir style="margin-right:auto">Excluir</button>' : ''}<button class="btn" data-fechar>Cancelar</button><button class="btn prim" data-salvar>Salvar</button>`,
      aoAbrir: (el, fechar) => {
        el.querySelector('[data-salvar]').onclick = async e => {
          const d = lerForm(el.querySelector('form')); if (!t.id) d.ativo = true;
          try { await enviando(e.currentTarget, () => api(t.id ? 'PUT' : 'POST', t.id ? `/api/admin/turmas/${t.id}` : '/api/admin/turmas', d)); toast('Turma salva'); fechar(); navegar(); } catch {}
        };
        el.querySelector('[data-excluir]')?.addEventListener('click', async () => {
          fechar();
          if (!await confirmar(`Excluir a turma <b>${esc(t.nome)}</b>? Os alunos continuam cadastrados, mas saem desta turma e o histórico de presenças dela será apagado.`, { titulo: 'Excluir turma', botao: 'Excluir', perigo: true })) return;
          await api('DELETE', `/api/admin/turmas/${t.id}`); toast('Turma excluída'); navegar();
        });
      },
    });
  }

  rota('admin', '/turmas/:id/chamada', async (view, p, vivo) => {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    const data = params.get('data') || hoje();
    const c = await api('GET', `/api/admin/turmas/${p.id}/chamada?data=${data}`);
    if (!vivo()) return;
    const temAulaNoDia = c.turma.dias.includes(new Date(data + 'T12:00').getDay());
    const estado = Object.fromEntries(c.alunos.map(a => [a.id, a.status || (a.justificativa === 'aceita' ? 'justificada' : null)]));
    view.innerHTML = `
      <a href="#/turmas" class="btn sm fantasma" style="margin:0 0 10px -8px">${ic('voltar')}<span>Turmas</span></a>
      ${cab(`Chamada · ${esc(c.turma.nome)}`, `${diasTxt(c.turma.dias)} · ${horario(c.turma)}${c.turma.professor_nome ? ` · Prof. ${esc(c.turma.professor_nome)}` : ''}`)}
      <div class="card" style="margin-bottom:14px"><div class="acoes" style="align-items:end">
        <label class="campo" style="max-width:200px"><span>Data da aula</span><input type="date" id="data-chamada" value="${data}"></label>
        <div class="muted small" style="padding-bottom:10px">${diaSemana(data)}${temAulaNoDia ? '' : ' · <span style="color:var(--warn)">esta turma normalmente não tem aula neste dia</span>'}</div>
        <button class="btn sm" id="todos-p" style="margin-left:auto;margin-bottom:4px">Marcar todos presentes</button>
      </div></div>
      <div class="card">${c.alunos.length ? c.alunos.map(a => `
        <div class="chamada-item" data-aluno="${a.id}">
          <div class="avatar">${esc(iniciais(a.nome))}</div>
          <div class="corpo" style="flex:1;min-width:0"><div class="titulo" style="font-weight:600">${esc(a.nome)}</div>
            <div class="sub muted small">${a.origem === 'checkin' ? 'Fez check-in pelo app' : ''}${a.justificativa ? `${a.origem === 'checkin' ? ' · ' : ''}Justificativa: ${{ pendente: 'em análise', aceita: 'aceita', recusada: 'recusada' }[a.justificativa]}` : ''}</div></div>
          <div class="seg">
            <button type="button" class="p" data-s="presente" title="Presente">P</button>
            <button type="button" class="f" data-s="falta" title="Falta">F</button>
            <button type="button" class="j" data-s="justificada" title="Falta justificada">J</button>
          </div>
        </div>`).join('') : vazio('Nenhum aluno nesta turma. Adicione alunos pela tela de cadastro.')}</div>
      ${c.alunos.length ? `<div class="acoes secao" style="justify-content:space-between;align-items:center"><span class="muted small" id="contagem"></span><button class="btn prim" id="salvar-chamada">${ic('check')}<span>Salvar chamada</span></button></div>` : ''}`;
    const pintar = () => {
      view.querySelectorAll('[data-aluno]').forEach(row => {
        const s = estado[row.dataset.aluno];
        row.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === s));
      });
      const v = Object.values(estado);
      const el = document.getElementById('contagem');
      if (el) el.textContent = `${v.filter(x => x === 'presente').length} presente(s) · ${v.filter(x => x === 'falta').length} falta(s) · ${v.filter(x => x === 'justificada').length} justificada(s) · ${v.filter(x => !x).length} sem marcação`;
    };
    pintar();
    view.onclick = e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      const id = b.closest('[data-aluno]').dataset.aluno;
      estado[id] = estado[id] === b.dataset.s ? null : b.dataset.s;
      pintar();
    };
    document.getElementById('todos-p').onclick = () => { Object.keys(estado).forEach(k => { if (estado[k] !== 'justificada') estado[k] = 'presente'; }); pintar(); };
    document.getElementById('data-chamada').onchange = e => { location.hash = `#/turmas/${p.id}/chamada?data=${e.target.value}`; };
    const salvar = document.getElementById('salvar-chamada');
    if (salvar) salvar.onclick = async () => {
      try {
        await enviando(salvar, () => api('POST', `/api/admin/turmas/${p.id}/chamada`, { data, registros: Object.entries(estado).map(([aluno_id, status]) => ({ aluno_id, status })) }));
        toast('Chamada salva');
      } catch {}
    };
  });

  // ================= FINANCEIRO =================
  rota('admin', '/financeiro', async (view, _, vivo) => {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    const mes = params.get('mes') || mesAtual();
    const status = params.get('status') || '';
    const d = await api('GET', `/api/admin/mensalidades?mes=${mes}`);
    if (!vivo()) return;
    const ir = (m, s) => `#/financeiro?mes=${m}${s ? `&status=${s}` : ''}`;
    const lista = status ? d.mensalidades.filter(m => m.status === status) : d.mensalidades;
    const cont = s => d.mensalidades.filter(m => m.status === s).length;
    view.innerHTML = `
      ${cab('Financeiro', 'Mensalidades geradas automaticamente para cada aluno ativo', `<button class="btn" id="csv">Exportar planilha</button>`)}
      <div class="acoes" style="align-items:center;margin-bottom:16px">
        <a class="btn sm" href="${ir(somaMes(mes, -1), status)}" aria-label="Mês anterior">${ic('voltar')}</a>
        <h2 style="min-width:150px;text-align:center;text-transform:capitalize">${compLongo(mes)}</h2>
        <a class="btn sm" href="${ir(somaMes(mes, 1), status)}" aria-label="Próximo mês" style="transform:scaleX(-1)">${ic('voltar')}</a>
        ${mes !== mesAtual() ? `<a class="btn sm fantasma" href="${ir(mesAtual(), status)}">Mês atual</a>` : ''}
      </div>
      <div class="grid g4" style="margin-bottom:16px">
        <div class="card kpi"><div class="rotulo">Previsto</div><div class="valor">${brl(d.resumo.total)}</div><div class="det">${d.mensalidades.filter(m => m.status !== 'isento').length} mensalidade(s)</div></div>
        <div class="card kpi"><div class="rotulo">Recebido</div><div class="valor" style="color:var(--ok)">${brl(d.resumo.pago)}</div><div class="det">${cont('pago')} paga(s)</div></div>
        <div class="card kpi"><div class="rotulo">A vencer</div><div class="valor" style="color:var(--warn)">${brl(d.resumo.pendente)}</div><div class="det">${cont('pendente')} em aberto</div></div>
        <div class="card kpi"><div class="rotulo">Atrasado</div><div class="valor" style="color:var(--bad)">${brl(d.resumo.atrasado)}</div><div class="det">${cont('atrasado')} vencida(s)</div></div>
      </div>
      <div class="tabs">
        ${[['', 'Todas', d.mensalidades.length], ['atrasado', 'Atrasadas', cont('atrasado')], ['pendente', 'A vencer', cont('pendente')], ['pago', 'Pagas', cont('pago')], ['isento', 'Isentas', cont('isento')]]
          .map(([s, r, n]) => `<button class="${status === s ? 'ativo' : ''}" onclick="location.hash='${ir(mes, s)}'">${r} (${n})</button>`).join('')}
      </div>
      <div class="card" id="lista-mens">${lista.length ? `<div class="lista">${lista.map(m => `
        <div class="item">
          <a class="avatar" href="#/alunos/${m.aluno_id}">${esc(iniciais(m.nome))}</a>
          <a class="corpo" href="#/alunos/${m.aluno_id}" style="color:inherit"><div class="titulo">${esc(m.nome)}</div>
            <div class="sub">${m.status === 'pago' ? `Pago em ${dataBR(m.pago_em)} · ${esc(m.forma || '')}` : `Vence ${dataBR(m.vencimento)}`}${m.obs ? ` · ${esc(m.obs)}` : ''}</div></a>
          <div class="num" style="font-weight:600">${brl(m.status === 'pago' ? (m.valor_pago ?? m.valor) : m.valor)}</div>
          <span class="so-desktop">${tagMens(m.status)}</span>
          <div class="acoes">
            ${m.status === 'atrasado' ? linkWhats(m.telefone || m.resp_telefone, msgCobranca(m.nome, m.valor, 1), '', 'btn sm') : ''}
            ${m.status === 'pago' || m.status === 'isento' ? `<button class="btn sm fantasma" data-m="${m.id}">Desfazer</button>` : `<button class="btn sm ok" data-m="${m.id}">Receber</button><button class="btn sm fantasma so-desktop" data-m="${m.id}" data-op="isentar">Isentar</button>`}
          </div>
        </div>`).join('')}</div>` : vazio(d.mensalidades.length ? 'Nada nesta categoria.' : 'Nenhuma mensalidade neste mês.')}</div>`;
    document.getElementById('lista-mens').onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      const m = d.mensalidades.find(x => x.id === Number(b.dataset.m));
      if (b.dataset.op === 'isentar') isentar(m, navegar); else acoesMensalidade(m, navegar);
    };
    document.getElementById('csv').onclick = () => {
      const linhas = [['Aluno', 'Competência', 'Vencimento', 'Valor', 'Status', 'Pago em', 'Valor pago', 'Forma', 'Obs']]
        .concat(d.mensalidades.map(m => [m.nome, compBR(m.competencia), dataBR(m.vencimento), String(m.valor).replace('.', ','), m.status, m.pago_em ? dataBR(m.pago_em) : '', m.valor_pago != null ? String(m.valor_pago).replace('.', ',') : '', m.forma || '', m.obs || '']));
      const csv = '﻿' + linhas.map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = `mensalidades-${mes}.csv`; a.click();
    };
  });

  // ================= PROFESSORES =================
  rota('admin', '/professores', async (view, _, vivo) => {
    const profs = await api('GET', '/api/admin/professores');
    if (!vivo()) return;
    view.innerHTML = `
      ${cab('Professores', `${profs.filter(p => p.ativo).length} professor(es) ativo(s)`, `<button class="btn prim" id="novo-prof">${ic('mais1')}<span>Novo professor</span></button>`)}
      ${profs.length ? `<div class="grid g3">${profs.map(p => `
        <div class="card" style="${p.ativo ? '' : 'opacity:.55'}">
          <div class="item" style="padding:0"><div class="avatar">${esc(iniciais(p.nome))}</div><div class="corpo"><div class="titulo">${esc(p.nome)}</div><div class="sub">${p.faixa ? `Faixa ${esc(p.faixa)}` : ''}${p.ativo ? '' : ' · inativo'}</div></div></div>
          ${p.faixa ? `<div style="margin-top:12px">${faixa(p.faixa, 0)}</div>` : ''}
          <div style="margin-top:12px" class="acoes">${(p.especialidades || '').split(',').map(s => s.trim()).filter(Boolean).map(s => `<span class="tag">${esc(s)}</span>`).join('') || '<span class="muted small">Sem especialidades cadastradas</span>'}</div>
          ${p.bio ? `<p class="muted small" style="margin:10px 0 0">${esc(p.bio)}</p>` : ''}
          <div class="muted small" style="margin-top:12px">${p.total_turmas} turma(s)${p.telefone ? ` · ${esc(p.telefone)}` : ''}</div>
          <div class="acoes" style="margin-top:12px"><button class="btn sm" data-editar="${p.id}">Editar</button>${linkWhats(p.telefone, '')}</div>
        </div>`).join('')}</div>` : vazio('Nenhum professor cadastrado.')}`;
    const abrir = p => {
      p = p || { ativo: 1 };
      modal({
        titulo: p.id ? 'Editar professor' : 'Novo professor',
        corpo: `<form class="form-grid">
          <label class="campo inteira"><span>Nome *</span><input name="nome" value="${esc(p.nome || '')}" required></label>
          <label class="campo"><span>Faixa</span><select name="faixa"><option value="">—</option>${FAIXAS.map(f => `<option ${p.faixa === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          <label class="campo"><span>Telefone / WhatsApp</span><input name="telefone" value="${esc(p.telefone || '')}" inputmode="tel"></label>
          <label class="campo inteira"><span>E-mail</span><input type="email" name="email" value="${esc(p.email || '')}"></label>
          <label class="campo inteira"><span>Especialidades (separe por vírgula)</span><input name="especialidades" value="${esc(p.especialidades || '')}" placeholder="Jiu-Jitsu Kids, No-Gi, Defesa pessoal, Competição"></label>
          <label class="campo inteira"><span>Mini biografia</span><textarea name="bio" placeholder="Títulos, tempo de treino…">${esc(p.bio || '')}</textarea></label>
          ${p.id ? `<label class="inteira" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="ativo" ${p.ativo ? 'checked' : ''}> Professor ativo</label>` : ''}
        </form>`,
        rodape: `${p.id ? '<button class="btn perigo" data-excluir style="margin-right:auto">Excluir</button>' : ''}<button class="btn" data-fechar>Cancelar</button><button class="btn prim" data-salvar>Salvar</button>`,
        aoAbrir: (el, fechar) => {
          el.querySelector('[data-salvar]').onclick = async e => {
            const d = lerForm(el.querySelector('form')); if (!p.id) d.ativo = true;
            try { await enviando(e.currentTarget, () => api(p.id ? 'PUT' : 'POST', p.id ? `/api/admin/professores/${p.id}` : '/api/admin/professores', d)); toast('Professor salvo'); fechar(); navegar(); } catch {}
          };
          el.querySelector('[data-excluir]')?.addEventListener('click', async () => {
            fechar();
            if (!await confirmar(`Excluir o professor <b>${esc(p.nome)}</b>? As turmas dele ficarão sem professor definido.`, { titulo: 'Excluir professor', botao: 'Excluir', perigo: true })) return;
            await api('DELETE', `/api/admin/professores/${p.id}`); toast('Professor excluído'); navegar();
          });
        },
      });
    };
    document.getElementById('novo-prof').onclick = () => abrir(null);
    view.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => abrir(profs.find(p => p.id === Number(b.dataset.editar))));
  });

  // ================= JUSTIFICATIVAS =================
  rota('admin', '/justificativas', async (view, _, vivo) => {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    const status = params.has('status') ? params.get('status') : 'pendente';
    const l = await api('GET', `/api/admin/justificativas${status ? `?status=${status}` : ''}`);
    if (!vivo()) return;
    view.innerHTML = `
      ${cab('Justificativas de falta', 'Enviadas pelos alunos pelo app')}
      <div class="tabs">${[['pendente', 'Pendentes'], ['aceita', 'Aceitas'], ['recusada', 'Recusadas'], ['', 'Todas']].map(([s, r]) => `<button class="${status === s ? 'ativo' : ''}" onclick="location.hash='#/justificativas?status=${s}'">${r}</button>`).join('')}</div>
      ${l.length ? `<div class="grid g2">${l.map(j => `
        <div class="card">
          <div class="card-titulo" style="margin-bottom:8px"><a href="#/alunos/${j.aluno_id}" style="color:inherit"><h2>${esc(j.nome)}</h2></a>${tagJust(j.status)}</div>
          <div class="muted small">${diaSemana(j.data)}, ${dataBR(j.data)}${j.turma ? ` · ${esc(j.turma)}` : ''} · enviada em ${dataBR(j.criado_em)}</div>
          <p style="margin:12px 0">“${esc(j.motivo)}”</p>
          ${j.resposta ? `<p class="muted small" style="margin:0 0 12px">Resposta: ${esc(j.resposta)}</p>` : ''}
          ${j.status === 'pendente' ? `<div class="acoes"><button class="btn sm ok" data-j="${j.id}" data-s="aceita">${ic('check')}<span>Aceitar</span></button><button class="btn sm perigo" data-j="${j.id}" data-s="recusada">Recusar</button></div>` : ''}
        </div>`).join('')}</div>` : vazio(status === 'pendente' ? 'Nenhuma justificativa pendente. 👊' : 'Nada por aqui.')}`;
    view.querySelectorAll('[data-j]').forEach(b => b.onclick = () => {
      const aceitar = b.dataset.s === 'aceita';
      modal({
        titulo: aceitar ? 'Aceitar justificativa' : 'Recusar justificativa',
        corpo: `<label class="campo"><span>Mensagem para o aluno (opcional)</span><textarea name="resposta" placeholder="${aceitar ? 'Ex.: Melhoras! Te esperamos na próxima aula.' : 'Ex.: Motivo não se enquadra nas regras.'}"></textarea></label>
          <p class="muted small">${aceitar ? 'A aula será marcada como falta justificada.' : 'Se havia falta justificada, ela volta a ser falta.'}</p>`,
        rodape: `<button class="btn" data-fechar>Cancelar</button><button class="btn ${aceitar ? 'prim' : 'perigo'}" data-ok>${aceitar ? 'Aceitar' : 'Recusar'}</button>`,
        aoAbrir: (el, fechar) => el.querySelector('[data-ok]').onclick = async e => {
          try { await enviando(e.currentTarget, () => api('POST', `/api/admin/justificativas/${b.dataset.j}`, { status: b.dataset.s, resposta: el.querySelector('textarea').value })); toast(aceitar ? 'Justificativa aceita' : 'Justificativa recusada'); fechar(); atualizarBadges(); navegar(); } catch {}
        },
      });
    });
  });

  // ================= AVISOS =================
  rota('admin', '/avisos', async (view, _, vivo) => {
    const avisos = await api('GET', '/api/admin/avisos');
    if (!vivo()) return;
    view.innerHTML = `
      ${cab('Avisos', 'Aparecem na tela inicial de todos os alunos')}
      <div class="grid g2" style="align-items:start">
        <form class="card pilha" id="form-aviso">
          <h2>Novo aviso</h2>
          <label class="campo"><span>Título *</span><input name="titulo" placeholder="Ex.: Não haverá aula no feriado" required></label>
          <label class="campo"><span>Mensagem</span><textarea name="texto" placeholder="Detalhes do aviso…"></textarea></label>
          <button class="btn prim" type="submit">Publicar aviso</button>
        </form>
        <div class="card">${avisos.length ? avisos.map(a => `
          <div class="item" style="align-items:flex-start"><div class="corpo"><div class="titulo" style="white-space:normal">${esc(a.titulo)}</div>
            ${a.texto ? `<div style="margin:4px 0;white-space:pre-wrap">${esc(a.texto)}</div>` : ''}<div class="sub">${dataBR(a.criado_em)}</div></div>
            <button class="btn sm fantasma perigo" data-del="${a.id}">Apagar</button></div>`).join('') : vazio('Nenhum aviso publicado.')}</div>
      </div>`;
    document.getElementById('form-aviso').onsubmit = async e => {
      e.preventDefault();
      try { await enviando(e.target.querySelector('button'), () => api('POST', '/api/admin/avisos', lerForm(e.target))); toast('Aviso publicado'); navegar(); } catch {}
    };
    view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!await confirmar('Apagar este aviso? Ele some da tela dos alunos.', { botao: 'Apagar', perigo: true })) return;
      await api('DELETE', `/api/admin/avisos/${b.dataset.del}`); toast('Aviso apagado'); navegar();
    });
  });

  // ================= CONFIGURAÇÕES =================
  rota('admin', '/config', async (view, _, vivo) => {
    const { config: c, admins } = await api('GET', '/api/admin/config');
    if (!vivo()) return;
    const me = App.estado.me;
    view.innerHTML = `
      ${cab('Configurações')}
      <div class="grid g2" style="align-items:start">
        <form class="card pilha" id="form-cfg">
          <h2>Dados da academia</h2>
          <label class="campo"><span>Nome da escola</span><input name="escola" value="${esc(c.escola)}"></label>
          <label class="campo"><span>Instagram</span><input name="instagram" value="${esc(c.instagram)}"></label>
          <label class="campo"><span>Chave PIX (aparece para o aluno pagar)</span><input name="pix" value="${esc(c.pix)}" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"></label>
          <label class="campo"><span>WhatsApp da academia (para o aluno enviar comprovante)</span><input name="telefone" value="${esc(c.telefone)}" inputmode="tel"></label>
          <label class="campo"><span>Endereço</span><input name="endereco" value="${esc(c.endereco)}"></label>
          <button class="btn prim" type="submit">Salvar</button>
        </form>
        <div class="pilha">
          <div class="card">
            <div class="card-titulo"><h2>Administradores</h2><button class="btn sm" id="novo-admin">${ic('mais1')}<span>Adicionar</span></button></div>
            <p class="muted small" style="margin-top:-6px">Pessoas com acesso total ao painel (ex.: outros professores).</p>
            <div class="lista">${admins.map(a => `<div class="item"><div class="avatar">${esc(iniciais(a.nome))}</div><div class="corpo"><div class="titulo">${esc(a.nome)}</div><div class="sub">@${esc(a.username)}${a.id === me.id ? ' · você' : ''}</div></div>${a.id === me.id ? '' : `<button class="btn sm fantasma perigo" data-del="${a.id}">Remover</button>`}</div>`).join('')}</div>
          </div>
          <div class="card"><h2 style="margin-bottom:6px">Cópia de segurança</h2>
            <p class="muted small" style="margin:0 0 12px">Baixe uma cópia completa de todos os dados (alunos, pagamentos, presenças). Recomendado toda semana — guarde no Google Drive ou no computador.</p>
            <a class="btn" href="/api/admin/backup" download>Baixar backup agora</a></div>
          <div class="card"><h2 style="margin-bottom:10px">Minha conta</h2><button class="btn" data-acao="senha">${ic('chave')}<span>Trocar minha senha</span></button></div>
        </div>
      </div>`;
    document.getElementById('form-cfg').onsubmit = async e => {
      e.preventDefault();
      try { await enviando(e.target.querySelector('button'), () => api('PUT', '/api/admin/config', lerForm(e.target))); toast('Configurações salvas'); } catch {}
    };
    document.getElementById('novo-admin').onclick = () => modal({
      titulo: 'Novo administrador',
      corpo: `<form class="form-grid"><label class="campo inteira"><span>Nome</span><input name="nome" placeholder="Ex.: Professor Jhow"></label>
        <label class="campo inteira"><span>Usuário de login</span><input name="usuario" autocapitalize="none" placeholder="ex.: jhow" required></label></form>`,
      rodape: `<button class="btn" data-fechar>Cancelar</button><button class="btn prim" data-ok>Criar acesso</button>`,
      aoAbrir: (el, fechar) => el.querySelector('[data-ok]').onclick = async e => {
        const d = lerForm(el.querySelector('form'));
        try {
          const cred = await enviando(e.currentTarget, () => api('POST', '/api/admin/admins', d));
          fechar(); navegar();
          const msg = `Seu acesso de administrador ao app da ORIGEM:\n${location.origin}\nUsuário: ${cred.usuario}\nSenha: ${cred.senha}\n(troque a senha no primeiro acesso)`;
          modal({ titulo: 'Acesso criado', corpo: `<div class="credenciais"><div>Usuário: <b>${esc(cred.usuario)}</b></div><div>Senha: <b>${esc(cred.senha)}</b></div></div><p class="muted small">A senha aparece só agora.</p>`,
            rodape: `<button class="btn prim" data-c>${ic('copiar')}<span>Copiar</span></button>`, aoAbrir: el2 => { el2.querySelector('[data-c]').onclick = () => copiar(msg); } });
        } catch {}
      },
    });
    view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!await confirmar('Remover o acesso deste administrador?', { botao: 'Remover', perigo: true })) return;
      try { await api('DELETE', `/api/admin/admins/${b.dataset.del}`); toast('Acesso removido'); navegar(); } catch (e) { toast(e.message, true); }
    });
  });

  return { nav, atualizarBadges };
})();
