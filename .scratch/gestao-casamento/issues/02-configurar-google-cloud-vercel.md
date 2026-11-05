# 02: Configurar Google Cloud e Vercel (humano)

**What to build:** O app publicado na Vercel faz login com Google e lê e grava na **cópia de testes** da planilha. Todos estes passos são feitos por uma pessoa (Pedro), não pelo agente. Ver a spec: [../spec.md](../spec.md), seção "Further Notes".

**Blocked by:** 01 (Esqueleto: login, PWA e acesso à planilha)

**Status:** ready-for-human

- [ ] Fazer uma **cópia** da planilha "Casamento Sophia&Pedro" para desenvolvimento e testes
- [ ] Criar um projeto no Google Cloud e ativar a Google Sheets API
- [ ] Criar a conta de serviço e gerar a chave JSON
- [ ] Compartilhar a cópia de testes (e, depois, a planilha real) com o e-mail da conta de serviço, como **editora**
- [ ] Criar o cliente OAuth (tela de consentimento + credenciais "Aplicativo da Web") para o login Google, com os URIs de redirecionamento de localhost e da Vercel
- [ ] Criar o repositório **privado** no GitHub e enviar o código
- [ ] Criar o projeto na Vercel ligado ao repositório e configurar as variáveis de ambiente (ID da planilha de cópia, credenciais da conta de serviço, cliente OAuth, segredo do Auth.js, e-mails autorizados)
- [ ] Conferir: o endereço `*.vercel.app` abre, o login com os dois e-mails funciona, outro e-mail é recusado, e o app consegue criar uma aba na cópia
