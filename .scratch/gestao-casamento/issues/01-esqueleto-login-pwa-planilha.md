# 01: Esqueleto: login, PWA e acesso à planilha

**What to build:** O Pedro ou a Sophia abrem o app, entram com a conta Google e veem o menu com as cinco seções (Convidados, Famílias, Financeiro Casamento, Financeiro Casados, Cortejo), ainda vazias. Qualquer outro e-mail vê "acesso negado". O app pode ser instalado como PWA e avisa quando está sem internet. Por trás, existe a peça única de acesso à planilha (versão real com conta de serviço e versão em memória para testes), que é o único lugar que conversa com o Google. Ver a spec: [../spec.md](../spec.md), seções "Arquitetura" e "Módulos".

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Projeto Next.js + TypeScript criado, com Vitest configurado e um teste passando
- [x] Repositório git inicializado (o repositório remoto e a Vercel ficam no ticket 02)
- [x] Peça de acesso à planilha com a interface: listar registros de uma aba (linha 1 = cabeçalho), adicionar (gera `id` único), atualizar pelo `id`, excluir pelo `id`, ler intervalo bruto de uma aba
- [x] A peça cria uma aba nova com o cabeçalho certo quando ela ainda não existe
- [x] Implementação em memória e implementação real (Google Sheets API, conta de serviço), escolhidas por configuração. O ID da planilha e as credenciais vêm de variáveis de ambiente
- [x] Antes de atualizar ou excluir, a implementação real relê a aba para achar a linha do `id`
- [x] Testes da peça em memória cobrindo listar, adicionar, atualizar, excluir e criar aba ausente
- [x] Login Google (Auth.js) com lista fixa de e-mails autorizados vinda de variável de ambiente, verificada no login e em toda rota do servidor. Outro e-mail vê uma página de "acesso negado"
- [x] Layout responsivo ("mobile first") com menu das cinco seções, cada uma com uma página vazia
- [x] Manifesto PWA e ícones, instalável no celular. Sem conexão, aparece um aviso de que é preciso estar online
- [x] Interface em português do Brasil, com utilitários de formatação `R$ 1.234,56` e `DD/MM/AAAA`
- [x] Um arquivo de exemplo de variáveis de ambiente documenta todas as variáveis necessárias
