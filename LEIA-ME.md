# App ORIGEM Escola de Jiu-Jitsu

Web app instalável no celular (PWA) com duas áreas:

- **Administração**: painel financeiro automático, alunos (com responsável para menores de 18), turmas e horários, professores e especialidades, chamada/presença, mensalidades (receber, isentar, desfazer, exportar planilha), justificativas de falta, avisos e configurações (chave PIX, WhatsApp, outros administradores).
- **Aluno**: login próprio, mensalidades e histórico de pagamentos (com chave PIX e botão de enviar comprovante), histórico de aulas e frequência, check-in no dia da aula, justificar falta, horários, graduação (faixa e graus) e avisos.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo. Na primeira vez, instale as dependências com `npm install`.

```powershell
npm start
```

Abra http://localhost:3000.

**Primeiro acesso:** usuário `admin`, senha `origem123`. O app pede para trocar a senha na hora.

## Como funciona

- Quando você cadastra um aluno, o app gera o **usuário e a senha** dele e mostra um botão para enviar pelo WhatsApp. No primeiro login o aluno cria a própria senha.
- As **mensalidades são geradas sozinhas** todo mês para cada aluno ativo, a partir da data de início, com o valor e o dia de vencimento do cadastro. Uma mensalidade vencida e não paga deixa o aluno como **inadimplente** no painel.
- Desmarcar "Aluno ativo" pausa as mensalidades e o acesso do aluno, sem apagar o histórico.
- No computador, os dados ficam em `data/origem.db`. Publicado, ficam no banco gratuito Turso. Faça backup em Configurações → "Baixar backup agora".

## Colocar no ar (para os alunos acessarem de casa)

Rodando no seu computador, só quem está na mesma rede Wi-Fi acessa. Para os alunos usarem de qualquer lugar, siga o passo a passo em **[PUBLICAR.md](PUBLICAR.md)**. Dá para publicar **de graça** (Render + Turso), e o projeto também traz `Dockerfile` e `railway.json` para opções pagas.

## Identidade visual

As cores ficam no topo de `public/styles.css` (`--brand`, `--accent`…). O logo é `public/logo.png` (recortado de `Imagens/`). Os títulos usam a fonte Oswald (Google Fonts).
