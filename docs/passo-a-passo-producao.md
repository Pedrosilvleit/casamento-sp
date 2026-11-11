# Passo a passo: colocar o painel em produção

Leva uns 20 minutos. Ao final, o app fica no ar num endereço `….vercel.app`, ligado à **planilha real**. A branch `main` é a produção (planilha real) e a `desenv` é o desenvolvimento (cópia de testes).

Deixe um bloco de notas aberto para anotar 3 coisas: **ID REAL**, **ID CÓPIA** e **ENDEREÇO**.

## Parte 1: planilha real (2 min)

1. Abra a planilha **real** "Casamento Sophia&Pedro". Não é a cópia de testes.
2. Clique em **Compartilhar** e cole este e-mail:
   `planilha-casamento@casamento-sp.iam.gserviceaccount.com`
   Escolha **Editor**, desmarque "Notificar pessoas" e clique em **Compartilhar**.
3. Na barra de endereço, copie o trecho entre `/d/` e `/edit` e anote como **ID REAL**.
   Exemplo: `docs.google.com/spreadsheets/d/`**`1AbC…xyz`**`/edit`
4. No VS Code, abra o arquivo `.env.local`. O valor da linha `PLANILHA_ID=` é o **ID CÓPIA**: anote.

## Parte 2: criar o projeto na Vercel (5 min)

5. Entre em [vercel.com](https://vercel.com) com **Continue with GitHub**. O plano Hobby é gratuito.
6. Clique em **Add New… → Project**. Em "Import Git Repository", ache **casamento-sp** e clique em **Import**.
   - Se ele não aparecer, clique em "Adjust GitHub App Permissions" e libere o repositório.
7. Na tela "Configure Project", deixe o nome `casamento-sp`. O Framework deve aparecer como **Next.js**. **Não clique em Deploy ainda.**
8. Abra a seção **Environment Variables**:
   - No VS Code, no `.env.local`, aperte **Ctrl+A** e **Ctrl+C**.
   - Na Vercel, clique no primeiro campo **Key** e aperte **Ctrl+V**. Ela cria todas as variáveis de uma vez.
   - Apague (lixeira) as variáveis **`LOGIN_DEV`** e **`PLANILHA_ID`**.
   - Devem sobrar **7**: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `EMAILS_AUTORIZADOS`, `PLANILHA_MODO` (com o valor `google`), `GOOGLE_CONTA_SERVICO_EMAIL` e `GOOGLE_CONTA_SERVICO_CHAVE`.
9. Clique em **Deploy** e espere uns 2 minutos. Depois clique em **Continue to Dashboard**.
   O endereço aparece em **Domains** (ex.: `casamento-sp.vercel.app`). Anote como **ENDEREÇO**.
   > O site ainda vai dar erro se você abrir agora. É normal: falta a planilha (Parte 3).

## Parte 3: qual planilha cada ambiente usa (3 min)

10. No projeto, vá em **Settings → Environment Variables** e cadastre:
    - Key `PLANILHA_ID`, Value **ID REAL**, Environments: marque **só Production**. Clique em **Save**.
11. Cadastre de novo:
    - Key `PLANILHA_ID`, Value **ID CÓPIA**, Environments: marque **só Preview**. Clique em **Save**.
12. Vá na aba **Deployments**, clique em **⋯** no primeiro da lista, depois **Redeploy → Redeploy**, e espere terminar.

## Parte 4: liberar o login do Google (3 min)

13. Abra [console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials) e confira se o projeto selecionado no topo é o **casamento-sp**.
14. Em **IDs do cliente OAuth 2.0**, clique no cliente do app (tipo "Aplicativo da Web").
15. Em **Origens JavaScript autorizadas**, clique em **Adicionar URI** e cole `https://ENDEREÇO`.
16. Em **URIs de redirecionamento autorizados**, clique em **Adicionar URI** e cole `https://ENDEREÇO/api/auth/callback/google`.
17. Clique em **Salvar** no fim da página. O Google pode levar até 5 minutos para aceitar.
18. No menu, abra **Google Auth Platform → Público-alvo** (ou "Tela de consentimento OAuth"). Se o app estiver **"Em teste"**, confira em **Usuários de teste** que estão os dois e-mails:
    `pedrosilv.leit@gmail.com` e `somedeiros14@gmail.com`. Se faltar algum, clique em **Add users**.

## Parte 5: primeiro acesso e migração (5 min)

19. Abra `https://ENDEREÇO` e clique em **Entrar com Google**. A lista vem vazia: é normal.
20. Clique em **⚙ Administração** e depois em **Migrar dados da planilha antiga**. Confirme e espere o relatório "Migração concluída".
    > A migração só copia os dados para abas novas. **Não apaga nem altera as abas antigas**, e só roda uma vez.
21. Confira os números. Na leitura de 05/11 eram estes, mas podem ter mudado:
    - Convidados: 200 adultos (com 4 RESERVADO) e 15 crianças
    - Buffet: pago R$ 24.891,44 e faltam R$ 27.108,56
    - Storymaker: R$ 600,00, quitado
    - Cortejo: 7 blocos
22. Abra a planilha real: as abas antigas estão iguais, e apareceram abas novas (Convidados, Famílias, Contratos…).

## Parte 6: no celular e com a Sophia

23. No celular, abra `https://ENDEREÇO` e entre com o Google. Depois instale:
    - **iPhone (Safari):** Compartilhar → **Adicionar à Tela de Início**
    - **Android (Chrome):** menu **⋮ → Instalar app**
24. Mande o endereço para a Sophia. Ela entra com `somedeiros14@gmail.com`.

## Se der erro

| O que aparece | O que fazer |
|---|---|
| `redirect_uri_mismatch` no login | Confira os passos 15 e 16 (com `https://` e sem barra no fim) e espere 5 minutos. |
| "Acesso negado" | O e-mail precisa estar em `EMAILS_AUTORIZADOS` (Vercel) e nos usuários de teste (passo 18). |
| "Variável de ambiente PLANILHA_ID não configurada" | Refaça os passos 10 e 12 (o Redeploy é obrigatório). |
| Erro 403 / permissão na planilha | Refaça o passo 2 (compartilhar como **Editor**). |
| Qualquer outro | Tire um print e mande para o Claude. |

## Depois que estiver no ar

As melhorias são feitas na `desenv` e testadas no `npm run dev` ou no endereço de Preview da Vercel. Quando estiverem prontas, peça para publicar: a `desenv` vai para a `main` e a Vercel atualiza a produção sozinha.
