// Seção educativa "Jiu-Jitsu": história, fundamentos, faixas, golpes, pontuação e etiqueta.
// Visível para alunos e administradores.
(() => {
  const { esc, faixa, ic, rota } = App;

  // ---------- conteúdo ----------
  const HISTORIA = [
    { quando: 'Japão feudal', titulo: 'A arte suave dos samurais',
      texto: '“Jiu-jitsu” (ou jujutsu) significa “arte suave”. Nasceu entre os samurais como forma de defesa quando a espada não podia ser usada: em vez de força contra força, usar o equilíbrio, as alavancas e a energia do oponente a seu favor.' },
    { quando: 'Fim do séc. XIX', titulo: 'Do jujutsu ao judô',
      texto: 'Jigoro Kano reuniu técnicas de várias escolas de jujutsu, valorizou o treino com resistência real (randori) e fundou o Kodokan Judô. Muitos dos seus alunos mantinham forte trabalho de luta no chão (ne-waza).' },
    { quando: '1914–1917', titulo: 'Mitsuyo Maeda chega ao Brasil',
      texto: 'Mitsuyo Maeda, o “Conde Koma”, viajou o mundo fazendo desafios e se estabeleceu em Belém do Pará. Lá ensinou Carlos Gracie e também Luiz França, entre outros alunos.' },
    { quando: 'Anos 1920–1950', titulo: 'Nasce o Jiu-Jitsu Brasileiro',
      texto: 'Carlos Gracie abriu academia no Rio de Janeiro e, com seus irmãos — com destaque para Hélio Gracie —, adaptou as técnicas para depender ainda menos de força e mais de técnica e alavanca, com ênfase na guarda e no jogo de chão. Paralelamente, a linhagem de Luiz França e Oswaldo Fadda levou a arte aos bairros e subúrbios.' },
    { quando: '1993', titulo: 'O mundo conhece o Jiu-Jitsu',
      texto: 'Royce Gracie, mais leve que a maioria dos adversários, venceu o primeiro UFC usando o jiu-jitsu. A arte se espalhou pelo planeta e se tornou base obrigatória do MMA.' },
    { quando: 'Hoje', titulo: 'Esporte, defesa pessoal e estilo de vida',
      texto: 'O jiu-jitsu é praticado em todo o mundo por crianças, mulheres e homens de todas as idades, com federações e campeonatos (de kimono e sem kimono), e é reconhecido como excelente ferramenta de disciplina, condicionamento, confiança e defesa pessoal.' },
  ];

  const PRINCIPIOS = [
    ['Alavanca, não força', 'Posicionar o corpo para multiplicar a sua força e anular a do oponente. É o que permite ao menor vencer o maior.'],
    ['Base', 'Manter o equilíbrio (pés, joelhos e quadril bem posicionados) para não ser derrubado nem raspado.'],
    ['Postura', 'Coluna alinhada e cabeça erguida na guarda do oponente: protege contra finalizações e raspagens.'],
    ['Posição antes da finalização', 'Primeiro controlar, depois finalizar. Uma posição dominante segura abre caminho para tudo.'],
    ['Movimento de quadril', 'A fuga de quadril (“camarão”) e a ponte são a base de quase todas as defesas e reposições de guarda.'],
    ['Pegadas', 'Quem controla as pegadas (gola, manga, calça, punho) controla a luta.'],
    ['Paciência e respiração', 'Respirar com calma e economizar energia. Às vezes, a melhor técnica é esperar o momento certo.'],
    ['Segurança em primeiro lugar', 'Bater (tapinha) assim que sentir uma finalização encaixada, e soltar imediatamente quando o parceiro bater.'],
  ];

  const POSICOES = [
    ['Guarda fechada', 'Por baixo, com as pernas cruzadas nas costas do oponente. Posição defensiva e ofensiva ao mesmo tempo.'],
    ['Guarda aberta', 'Pernas soltas, com pés e pegadas controlando o oponente (aranha, De La Riva, borboleta, laço…).'],
    ['Meia-guarda', 'Uma perna do oponente presa entre as suas. Ótima para raspagens e recuperação.'],
    ['Cem quilos (lateral)', 'Por cima, de lado e peito com peito, controlando o oponente no chão.'],
    ['Joelho na barriga', 'Joelho sobre o abdômen do oponente: pressão e mobilidade para atacar.'],
    ['Montada', 'Sentado sobre o tronco do oponente. Uma das posições mais dominantes.'],
    ['Pegada das costas', 'Atrás do oponente com os ganchos (pés) por dentro das pernas. A posição mais perigosa para quem está na frente.'],
    ['Norte-sul', 'Por cima, cabeça com cabeça em sentidos opostos, controlando o tronco.'],
  ];

  const FAIXAS_ADULTO = [
    { f: 'Branca', g: 0, nome: 'Branca', txt: 'O começo de tudo. Aprender fundamentos, posições, defesas, quedas básicas e a etiqueta do tatame.' },
    { f: 'Azul', g: 0, nome: 'Azul', txt: 'Domínio dos fundamentos. Começa a encadear técnicas e a defender com consistência. Idade mínima: 16 anos.' },
    { f: 'Roxa', g: 0, nome: 'Roxa', txt: 'Desenvolve o próprio estilo de jogo e passa a ajudar os mais novos. Mínimo de cerca de 2 anos na azul.' },
    { f: 'Marrom', g: 0, nome: 'Marrom', txt: 'Refinamento técnico, timing e estratégia. Etapa de preparação para a faixa preta.' },
    { f: 'Preta', g: 0, nome: 'Preta', txt: 'Conhecimento completo dos fundamentos e capacidade de ensinar. Recebe graus (1º ao 6º) com o passar dos anos de dedicação.' },
    { f: 'Coral', g: 0, nome: 'Coral (vermelha e preta)', txt: 'Mestre — 7º grau. Décadas dedicadas à arte.' },
    { f: 'Vermelha-Branca', g: 0, nome: 'Vermelha e branca', txt: 'Mestre — 8º grau.' },
    { f: 'Vermelha', g: 0, nome: 'Vermelha', txt: 'Grão-mestre — 9º e 10º graus. Reservada a quem marcou a história do jiu-jitsu.' },
  ];

  const FAIXAS_KIDS = [
    { cor: 'Branca', variacoes: ['Branca'], txt: 'Início, em qualquer idade.' },
    { cor: 'Cinza', variacoes: ['Cinza-Branca', 'Cinza', 'Cinza-Preta'], txt: 'A partir de 4 anos.' },
    { cor: 'Amarela', variacoes: ['Amarela-Branca', 'Amarela', 'Amarela-Preta'], txt: 'A partir de 7 anos.' },
    { cor: 'Laranja', variacoes: ['Laranja-Branca', 'Laranja', 'Laranja-Preta'], txt: 'A partir de 10 anos.' },
    { cor: 'Verde', variacoes: ['Verde-Branca', 'Verde', 'Verde-Preta'], txt: 'A partir de 13 anos.' },
  ];

  const GOLPES = [
    // Finalizações
    { cat: 'Finalizações', nome: 'Mata-leão', aka: 'Rear naked choke', nivel: 'Iniciante', txt: 'Estrangulamento pelas costas com o braço envolvendo o pescoço e o outro braço travando a cabeça. Talvez a finalização mais eficiente do jiu-jitsu.' },
    { cat: 'Finalizações', nome: 'Chave de braço', aka: 'Armlock', nivel: 'Iniciante', txt: 'Hiperextensão do cotovelo, com o braço do oponente entre as pernas e o quadril funcionando como alavanca. Pode sair da guarda, da montada ou do cem quilos.' },
    { cat: 'Finalizações', nome: 'Triângulo', aka: 'Sankaku-jime', nivel: 'Iniciante', txt: 'Estrangulamento com as pernas, prendendo o pescoço e um braço do oponente em forma de triângulo. Clássico da guarda.' },
    { cat: 'Finalizações', nome: 'Kimura', aka: 'Ude-garami invertido', nivel: 'Iniciante', txt: 'Chave de ombro em que se torce o braço do oponente para trás das costas usando a pegada em “figura de quatro”. Homenagem ao judoca Masahiko Kimura.' },
    { cat: 'Finalizações', nome: 'Americana', aka: 'Key lock', nivel: 'Iniciante', txt: 'Chave de ombro com o braço do oponente dobrado para cima, normalmente aplicada do cem quilos ou da montada.' },
    { cat: 'Finalizações', nome: 'Estrangulamento cruzado', aka: 'Juji-jime', nivel: 'Iniciante', txt: 'Com as duas mãos na gola do oponente, cruzadas, aproximando os cotovelos. Muito usado da guarda fechada e da montada.' },
    { cat: 'Finalizações', nome: 'Guilhotina', aka: 'Guillotine', nivel: 'Intermediário', txt: 'Estrangulamento pela frente, envolvendo o pescoço com o braço. Aparece muito quando o oponente tenta uma queda com a cabeça baixa.' },
    { cat: 'Finalizações', nome: 'Omoplata', aka: 'Ashi-sankaku-garami', nivel: 'Intermediário', txt: 'Chave de ombro usando as pernas a partir da guarda. Mesmo quando não finaliza, costuma gerar uma raspagem.' },
    { cat: 'Finalizações', nome: 'Ezequiel', aka: 'Sode-guruma-jime', nivel: 'Intermediário', txt: 'Estrangulamento com a manga do próprio kimono. Curiosamente pode ser feito até de dentro da guarda do oponente.' },
    { cat: 'Finalizações', nome: 'Chave de pé reta', aka: 'Straight ankle lock', nivel: 'Intermediário', txt: 'Pressão no tendão de Aquiles e no tornozelo. Permitida a partir de faixas específicas conforme as regras de cada federação.' },
    // Raspagens
    { cat: 'Raspagens', nome: 'Tesoura', aka: 'Scissor sweep', nivel: 'Iniciante', txt: 'Da guarda, uma perna corta na altura dos joelhos do oponente enquanto a outra empurra, invertendo a posição.' },
    { cat: 'Raspagens', nome: 'Pêndulo', aka: 'Flower sweep', nivel: 'Iniciante', txt: 'Da guarda fechada, controle o braço e a perna do mesmo lado e use o balanço da perna para virar o oponente.' },
    { cat: 'Raspagens', nome: 'Raspagem de gancho', aka: 'Butterfly sweep', nivel: 'Iniciante', txt: 'Sentado, com os pés por dentro das coxas do oponente (ganchos), levanta-o e joga para o lado.' },
    { cat: 'Raspagens', nome: 'Balão', aka: 'Tomoe-nage', nivel: 'Intermediário', txt: 'Com os pés no quadril do oponente, puxa as pegadas e o lança por cima de você.' },
    { cat: 'Raspagens', nome: 'Raspagem da meia-guarda', aka: 'Old school sweep', nivel: 'Intermediário', txt: 'Por baixo na meia-guarda, pega a perna do oponente por baixo e o desequilibra para chegar por cima.' },
    // Passagens
    { cat: 'Passagens', nome: 'Toreando', aka: 'Toreando pass', nivel: 'Iniciante', txt: 'Controla as calças do oponente, empurra as pernas para um lado e contorna pelo outro, como um toureiro.' },
    { cat: 'Passagens', nome: 'Emborcada / pressão de joelho', aka: 'Knee slice', nivel: 'Iniciante', txt: 'O joelho corta por cima da coxa do oponente enquanto o peso pressiona, chegando ao cem quilos.' },
    { cat: 'Passagens', nome: 'Passagem por baixo da perna', aka: 'Over-under pass', nivel: 'Intermediário', txt: 'Um braço por baixo de uma perna e outro por cima da outra: empilha o quadril e passa com pressão.' },
    { cat: 'Passagens', nome: 'Abertura da guarda em pé', aka: 'Standing guard break', nivel: 'Iniciante', txt: 'Ficar em pé com boa postura para abrir a guarda fechada antes de passar, longe dos ataques de baixo.' },
    // Quedas
    { cat: 'Quedas', nome: 'Baiana', aka: 'Double leg', nivel: 'Iniciante', txt: 'Entra nas duas pernas do oponente e o derruba projetando com o ombro.' },
    { cat: 'Quedas', nome: 'Single leg', aka: 'Queda de uma perna', nivel: 'Iniciante', txt: 'Captura uma perna e desequilibra o oponente para derrubá-lo.' },
    { cat: 'Quedas', nome: 'O-soto-gari', aka: 'Grande ceifada externa', nivel: 'Iniciante', txt: 'Queda do judô: desequilibra para trás e ceifa a perna de apoio do oponente.' },
    { cat: 'Quedas', nome: 'O-goshi', aka: 'Grande quadril', nivel: 'Iniciante', txt: 'Queda de quadril do judô: encaixa o quadril e projeta o oponente por cima.' },
    { cat: 'Quedas', nome: 'Puxar para a guarda', aka: 'Guard pull', nivel: 'Iniciante', txt: 'Não é uma queda: é levar a luta para o chão sentando e já colocando o oponente na sua guarda.' },
    // Defesas e fugas
    { cat: 'Fugas e defesas', nome: 'Fuga de quadril', aka: 'Camarão / shrimp', nivel: 'Iniciante', txt: 'Movimento lateral do quadril para criar espaço e repor a guarda. Base de quase todas as defesas.' },
    { cat: 'Fugas e defesas', nome: 'Upa', aka: 'Ponte / bridge', nivel: 'Iniciante', txt: 'Fuga da montada: prende braço e perna do mesmo lado e faz a ponte para virar por cima.' },
    { cat: 'Fugas e defesas', nome: 'Saída da montada pelo cotovelo', aka: 'Elbow escape', nivel: 'Iniciante', txt: 'Usa cotovelo e fuga de quadril para recolocar a perna e recuperar a guarda.' },
    { cat: 'Fugas e defesas', nome: 'Levantada técnica', aka: 'Technical stand-up', nivel: 'Iniciante', txt: 'Forma segura de se levantar do chão, protegendo-se e mantendo distância. Essencial na defesa pessoal.' },
  ];

  const PONTOS = [
    ['Queda', 2, 'Derrubar o oponente e ficar por cima.'],
    ['Raspagem', 2, 'Estando por baixo na guarda, inverter e ficar por cima.'],
    ['Joelho na barriga', 2, 'Joelho sobre o abdômen do oponente, com controle.'],
    ['Passagem de guarda', 3, 'Passar pelas pernas do oponente e estabilizar ao lado ou no norte-sul.'],
    ['Montada', 4, 'Sentar sobre o tronco do oponente com controle.'],
    ['Pegada das costas', 4, 'Controlar as costas com os dois ganchos.'],
  ];

  const ETIQUETA = [
    'Cumprimente o professor e os colegas ao entrar e sair do tatame.',
    'Kimono limpo a cada treino, faixa amarrada corretamente.',
    'Unhas das mãos e dos pés curtas e limpas. Retire anéis, brincos e relógios.',
    'Nunca pise no tatame de calçado, e não ande descalço fora dele (chinelo é obrigatório).',
    'Chegue no horário. Se atrasar, aguarde a autorização do professor para entrar.',
    'Respeite o parceiro: treine com controle, principalmente com os mais leves e iniciantes.',
    'Bateu, soltou. Sempre. Respeite o tapinha imediatamente.',
    'Avise o professor sobre lesões ou qualquer problema de saúde.',
    'Ego fica fora do tatame: no treino todo mundo ganha aprendendo.',
  ];

  const GLOSSARIO = [
    ['Oss', 'Saudação usada no tatame: sinal de respeito, “entendido”, “vamos juntos”.'],
    ['Kimono (gi)', 'Uniforme de treino: casaco, calça e faixa.'],
    ['Tatame', 'O piso de treino, e também o espaço sagrado da academia.'],
    ['Rola / rolar', 'Treino livre, uma luta de treino com o parceiro.'],
    ['Bater', 'Dar tapinhas no parceiro, no chão ou falar “bati” para desistir de uma finalização.'],
    ['Finalização', 'Técnica que faz o oponente desistir (estrangulamento ou chave).'],
    ['Guarda', 'Posição por baixo usando as pernas para controlar o oponente.'],
    ['Passagem', 'Ultrapassar as pernas do oponente que está na guarda.'],
    ['Raspagem', 'Inverter a posição saindo de baixo para cima a partir da guarda.'],
    ['Pegada', 'Forma de segurar no kimono ou no corpo do oponente.'],
    ['Base', 'Equilíbrio e estabilidade do corpo.'],
    ['Grau', 'Fita na ponta da faixa que marca a evolução dentro da mesma cor.'],
    ['No-gi', 'Jiu-jitsu sem kimono, com roupas de lycra.'],
    ['Vantagem', 'Ponto de desempate concedido quando uma técnica quase é concluída.'],
  ];

  const BENEFICIOS = [
    ['Defesa pessoal', 'Técnicas reais para se proteger sem depender de força.'],
    ['Condicionamento', 'Força, resistência, flexibilidade e coordenação no mesmo treino.'],
    ['Disciplina e foco', 'Rotina, respeito às regras e concentração, inclusive para as crianças.'],
    ['Confiança', 'Superar desafios no tatame fortalece a autoestima fora dele.'],
    ['Controle emocional', 'Aprender a manter a calma sob pressão.'],
    ['Amizades', 'Uma equipe que treina junto e se apoia.'],
  ];

  // ---------- telas ----------
  const ABAS = [
    ['historia', 'História'], ['fundamentos', 'Fundamentos'], ['faixas', 'Faixas'],
    ['golpes', 'Golpes'], ['pontuacao', 'Pontuação'], ['etiqueta', 'Etiqueta e glossário'],
  ];

  const lista2 = (pares, cols = 'g2') => `<div class="grid ${cols}">${pares.map(([t, d]) => `<div class="card"><h3 style="margin-bottom:4px">${esc(t)}</h3><div class="muted small">${esc(d)}</div></div>`).join('')}</div>`;

  const telas = {
    historia: () => `
      <div class="card hero" style="margin-bottom:14px">
        <div class="grande" style="font-size:30px">A arte suave</div>
        <p style="margin:10px 0 0;max-width:640px">Do Japão dos samurais aos tatames do mundo inteiro, passando por Belém do Pará: conheça como o jiu-jitsu se tornou brasileiro.</p>
      </div>
      <div class="card"><div class="linha-tempo">${HISTORIA.map(h => `
        <div class="marco"><div class="quando">${esc(h.quando)}</div><h3>${esc(h.titulo)}</h3><p class="muted">${esc(h.texto)}</p></div>`).join('')}
      </div></div>
      <h2 class="secao-titulo">Por que treinar jiu-jitsu</h2>
      ${lista2(BENEFICIOS, 'g3')}`,

    fundamentos: () => `
      <h2 class="secao-titulo" style="margin-top:0">Princípios</h2>
      ${lista2(PRINCIPIOS)}
      <h2 class="secao-titulo">Posições principais</h2>
      ${lista2(POSICOES)}`,

    faixas: () => `
      <div class="card" style="margin-bottom:14px">
        <h2 style="margin-bottom:6px">Como funciona a graduação</h2>
        <p class="muted" style="margin:0">A faixa representa tempo de treino, técnica, comportamento e dedicação. Dentro de cada cor o aluno recebe até 4 <b>graus</b> (fitas brancas na ponta preta da faixa) antes de trocar de cor. A decisão é sempre do professor. Idades e tempos mínimos variam conforme a federação; os valores abaixo são uma referência geral.</p>
      </div>
      <h2 class="secao-titulo" style="margin-top:0">Adultos (a partir de 16 anos)</h2>
      <div class="card"><div class="lista">${FAIXAS_ADULTO.map(x => `
        <div class="item" style="align-items:flex-start">${faixa(x.f, x.g)}<div class="corpo"><div class="titulo" style="white-space:normal">${esc(x.nome)}</div><div class="sub" style="white-space:normal">${esc(x.txt)}</div></div></div>`).join('')}
      </div></div>
      <h2 class="secao-titulo">Infantil (4 a 15 anos)</h2>
      <div class="card"><div class="lista">${FAIXAS_KIDS.map(x => `
        <div class="item" style="align-items:flex-start;flex-wrap:wrap"><div style="display:flex;flex-direction:column;gap:6px">${x.variacoes.map(v => faixa(v, 0)).join('')}</div>
          <div class="corpo"><div class="titulo" style="white-space:normal">${esc(x.cor)}</div><div class="sub" style="white-space:normal">${x.variacoes.length > 1 ? `${x.variacoes.map(esc).join(' → ')}. ` : ''}${esc(x.txt)}</div></div></div>`).join('')}
      </div></div>
      <div class="card secao"><h3 style="margin-bottom:6px">E aos 16 anos?</h3><p class="muted small" style="margin:0">Ao completar 16 anos o jovem passa para o sistema adulto. Dependendo da faixa infantil e do nível técnico, pode ir para a branca, a azul ou até a roxa, a critério do professor.</p></div>`,

    golpes: () => {
      const cats = [...new Set(GOLPES.map(g => g.cat))];
      return `
        <div class="acoes" style="margin-bottom:14px;align-items:center">
          <div class="busca">${ic('busca')}<input type="search" id="busca-golpe" placeholder="Buscar golpe (ex.: triângulo)"></div>
        </div>
        <div class="tabs" id="cat-golpe"><button class="ativo" data-c="">Todos</button>${cats.map(c => `<button data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div id="lista-golpes"></div>
        <p class="muted small" style="margin-top:16px">⚠️ Treine as técnicas apenas sob orientação do professor e sempre com controle. Algumas finalizações só são permitidas a partir de determinadas faixas e idades.</p>`;
    },

    pontuacao: () => `
      <div class="card" style="margin-bottom:14px">
        <h2 style="margin-bottom:6px">Como se vence uma luta</h2>
        <p class="muted" style="margin:0">Vence quem <b>finalizar</b> o oponente (ele bate). Se o tempo acabar sem finalização, vence quem tiver mais <b>pontos</b>. Em caso de empate, contam as <b>vantagens</b> (técnicas quase concluídas) e depois as <b>punições</b>. Para pontuar, a posição precisa ser estabilizada por 3 segundos.</p>
      </div>
      <div class="card"><table class="tabela"><thead><tr><th>Posição</th><th class="dir">Pontos</th></tr></thead><tbody>
        ${PONTOS.map(([p, n, d]) => `<tr><td><div style="font-weight:600">${esc(p)}</div><div class="muted small">${esc(d)}</div></td><td class="dir"><span class="ponto-badge">${n}</span></td></tr>`).join('')}
      </tbody></table></div>
      <p class="muted small" style="margin-top:12px">Referência baseada nas regras mais usadas em competições de kimono. Cada federação (como a CBJJE) pode ter detalhes próprios.</p>`,

    etiqueta: () => `
      <h2 class="secao-titulo" style="margin-top:0">Regras do tatame</h2>
      <div class="card"><ol class="regras">${ETIQUETA.map(r => `<li>${esc(r)}</li>`).join('')}</ol></div>
      <h2 class="secao-titulo">Glossário</h2>
      ${lista2(GLOSSARIO, 'g3')}
      <div class="card secao" style="text-align:center"><div class="display" style="font-size:28px">Oss!</div><div class="muted small">Respeito, disciplina e evolução — dentro e fora do tatame.</div></div>`,
  };

  function desenharGolpes(cat, termo) {
    const t = termo.trim().toLowerCase();
    const l = GOLPES.filter(g => (!cat || g.cat === cat) && (!t || `${g.nome} ${g.aka} ${g.txt}`.toLowerCase().includes(t)));
    document.getElementById('lista-golpes').innerHTML = l.length ? `<div class="grid g2">${l.map(g => `
      <div class="card">
        <div class="card-titulo" style="margin-bottom:4px"><h3>${esc(g.nome)}</h3><span class="tag ${g.nivel === 'Iniciante' ? 'ok' : 'warn'}">${esc(g.nivel)}</span></div>
        <div class="muted small" style="margin-bottom:8px">${esc(g.aka)} · ${esc(g.cat)}</div>
        <div class="small">${esc(g.txt)}</div>
      </div>`).join('')}</div>` : '<div class="vazio">Nenhum golpe encontrado.</div>';
  }

  async function pagina(view) {
    const qs = new URLSearchParams(location.hash.split('?')[1] || '');
    const aba = ABAS.some(a => a[0] === qs.get('aba')) ? qs.get('aba') : 'historia';
    view.innerHTML = `
      <div class="topo" style="margin-top:6px"><div><h1>Jiu-Jitsu</h1><div class="muted small" style="margin-top:4px">História, fundamentos, faixas e técnicas da arte suave</div></div></div>
      <div class="tabs">${ABAS.map(([k, r]) => `<button class="${k === aba ? 'ativo' : ''}" onclick="location.hash='#/jiujitsu?aba=${k}'">${r}</button>`).join('')}</div>
      <div>${telas[aba]()}</div>`;
    if (aba === 'golpes') {
      let cat = '', termo = '';
      desenharGolpes(cat, termo);
      document.getElementById('busca-golpe').oninput = e => { termo = e.target.value; desenharGolpes(cat, termo); };
      document.getElementById('cat-golpe').onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        cat = b.dataset.c;
        document.querySelectorAll('#cat-golpe button').forEach(x => x.classList.toggle('ativo', x === b));
        desenharGolpes(cat, termo);
      };
    }
  }

  rota('aluno', '/jiujitsu', pagina);
  rota('admin', '/jiujitsu', pagina);
})();
