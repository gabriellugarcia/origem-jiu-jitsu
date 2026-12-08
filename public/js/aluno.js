// Área do aluno.
window.Aluno = (() => {
  const { api, esc, brl, dataBR, compBR, diasTxt, horario, hoje, diaSemana, whatsLink, tagMens, tagPres, tagJust, faixa,
    ic, toast, modal, lerForm, copiar, enviando, rota, navegar, DIAS_LONGOS } = App;

  const nav = {
    itens: [
      { href: '#/', rotulo: 'Início', ic: 'inicio' },
      { href: '#/pagamentos', rotulo: 'Pagamentos', ic: 'dinheiro' },
      { href: '#/aulas', rotulo: 'Aulas', ic: 'turmas' },
      { href: '#/jiujitsu', rotulo: 'Jiu-Jitsu', ic: 'livro' },
      { href: '#/perfil', rotulo: 'Perfil', ic: 'perfil' },
    ],
  };
  nav.barra = nav.itens;

  const vazio = t => `<div class="vazio">${t}</div>`;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  function blocoPix(pix, telefone, m) {
    if (!pix && !telefone) return '';
    const msg = m ? `Olá! Segue o comprovante da mensalidade de ${compBR(m.competencia)} (${brl(m.valor)}).` : 'Olá! Segue o comprovante da mensalidade.';
    const w = whatsLink(telefone, msg);
    return `<div class="divisor"></div>
      ${pix ? `<div class="muted small">Chave PIX</div><div class="acoes" style="align-items:center;margin:4px 0 10px"><code style="font-size:15px;overflow-wrap:anywhere">${esc(pix)}</code><button class="btn sm" data-pix="${esc(pix)}">${ic('copiar')}<span>Copiar</span></button></div>` : ''}
      ${w ? `<a class="btn sm" href="${w}" target="_blank" rel="noopener">${ic('whats')}<span>Enviar comprovante</span></a>` : ''}`;
  }
  const ligarPix = root => root.querySelectorAll('[data-pix]').forEach(b => b.onclick = () => copiar(b.dataset.pix));

  // Datas das aulas de uma turma: últimas 3 semanas + próximas 2.
  function datasDeAula(turma) {
    const out = [];
    const h = new Date(); h.setHours(12, 0, 0, 0);
    for (let i = -21; i <= 14; i++) {
      const d = new Date(h); d.setDate(h.getDate() + i);
      if (turma.dias.includes(d.getDay())) out.push(iso(d));
    }
    return out;
  }

  function modalJustificar(turmas, aoEnviar) {
    if (!turmas.length) return toast('Você ainda não está em nenhuma turma', true);
    const h = hoje();
    const opcoes = t => datasDeAula(t).map(d => `<option value="${d}">${diaSemana(d)}, ${dataBR(d)}${d === h ? ' (hoje)' : d > h ? ' (próxima)' : ''}</option>`).join('');
    const padrao = t => { const ds = datasDeAula(t); return ds.filter(d => d <= h).pop() || ds[0]; };
    modal({
      titulo: 'Justificar falta',
      corpo: `<form class="pilha">
        <label class="campo"><span>Turma</span><select name="turma_id">${turmas.map(t => `<option value="${t.id}">${esc(t.nome)} · ${diasTxt(t.dias)} ${horario(t)}</option>`).join('')}</select></label>
        <label class="campo"><span>Aula</span><select name="data"></select></label>
        <label class="campo"><span>Motivo</span><textarea name="motivo" placeholder="Ex.: estava doente, viagem, prova na escola…" required></textarea></label>
        <p class="muted small" style="margin:0">Você pode justificar uma falta que já aconteceu ou avisar com antecedência. O professor vai analisar.</p>
      </form>`,
      rodape: `<button class="btn" data-fechar>Cancelar</button><button class="btn prim" data-ok>Enviar justificativa</button>`,
      aoAbrir: (el, fechar) => {
        const f = el.querySelector('form');
        const encher = () => { const t = turmas.find(x => x.id === Number(f.turma_id.value)); f.data.innerHTML = opcoes(t); f.data.value = padrao(t); };
        f.turma_id.onchange = encher; encher();
        el.querySelector('[data-ok]').onclick = async e => {
          if (!f.motivo.value.trim()) { toast('Descreva o motivo', true); return f.motivo.focus(); }
          try { await enviando(e.currentTarget, () => api('POST', '/api/aluno/justificativas', lerForm(f))); toast('Justificativa enviada!'); fechar(); aoEnviar?.(); } catch {}
        };
      },
    });
  }

  // ================= INÍCIO =================
  rota('aluno', '/', async (view, _, vivo) => {
    const d = await api('GET', '/api/aluno/inicio');
    if (!vivo()) return;
    const a = d.aluno;
    const primeiro = a.nome.split(' ')[0];
    const atrasadas = d.abertas.filter(m => m.status === 'atrasado');
    const proxMens = d.abertas[0];
    const hora = new Date().getHours();
    const saudacao = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    const prox = d.proxima;
    const quando = prox ? (prox.data === hoje() ? 'Hoje' : (() => { const am = new Date(); am.setDate(am.getDate() + 1); return prox.data === iso(am) ? 'Amanhã' : DIAS_LONGOS[new Date(prox.data + 'T12:00').getDay()]; })()) : '';

    let cardMens;
    if (atrasadas.length) {
      const total = atrasadas.reduce((s, m) => s + m.valor, 0);
      cardMens = `<div class="card" style="border-color:rgba(226,87,76,.5)"><div class="card-titulo"><h2>Mensalidade</h2>${tagMens('atrasado')}</div>
        <div style="font-size:26px;font-weight:700;color:var(--bad)" class="num">${brl(total)}</div>
        <div class="muted small">${atrasadas.length > 1 ? `${atrasadas.length} mensalidades em atraso` : `${compBR(atrasadas[0].competencia)} venceu em ${dataBR(atrasadas[0].vencimento)}`}</div>
        ${blocoPix(d.pix, d.telefone, atrasadas[0])}</div>`;
    } else if (proxMens) {
      cardMens = `<div class="card"><div class="card-titulo"><h2>Mensalidade</h2>${tagMens('pendente')}</div>
        <div style="font-size:26px;font-weight:700" class="num">${brl(proxMens.valor)}</div>
        <div class="muted small">${compBR(proxMens.competencia)} · vence em ${dataBR(proxMens.vencimento)}</div>
        ${blocoPix(d.pix, d.telefone, proxMens)}</div>`;
    } else {
      cardMens = `<div class="card"><div class="card-titulo"><h2>Mensalidade</h2>${tagMens('pago')}</div>
        <div style="font-size:20px;font-weight:700;color:var(--ok)">Tudo em dia ✓</div>
        <div class="muted small">${a.mensalidade > 0 ? `Próxima: ${brl(a.mensalidade)} todo dia ${a.dia_vencimento}` : 'Sem mensalidades em aberto'}</div></div>`;
    }

    view.innerHTML = `
      <div class="card hero" style="margin-top:6px">
        <div class="muted small">${saudacao},</div>
        <div class="grande">Oss, ${esc(primeiro)}!</div>
        <div style="margin-top:14px">${faixa(a.faixa, a.graus, true)}</div>
        <div class="muted small" style="margin-top:8px">Faixa ${esc(a.faixa)} · ${a.graus} grau(s) · ${d.aulas_mes} treino(s) este mês</div>
      </div>

      ${d.checkin.length ? `<div class="card secao"><div class="card-titulo"><h2>Treino de hoje</h2></div>
        <div class="lista">${d.checkin.map(c => `<div class="item"><div class="corpo"><div class="titulo">${esc(c.turma)}</div><div class="sub">${c.hora_inicio || ''}${c.hora_fim ? '–' + c.hora_fim : ''}</div></div>
          ${c.feito ? `<span class="tag ok">${ic('check')} Presença confirmada</span>` : `<button class="btn sm prim" data-checkin="${c.turma_id}">Fazer check-in</button>`}</div>`).join('')}</div></div>` : ''}

      <div class="grid g2 secao">
        <div class="card">
          <div class="card-titulo"><h2>Próxima aula</h2>${ic('relogio')}</div>
          ${prox ? `<div style="font-size:24px;font-weight:700">${quando}, ${prox.hora_inicio || ''}</div>
            <div class="muted small">${esc(prox.turma)}${prox.professor ? ` · Prof. ${esc(prox.professor)}` : ''} · ${dataBR(prox.data)}</div>
            <div class="acoes" style="margin-top:14px"><button class="btn sm" id="bt-just">Não vou poder ir</button></div>`
          : `<div class="muted">Você ainda não está em nenhuma turma.</div>`}
        </div>
        ${cardMens}
      </div>

      <div class="grid g2 secao">
        <div class="card">
          <div class="card-titulo"><h2>Frequência</h2><span class="muted small">últimos 30 dias</span></div>
          ${d.frequencia.total ? `<div style="font-size:26px;font-weight:700" class="num">${d.frequencia.percentual}%</div>
            <div class="progresso" style="margin:10px 0"><i style="width:${d.frequencia.percentual}%"></i></div>
            <div class="muted small">${d.frequencia.presente} presença(s) · ${d.frequencia.falta} falta(s) · ${d.frequencia.justificada} justificada(s)</div>`
          : `<div class="muted">Ainda sem aulas registradas.</div>`}
        </div>
        <div class="card">
          <div class="card-titulo"><h2>Avisos da academia</h2>${ic('aviso')}</div>
          ${d.avisos.length ? d.avisos.map(v => `<div class="aviso"><div style="font-weight:600">${esc(v.titulo)}</div>${v.texto ? `<div class="small" style="white-space:pre-wrap;margin-top:2px">${esc(v.texto)}</div>` : ''}<div class="muted small">${dataBR(v.criado_em)}</div></div>`).join('') : '<div class="muted">Nenhum aviso no momento.</div>'}
        </div>
      </div>`;
    ligarPix(view);
    view.querySelectorAll('[data-checkin]').forEach(b => b.onclick = async () => {
      try { await enviando(b, () => api('POST', '/api/aluno/checkin', { turma_id: b.dataset.checkin })); toast('Check-in feito. Bom treino! 🥋'); navegar(); } catch {}
    });
    document.getElementById('bt-just')?.addEventListener('click', () => modalJustificar(d.turmas, navegar));
  });

  // ================= PAGAMENTOS =================
  rota('aluno', '/pagamentos', async (view, _, vivo) => {
    const d = await api('GET', '/api/aluno/pagamentos');
    if (!vivo()) return;
    const pagas = d.mensalidades.filter(m => m.status === 'pago');
    const abertas = d.mensalidades.filter(m => m.status === 'atrasado' || m.status === 'pendente');
    const totalPago = pagas.reduce((s, m) => s + (m.valor_pago ?? m.valor), 0);
    const totalAberto = abertas.reduce((s, m) => s + m.valor, 0);
    view.innerHTML = `
      <div class="topo" style="margin-top:6px"><h1>Pagamentos</h1></div>
      <div class="grid g2" style="margin-bottom:14px">
        <div class="card kpi"><div class="rotulo">Em aberto</div><div class="valor" style="color:${abertas.some(m => m.status === 'atrasado') ? 'var(--bad)' : 'var(--text)'}">${brl(totalAberto)}</div><div class="det">${abertas.length} mensalidade(s)</div>${abertas.length ? blocoPix(d.pix, d.telefone, abertas[abertas.length - 1]) : ''}</div>
        <div class="card kpi"><div class="rotulo">Total pago</div><div class="valor" style="color:var(--ok)">${brl(totalPago)}</div><div class="det">${pagas.length} mensalidade(s) paga(s)</div></div>
      </div>
      <div class="card">
        <h2 style="margin-bottom:12px">Histórico</h2>
        ${d.mensalidades.length ? `<div class="lista">${d.mensalidades.map(m => `
          <div class="item"><div class="corpo"><div class="titulo">${compBR(m.competencia)}</div>
            <div class="sub">${m.status === 'pago' ? `Pago em ${dataBR(m.pago_em)}${m.forma ? ` · ${esc(m.forma)}` : ''}` : m.status === 'isento' ? 'Isento' : `Vence em ${dataBR(m.vencimento)}`}</div></div>
            <div class="num" style="font-weight:600">${brl(m.status === 'pago' ? (m.valor_pago ?? m.valor) : m.valor)}</div>${tagMens(m.status)}</div>`).join('')}</div>`
        : vazio('Nenhuma mensalidade ainda.')}
      </div>`;
    ligarPix(view);
  });

  // ================= AULAS =================
  rota('aluno', '/aulas', async (view, _, vivo) => {
    const d = await api('GET', '/api/aluno/aulas');
    if (!vivo()) return;
    view.innerHTML = `
      <div class="topo" style="margin-top:6px"><h1>Minhas aulas</h1><button class="btn prim" id="bt-just">Justificar falta</button></div>
      <div class="grid g3" style="margin-bottom:14px">
        <div class="card kpi"><div class="rotulo">Frequência 30 dias</div><div class="valor">${d.frequencia.percentual ?? '—'}${d.frequencia.percentual !== null ? '%' : ''}</div><div class="det">${d.frequencia.presente} de ${d.frequencia.presente + d.frequencia.falta} aula(s)</div></div>
        <div class="card kpi"><div class="rotulo">Frequência 90 dias</div><div class="valor">${d.frequencia90.percentual ?? '—'}${d.frequencia90.percentual !== null ? '%' : ''}</div><div class="det">${d.frequencia90.presente} de ${d.frequencia90.presente + d.frequencia90.falta} aula(s)</div></div>
        <div class="card kpi"><div class="rotulo">Treinos no total</div><div class="valor">${d.total_aulas}</div><div class="det">desde a matrícula</div></div>
      </div>
      <div class="card" style="margin-bottom:14px">
        <h2 style="margin-bottom:12px">Meus horários</h2>
        ${d.turmas.length ? `<div class="lista">${d.turmas.map(t => `<div class="item"><div class="corpo"><div class="titulo">${esc(t.nome)}</div><div class="sub">${diasTxt(t.dias)} · ${horario(t)}${t.professor_nome ? ` · Prof. ${esc(t.professor_nome)}` : ''}</div></div>${t.categoria ? `<span class="tag">${esc(t.categoria)}</span>` : ''}</div>`).join('')}</div>` : vazio('Você ainda não está em nenhuma turma.')}
      </div>
      ${d.justificativas.length ? `<div class="card" style="margin-bottom:14px"><h2 style="margin-bottom:12px">Minhas justificativas</h2><div class="lista">${d.justificativas.map(j => `
        <div class="item" style="align-items:flex-start"><div class="corpo"><div class="titulo">${diaSemana(j.data)}, ${dataBR(j.data)}${j.turma ? ` · ${esc(j.turma)}` : ''}</div>
          <div class="sub" style="white-space:normal">“${esc(j.motivo)}”</div>${j.resposta ? `<div class="small" style="margin-top:4px">Professor: ${esc(j.resposta)}</div>` : ''}</div>${tagJust(j.status)}</div>`).join('')}</div></div>` : ''}
      <div class="card">
        <h2 style="margin-bottom:12px">Histórico de aulas</h2>
        ${d.presencas.length ? `<div class="lista">${d.presencas.map(p => `<div class="item"><div class="corpo"><div class="titulo">${diaSemana(p.data)}, ${dataBR(p.data)}</div><div class="sub">${esc(p.turma || '')}</div></div>${tagPres(p.status)}</div>`).join('')}</div>` : vazio('Suas presenças aparecerão aqui depois da chamada do professor ou do seu check-in.')}
      </div>`;
    document.getElementById('bt-just').onclick = () => modalJustificar(d.turmas, navegar);
  });

  // ================= PERFIL =================
  rota('aluno', '/perfil', async (view, _, vivo) => {
    const d = await api('GET', '/api/aluno/perfil');
    if (!vivo()) return;
    const a = d.aluno;
    const linha = (r, v) => v ? `<div class="linha"><span>${r}</span><span>${v}</span></div>` : '';
    view.innerHTML = `
      <div class="topo" style="margin-top:6px"><h1>Meu perfil</h1></div>
      <div class="grid g2" style="align-items:start">
        <div class="pilha">
          <div class="card">
            <div class="item" style="padding:0"><div class="avatar" style="width:52px;height:52px;font-size:18px">${esc(App.iniciais(a.nome))}</div><div class="corpo"><div class="titulo" style="font-size:17px">${esc(a.nome)}</div><div class="sub">@${esc(a.username)}</div></div></div>
            <div class="divisor"></div>
            ${linha('Nascimento', a.nascimento ? `${dataBR(a.nascimento)} (${a.idade} anos)` : '')}${linha('Telefone', esc(a.telefone))}${linha('E-mail', esc(a.email))}
            ${linha('Aluno desde', dataBR(a.data_inicio))}${linha('Mensalidade', a.mensalidade > 0 ? `${brl(a.mensalidade)} · dia ${a.dia_vencimento}` : '')}
            ${a.resp_nome ? linha('Responsável', `${esc(a.resp_nome)}${a.resp_parentesco ? ` (${esc(a.resp_parentesco)})` : ''}`) : ''}
            <p class="muted small" style="margin:12px 0 0">Algum dado errado? Avise seu professor para corrigir.</p>
          </div>
          ${d.professores.length ? `<div class="card"><h2 style="margin-bottom:12px">Meus professores</h2><div class="lista">${d.professores.map(p => `<div class="item"><div class="avatar">${esc(App.iniciais(p.nome))}</div><div class="corpo"><div class="titulo">${esc(p.nome)}</div><div class="sub">${p.faixa ? `Faixa ${esc(p.faixa)}` : ''}${p.especialidades ? ` · ${esc(p.especialidades)}` : ''}</div></div></div>`).join('')}</div></div>` : ''}
          <div class="card acoes"><button class="btn" data-acao="senha">${ic('chave')}<span>Trocar senha</span></button><button class="btn perigo" data-acao="sair">${ic('sair')}<span>Sair</span></button></div>
        </div>
        <div class="card">
          <h2 style="margin-bottom:12px">Minha graduação</h2>
          ${faixa(a.faixa, a.graus, true)}
          <div style="margin:8px 0 16px;font-weight:600">Faixa ${esc(a.faixa)} · ${a.graus} grau(s)</div>
          <div class="lista">${d.graduacoes.map(g => `<div class="item">${faixa(g.faixa, g.graus)}<div class="corpo"><div class="titulo">${esc(g.faixa)} · ${g.graus} grau(s)</div><div class="sub">${dataBR(g.data)}${g.obs ? ` · ${esc(g.obs)}` : ''}</div></div></div>`).join('')}</div>
        </div>
      </div>`;
  });

  return { nav };
})();
