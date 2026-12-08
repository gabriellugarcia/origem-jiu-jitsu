# Como colocar o app ORIGEM no ar — de graça

O caminho gratuito usa três serviços, todos com plano grátis:

| Serviço | Para quê | Plano grátis |
|---|---|---|
| **GitHub** | Guarda o código do app | Repositório privado grátis |
| **Turso** | Guarda os **dados** (alunos, pagamentos…) | 5 GB e 10 milhões de gravações/mês: sobra para uma academia |
| **Render** | Roda o app e dá o endereço com HTTPS | 750 horas/mês, o suficiente para ficar ligado o mês inteiro |

> O Render grátis "dorme" depois de 15 minutos sem acesso, e o primeiro acesso depois disso demora ~1 minuto. O passo 5 mostra como evitar isso, também de graça.
> Os limites dos planos grátis podem mudar: confira em render.com/pricing e turso.tech/pricing.

Leva uns 20 minutos. Você vai precisar só de um e-mail.

---

## 1. Banco de dados no Turso

1. Acesse **https://turso.tech** → **Sign up** (dá para entrar com a conta do GitHub, que você vai criar no passo 2, ou com e-mail).
2. Clique em **Create Database**:
   - Nome: `origem`
   - Região: **AWS US East (Virginia)** (a mesma região do app no Render, para ficar rápido)
3. Abra o banco criado e copie a **URL**, que começa com `libsql://…turso.io`.
4. Clique em **Create Token** / **Generate Token** (permissão de leitura e escrita, sem validade) e copie o token.

Guarde a URL e o token: são a "chave" dos seus dados. **Não compartilhe o token.**

## 2. Código no GitHub

1. Crie a conta em **https://github.com** (se ainda não tiver).
2. Clique em **New repository**:
   - Nome: `origem-jiu-jitsu`
   - Marque **Private**
   - Não marque nenhuma outra opção → **Create repository**
3. No PowerShell, envie o código (troque `SEU-USUARIO` pelo seu usuário do GitHub):
   ```powershell
   cd "$HOME\OneDrive\Área de Trabalho\Origem Jiu Jitsu"
   ```
   ```powershell
   git init -b main
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "App ORIGEM Jiu-Jitsu"
   ```
   ```powershell
   git remote add origin https://github.com/SEU-USUARIO/origem-jiu-jitsu.git
   ```
   ```powershell
   git push -u origin main
   ```
   Na primeira vez, o Git abre uma janela para você entrar na sua conta do GitHub.

O arquivo `.gitignore` já impede que o banco local, a pasta `Imagens` e outros arquivos desnecessários subam.

## 3. App no Render

1. Acesse **https://render.com** → **Get Started** → entre com a conta do **GitHub**.
2. Clique em **New +** → **Blueprint**.
3. Escolha o repositório `origem-jiu-jitsu` (se não aparecer, clique em "Configure GitHub" e libere o acesso a ele).
4. O Render lê o arquivo `render.yaml` e pede três valores:
   - `TURSO_DATABASE_URL`: a URL `libsql://…` do passo 1
   - `TURSO_AUTH_TOKEN`: o token do passo 1
   - `ADMIN_SENHA_INICIAL`: uma senha forte para o primeiro acesso do `admin`
5. Clique em **Apply** e espere a primeira montagem (uns 3 minutos).
6. O endereço do app aparece no topo, algo como **`https://origem-jiu-jitsu.onrender.com`**.

## 4. Primeiro acesso

Abra o endereço, entre com usuário `admin` e a senha do passo 3. O app pede uma senha nova. Depois:

- Em **Configurações**, preencha a **chave PIX**.
- Confira professores e turmas (já vêm com os dados dos cartazes) e cadastre os alunos.

## 5. Manter o app acordado (opcional, grátis)

1. Crie conta em **https://cron-job.org**.
2. **Create cronjob**:
   - URL: `https://SEU-APP.onrender.com/api/saude`
   - Frequência: **a cada 10 minutos**
3. Salve. Assim o app não dorme e abre rápido para os alunos.

## Atualizar o app depois

Quando houver mudanças no código, rode na pasta do projeto:
```powershell
git add .
```
```powershell
git commit -m "Atualização"
```
```powershell
git push
```
O Render publica a nova versão sozinho em poucos minutos. **Os dados ficam no Turso e não são afetados.**

## Backup

Mesmo com o Turso, faça backup toda semana: **Configurações → "Baixar backup agora"**. Vem um arquivo `.sql` com todos os dados. Guarde no Google Drive.

Para restaurar (em caso de emergência), o arquivo pode ser importado num banco novo do Turso pelo painel ou pela ferramenta `turso db shell origem < origem-backup.sql`.

## Instalar no celular

Abra o endereço no navegador do celular:
- **Android:** menu ⋮ → "Adicionar à tela inicial"
- **iPhone:** Safari → Compartilhar → "Adicionar à Tela de Início"

O app fica com o ícone da ORIGEM. Ao cadastrar um aluno, o botão de WhatsApp já envia o endereço certo junto com o usuário e a senha.

## Domínio próprio (opcional)

Para ter algo como `app.origemjiujitsu.com.br`, registre o domínio no registro.br (~R$ 40/ano) e adicione em **Render → Settings → Custom Domains**. O plano grátis aceita domínio próprio.

---

## Alternativas pagas (sem "dormir")

- **Railway** (~US$ 5/mês): veja o arquivo `railway.json`. Crie um volume em `/data`. Se definir as variáveis do Turso, o app usa o Turso; se não definir, usa o arquivo no volume.
- **VPS com Docker:**
  ```
  docker build -t origem .
  docker run -d --restart=always -p 3000:3000 -v origem-dados:/data -e ADMIN_SENHA_INICIAL=SUA-SENHA origem
  ```

## Variáveis de ambiente

| Variável | Padrão | Para quê |
|---|---|---|
| `TURSO_DATABASE_URL` | (vazio) | URL do banco Turso. Sem ela, o app usa o arquivo local |
| `TURSO_AUTH_TOKEN` | (vazio) | Token de acesso ao Turso |
| `ADMIN_SENHA_INICIAL` | `origem123` | Senha do `admin` quando o banco é criado |
| `PORT` | 3000 | Porta (o Render define sozinho) |
| `DATA_DIR` | `./data` | Pasta do banco local (quando não usa Turso) |
| `TRUST_PROXY` | (vazio) | `1` atrás do proxy da hospedagem (HTTPS, IP real) |
| `TZ` | do sistema | Use `America/Sao_Paulo` no servidor |
