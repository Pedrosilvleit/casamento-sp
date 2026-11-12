# 21: Agenda do casal e controle da medicação

**What to build:** Pedido do Pedro em 12/11/2026. Um calendário dos dois, ligado ao calendário do celular, para ver o que já está marcado e não marcar duas coisas no mesmo dia. Quando um marca um evento, o outro recebe notificação ("Sophia marcou um evento: …, dia e hora"). Avisos antes do evento, com opções prontas e "Personalizado" (quantos avisos e quanto antes). Marcador de quem marcou cada coisa. Lugar para controlar a medicação da Sophia, que ela toma a cada 2 semanas.

**Status:** ready-for-human (código pronto na `desenv`; falta configurar o Google Agenda e o cron-job.org, ver abaixo)

## Decisões (perguntadas ao Pedro)

- **Celular:** uma agenda Google compartilhada "Casal S&P". É o que liga o app ao celular nos dois sentidos: o que é marcado no app aparece no celular, e o que é marcado no celular **nessa agenda** aparece no app. Serve para o Calendário do iPhone (conta Google adicionada em Ajustes → Calendário → Contas).
- **Despertador:** cron-job.org (grátis) chama `/api/lembretes` a cada 5 minutos. O cron da Vercel gratuita só roda 1 vez por dia.
- **Medicação:** lembrete no dia da dose, botão "Tomei" com histórico, as doses aparecem na agenda e um aviso por dia de atraso até alguém registrar.

## Regras

- **Onde fica:** menu próprio **Agenda** (`/agenda`; era uma aba de Lançamentos Casal, o endereço antigo redireciona). Calendário do mês com pontos coloridos, a lista do dia tocado, "Próximos 60 dias" e o cartão da medicação.
- **Quem marcou:** Pedro em sálvia (P), Sophia em rosé (S), medicação em dourado. O app grava o e-mail de quem marcou no evento (`extendedProperties.private.casal_autor`). Num evento marcado no celular, o autor é a conta Google que criou o evento. Editar não muda quem marcou.
- **Data ocupada:** no formulário, ao escolher o dia, aparece "Nessa data já tem: …" na hora. Ao salvar, se houver conflito, abre a janela "Data já ocupada… Marcar mesmo assim?". Só alerta, não bloqueia. A medicação não conta como conflito.
- **Avisos:** Sem aviso, 1 hora antes, 1 dia antes, **1 dia e 1 hora antes (padrão)**, 1 semana e 1 dia antes, ou **Personalizado** (até 6 avisos, cada um com quantidade + minutos/horas/dias/semanas). Os dois recebem. Em evento de dia inteiro, a conta parte das 9h ("1 dia antes" = véspera às 9h). Evento marcado no celular, sem escolha, usa o padrão. Fica gravado no evento (`casal_avisos`, em minutos).
- **Notificação de evento novo:** marcado pelo app, o aviso sai na hora (como as outras atividades, vai para o sino). Marcado no celular, o despertador percebe em até 5 minutos e avisa a outra pessoa. Na primeira passada do despertador, os eventos que já existiam não viram "novos".
- **Lembrete sem repetição:** cada aviso enviado fica na aba **Lembretes enviados** (chave por evento, data/hora e antecedência). Se o evento mudar de dia, os avisos voltam a valer. Aviso vencido há mais de 6 h (o despertador ficou parado) não é mais enviado. Se vários vencerem juntos, vai só o mais perto do evento.
- **Medicação:** abas **Medicação** (uma linha: nome, intervalo em dias, horário do lembrete, data de referência, id do evento) e **Doses** (data, quem registrou, quando). Próxima dose = última dose + intervalo (sem dose registrada: a data de referência). Na agenda do Google vira **um evento que se repete** a cada N dias a partir da próxima dose, e "Tomei" move o início. Lembrete no dia, no horário escolhido, para os dois. Enquanto ninguém registrar, um aviso por dia de atraso. Não aceita dose no futuro. Registrar a dose avisa a outra pessoa.
- **Sem Google configurado** (`GOOGLE_AGENDA_ID` vazio ou `PLANILHA_MODO=memoria`): a agenda fica em memória, só para desenvolver, e a tela avisa.

## Configuração (o Pedro faz uma vez, na cópia e depois na produção)

1. **Ativar a API:** no Google Cloud, no projeto da conta de serviço da planilha, ativar a **Google Calendar API**.
2. **Criar a agenda:** em calendar.google.com (conta do Pedro), Outras agendas → **+** → Criar nova agenda → "Casal S&P".
3. **Compartilhar** (Configurações da agenda "Casal S&P" → Compartilhar com pessoas específicas):
   - a Sophia (`somedeiros14@gmail.com`): **Fazer alterações nos eventos**;
   - o e-mail da conta de serviço (`GOOGLE_CONTA_SERVICO_EMAIL`): **Fazer alterações nos eventos**.
4. **ID da agenda:** Configurações da agenda → Integrar agenda → **ID da agenda** (`…@group.calendar.google.com`). Vai em `GOOGLE_AGENDA_ID` (`.env.local` e Vercel).
5. **Senha do despertador:** gerar com `openssl rand -hex 24` e pôr em `CRON_SEGREDO` (Vercel; Preview e Production podem ter senhas diferentes).
6. **cron-job.org:** criar conta e um cron job com a URL `https://<endereço>/api/lembretes?chave=<CRON_SEGREDO>`, a cada 5 minutos. O Preview da Vercel exige login (Deployment Protection), então lá o cron-job.org precisaria do cabeçalho `x-vercel-protection-bypass` (Settings → Deployment Protection → Protection Bypass for Automation). Na produção não precisa.
7. **Celulares:** no iPhone, Ajustes → Apps → Calendário → Contas → Adicionar Conta → Google (se ainda não tiver). Agenda **compartilhada** só aparece no iPhone depois de marcada em `https://calendar.google.com/calendar/syncselect` (logado na conta Google do iPhone). Depois, no app Calendário → Calendários, deixar "Casal S&P" marcado. No Android, a agenda aparece sozinha no Google Agenda.

**Feito em 12/11/2026:** API ativada e `GOOGLE_AGENDA_ID` no `.env.local` (Pedro); `CRON_SEGREDO` gerado no `.env.local`; as duas variáveis na Vercel só no **Preview (desenv)**. A produção recebe as duas na publicação. O teste de acesso deu 404: faltava compartilhar a agenda com a conta de serviço.

**Cuidado com aviso dobrado:** os avisos do app vão para os dois. O Calendário do celular pode ter alertas próprios (Ajustes → Calendário → Alertas Padrão, ou as notificações da agenda no Google). Para não receber em dobro, deixe os alertas da agenda "Casal S&P" desligados no celular.

## Onde aparece

- [x] **Agenda**: calendário do mês, lista do dia, "Marcar neste dia", editar, desmarcar (num evento que se repete, só aquela vez), próximos 60 dias, legenda.
- [x] Formulário: nome, dia, horário/término, dia inteiro, mais de um dia, local, observação, avisos (opções + personalizado), alerta de data ocupada.
- [x] Cartão **Medicação** (`#medicacao`): situação (em N dias / amanhã / hoje / atrasada), "Tomei" com data, histórico com quem registrou, "Ajustar medicação".
- [x] Notificações: evento marcado/alterado/desmarcado (para o outro), evento novo no celular (para o outro), avisos antes do evento (para os dois), medicação no dia e atrasada (para os dois), dose registrada (para o outro).

## Código

- `src/lib/agenda/`: `AcessoAgenda` (interface), `AgendaGoogle` (Calendar API, mesma conta de serviço, escopo `calendar.events`), `AgendaEmMemoria`, `obterAgenda()` / `agendaConectada()`.
- `src/modulos/agenda.ts`: avisos (presets, descrição), datas, conflitos, validação, medicação (`proximaDose`, `estadoMedicacao`, `registrarDose`, `salvarMedicacao`), `processarLembretes` (o despertador). Testes em `agenda.test.ts`.
- `src/app/api/lembretes/route.ts`: o despertador (exige `CRON_SEGREDO`).
- `src/app/(painel)/agenda/`: página, `TelaAgenda.tsx`, `acoes.ts`.
- `notificarTodos` em `src/modulos/atividades.ts`.

## Desenv e produção separadas (12/11/2026)

Usar a mesma agenda nos dois ambientes misturava tudo, porque cada um tem a sua planilha. Os eventos de teste apareciam no celular de verdade, a medicação ficava em dobro (a série é criada a partir da planilha) e os avisos se repetiam (a lista de avisos enviados fica na planilha).

- **"Casal S&P (testes)"**: desenv (Preview na Vercel) e `.env.local`. Compartilhada só com a conta de serviço.
- **"Casal S&P"**: só a produção (`GOOGLE_AGENDA_ID` em Production na Vercel). Compartilhada com a Sophia e com a conta de serviço. O ID está comentado no `.env.local`.
- A série da medicação que a desenv tinha criado na agenda real foi apagada de lá e recriada na de testes. Na real ficaram só "Nosso aniversário" e "Aniversário Sophia" (14/11).
- Falta na publicação: `CRON_SEGREDO` em Production e o cron-job.org apontando para a produção. A medicação precisa ser configurada de novo na produção, porque a planilha real ainda não tem.

