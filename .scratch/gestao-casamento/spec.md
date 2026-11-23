# Spec: Painel de gestão do casamento Sophia & Pedro (fase 1)

Status: ready-for-agent

## Problem Statement

A Sophia e o Pedro organizam o casamento (25/07/2027) numa planilha do Google Planilhas chamada "Casamento Sophia&Pedro". Ela foi montada para ser lida por pessoas e não para o dia a dia:

- A lista de convidados tem só nomes soltos em colunas (A para adultos; E e F para crianças), sem confirmação de presença, sem família e com totais digitados à mão.
- O financeiro é um layout de blocos com células mescladas. Os saldos são calculados à mão e já contêm um erro: o pagamento de R$1.000 de agosto/2026 do buffet não foi descontado do saldo devedor.
- O cortejo está em pares soltos, sem uma ordem que dê para editar com facilidade.
- No celular é ruim de usar, e os dois precisam consultar e atualizar tudo de qualquer lugar.

Eles querem um app para usar no dia a dia, no celular e no computador, em que tudo continue gravado na planilha, que passará a ser aberta raramente.

## Solution

Um painel web instalável (PWA), restrito ao Pedro e à Sophia, com login Google. O painel usa a própria planilha como banco de dados: cada ação no app grava em abas novas e organizadas da planilha. As abas antigas ficam intactas, como arquivo.

O painel tem:

- **Tela inicial** com um resumo configurável por pessoa: convidados, buffet e Financeiro Casados.
- **Convidados** e **Famílias**: cadastro, busca, filtros, presença com um toque e totais em relação aos 200 pagantes contratados.
- **Financeiro Casamento**: contratos (buffet, Storymaker) e os pagamentos de cada um. O sistema calcula o pago, o saldo e o valor mensal necessário até o prazo.
- **Financeiro Casados**: entradas e saídas do casal, com resumo mensal. Começa vazio.
- **Cortejo**: blocos com pares em ordem, editáveis e reordenáveis com setas.

Uma migração única copia os dados atuais das abas antigas para as abas novas.

## User Stories

### Acesso

1. Como Pedro ou Sophia, quero entrar com minha conta Google para não precisar de outra senha.
2. Como dono do sistema, quero que só os e-mails pedrosilv.leit@gmail.com e somedeiros14@gmail.com consigam entrar, para que ninguém mais veja nossos dados.
3. Como alguém que entrou com um e-mail não autorizado, quero ver uma mensagem clara de acesso negado, para entender por que não consigo entrar.
4. Como Pedro ou Sophia, quero ter exatamente as mesmas permissões que meu par, para que qualquer um de nós possa fazer tudo.
5. Como usuário de celular, quero instalar o app na tela inicial e abri-lo em tela cheia, para usá-lo como um aplicativo.
6. Como usuário, quero que o app funcione bem tanto no celular quanto no computador, para usar onde estiver.
7. Como usuário sem internet, quero ver um aviso de que é preciso estar online, para não achar que algo foi salvo quando não foi.

### Tela inicial

8. Como usuário, quero ver ao abrir o app quantos convidados estão confirmados, pendentes e não vão, para acompanhar as respostas.
9. Como usuário, quero ver na tela inicial quantas vagas restam dos 200 pagantes contratados, para saber se ainda posso convidar alguém.
10. Como usuário, quero ver na tela inicial o valor pago, o saldo restante e o valor mensal necessário do buffet, para planejar os próximos pagamentos.
11. Como usuário, quero ver na tela inicial o saldo do mês atual do Financeiro Casados, para acompanhar nossas contas.
12. Como usuário, quero escolher quais blocos aparecem na minha tela inicial, para ver só o que me interessa.
13. Como Pedro, quero que minhas escolhas da tela inicial não mudem as da Sophia (e vice-versa), para que cada um tenha o seu painel.
14. Como usuário, quero que minhas escolhas da tela inicial valham no celular e no computador, para não configurar duas vezes.
15. Como usuário novo, quero que todos os blocos apareçam no início, para ver tudo antes de escolher.
16. Como usuário, quero um menu com Convidados, Famílias, Financeiro Casamento, Financeiro Casados e Cortejo, para navegar rapidamente.

### Convidados

17. Como usuário, quero ver a lista de todos os convidados, para ter uma visão geral.
18. Como usuário, quero buscar um convidado pelo nome, sem me preocupar com acentos ou maiúsculas, para encontrá-lo rápido.
19. Como usuário, quero filtrar convidados por presença (pendente, confirmado, não vai), para saber quem ainda falta responder.
20. Como usuário, quero filtrar convidados por tipo (adulto, criança), para conferir as crianças.
21. Como usuário, quero filtrar convidados por família, para ver um grupo de uma vez.
22. Como usuário, quero mudar a presença de um convidado com um toque (pendente → confirmado → não vai → pendente), para registrar respostas recebidas por WhatsApp ou telefone.
23. Como usuário, quero que a data da resposta seja registrada automaticamente quando a presença muda para confirmado ou não vai, para saber quando a pessoa respondeu.
24. Como usuário, quero adicionar um convidado informando nome, tipo, se é criança até 10 anos, família e observação, para incluir quem faltou.
25. Como usuário, quero editar qualquer dado de um convidado, inclusive o nome, para corrigir erros e completar nomes.
26. Como usuário, quero excluir um convidado com uma confirmação antes, para não apagar alguém por engano.
27. Como usuário, quero marcar uma criança como "até 10 anos (não paga)" e poder desmarcar, para que a contagem de pagantes fique correta.
28. Como usuário, quero ver os totais de adultos, crianças, pagantes, não pagantes e vagas restantes, para controlar a capacidade contratada.
29. Como usuário, quero ver um alerta quando os pagantes passarem de 200, para não estourar o contrato do buffet.
30. Como usuário, quero adicionar observações a um convidado (ex.: restrição alimentar), para lembrar de detalhes.

### Famílias

31. Como usuário, quero cadastrar famílias com nome, lado (Sophia, Pedro ou os dois) e observação, para agrupar convidados.
32. Como usuário, quero editar e excluir famílias, para manter os grupos organizados.
33. Como usuário, quero ligar um convidado a uma família pela ficha dele, para agrupar quem vem junto.
34. Como usuário, quero que a família seja opcional, para não ser obrigado a preencher na hora.
35. Como usuário, quero ver os membros de uma família e quantos deles confirmaram, para acompanhar cada grupo.
36. Como usuário, ao excluir uma família, quero que os convidados ligados a ela fiquem sem família e não sejam apagados, para não perder ninguém.

### Financeiro Casamento

37. Como usuário, quero ver a lista de contratos (Buffet, Storymaker) com valor total, prazo e situação, para acompanhar os compromissos.
38. Como usuário, quero ver por contrato o total pago, o saldo devedor, os meses restantes até o prazo e o valor mensal necessário, para saber quanto pagar por mês.
39. Como usuário, quero que o saldo seja sempre calculado a partir dos pagamentos, para não haver erros de conta como o da planilha antiga.
40. Como usuário, quero registrar um pagamento com data, contrato, tipo (entrada ou parcela), valor e observação, para manter o histórico.
41. Como usuário, quero editar e excluir pagamentos (com confirmação), para corrigir lançamentos errados.
42. Como usuário, quero ver o histórico de pagamentos de cada contrato em ordem de data, para conferir o que já foi pago.
43. Como usuário, quero ver o histórico do Storymaker (maio R$60 + junho a novembro 6× R$90 = R$600) como quitado, para ter o registro.
44. Como usuário, quero cadastrar um contrato novo com nome, valor total e prazo, para incluir futuros fornecedores.
45. Como usuário, quero editar um contrato e mudar a situação dele (em aberto / quitado), para refletir a realidade.
46. Como usuário, quero ver o total pago e o total restante somando todos os contratos, para ter a visão geral do custo do casamento.

### Financeiro Casados

47. Como usuário, quero registrar entradas e saídas do casal com data, descrição, categoria e valor, para controlar o dinheiro depois de casados.
48. Como usuário, quero digitar a categoria livremente (ex.: mercado, aluguel), para não ficar preso a uma lista fixa.
49. Como usuário, quero ver um resumo por mês com entradas, saídas e saldo do mês, para acompanhar cada mês.
50. Como usuário, quero ver o saldo acumulado de todos os meses, para saber quanto temos no total.
51. Como usuário, quero editar e excluir lançamentos (com confirmação), para corrigir erros.
52. Como usuário, quero que o Financeiro Casados comece vazio, porque ainda não temos lançamentos.

### Cortejo

53. Como usuário, quero ver o cortejo organizado por blocos (Pais, Avós, Padrinhos, Demoiselle, Daminha…) na ordem de entrada, para visualizar a cerimônia.
54. Como usuário, quero adicionar, editar e excluir pares com bloco, pessoa 1, pessoa 2 e observação, para montar o cortejo.
55. Como usuário, quero mover um par para cima ou para baixo com setas, para ajustar a ordem de entrada.
56. Como usuário, quero escrever os nomes do cortejo livremente, sem precisar que a pessoa esteja na lista de convidados, para incluir apelidos como "Dinda" e "Dedé".
57. Como usuário, quero registrar observações num par (ex.: "(dourado)", "→ Rosa", "pétalas"), para lembrar dos detalhes.
58. Como usuário, quero que pares com uma só pessoa (ex.: Gigi, com pétalas) sejam permitidos, para representar a daminha.

### Planilha e migração

59. Como usuário, quero que tudo o que eu fizer no app seja gravado na planilha "Casamento Sophia&Pedro", para que ela continue sendo a fonte dos dados.
60. Como usuário, quero que as abas antigas fiquem intactas, para manter o histórico original.
61. Como usuário, quero que os dados atuais sejam migrados uma única vez para as abas novas, para não digitar tudo de novo.
62. Como usuário, quero que a migração tire espaços sobrando e ignore linhas vazias, para que a lista fique limpa.
63. Como usuário, quero que a migração me avise sobre nomes repetidos sem juntá-los, para eu decidir o que fazer.
64. Como usuário, quero que a migração do buffet use a aba "Cópia de FINANCEIRO" (a correta), para que os valores fiquem certos.
65. Como usuário, quero que a migração não rode de novo por cima de dados já migrados, para não duplicar nada.
66. Como usuário que abre a planilha de vez em quando, quero poder editar valores diretamente nas abas novas e ver isso refletido no app, para não depender só do app.

## Implementation Decisions

### Arquitetura

- **Next.js + TypeScript**, hospedado na Vercel com o endereço gratuito `*.vercel.app`. O código fica num repositório privado no GitHub, e a Vercel publica a cada push.
- **PWA**: tem manifesto e ícones e pode ser instalado. Funciona **só online**: não há fila offline nem sincronização. Sem conexão, aparece um aviso.
- **Autenticação**: Auth.js com o provedor Google. Uma lista fixa de e-mails autorizados (pedrosilv.leit@gmail.com e somedeiros14@gmail.com), configurada por variável de ambiente, é verificada no login e em toda rota do servidor. Não existem papéis: os dois têm as mesmas permissões.
- **A planilha é o banco de dados.** Só o servidor acessa o Google Sheets, por uma **conta de serviço do Google**. A planilha (cuja dona é a Sophia) precisa ser compartilhada com o e-mail dessa conta como editora. As credenciais ficam só em variáveis de ambiente do servidor e nunca chegam ao navegador.
- O ID da planilha é `1fKoEBXgnXp-wiuWB9o7M8Ze5IquRJq1SCLERlxSSGRo` e fica numa variável de ambiente, para permitir apontar para uma cópia de testes.

### Módulos

1. **Acesso à planilha** (o único ponto de contato com o Google). Interface pequena, baseada em abas e linhas:
   - listar todas as linhas de uma aba como registros (cabeçalho da linha 1 → campos)
   - adicionar um registro (gera o `id`)
   - atualizar um registro pelo `id`
   - excluir um registro pelo `id`
   - ler um intervalo bruto de uma aba antiga (usado só pela migração)

   Há duas implementações: a real (Google Sheets API com conta de serviço) e uma **em memória** para os testes. O restante do sistema não sabe qual está em uso.
2. **Convidados e Famílias**: cadastro, validação, filtros e busca (sem diferenciar acentos e maiúsculas), ciclo da presença, data da resposta e cálculo dos totais (adultos, crianças, pagantes, não pagantes, vagas restantes em relação à capacidade de 200, alerta de capacidade excedida).
3. **Financeiro Casamento**: contratos e pagamentos, com cálculo de pago, saldo, meses restantes, valor mensal necessário e totais gerais.
4. **Financeiro Casados**: lançamentos e resumo mensal (entradas, saídas, saldo do mês) e saldo acumulado.
5. **Cortejo**: pares por bloco, com ordenação, troca de posição (↑ ↓) e cadastro.
6. **Preferências**: os blocos visíveis da tela inicial, por e-mail do usuário.
7. **Migração**: lê as abas antigas, monta os registros das abas novas e grava tudo, com relatório (quantos registros, quais nomes repetidos).
8. **Telas (UI)**: tela inicial, Convidados, Famílias, Financeiro Casamento, Financeiro Casados e Cortejo, chamando os módulos acima pelas rotas do servidor (ações do servidor ou rotas de API). Sem design elaborado nesta fase, mas com layout responsivo, no padrão "mobile first".

### Esquema das abas novas

Em todas as abas, a linha 1 tem o cabeçalho e a primeira coluna é `id` (um identificador único gerado pelo sistema, por exemplo um UUID curto). Regra para quem edita a planilha à mão: **pode editar valores, mas não mudar os cabeçalhos nem os `id`s**. Datas ficam no formato ISO (`AAAA-MM-DD`). Valores em reais são números com duas casas decimais, sem o símbolo de moeda.

- **`Convidados`**: `id`, `nome`, `tipo` (`adulto` | `crianca`), `ate_10_anos` (`sim` | `nao`), `familia_id` (vazio ou o id de uma família), `presenca` (`pendente` | `confirmado` | `nao_vai`), `data_resposta` (vazia quando pendente), `observacao`, `fornecedor` (`sim` | `nao`; acrescentada no fim pelo ticket 14).
- **`Famílias`**: `id`, `nome`, `lado` (`sophia` | `pedro` | `ambos`), `observacao`.
- **`Contratos`**: `id`, `nome`, `valor_total`, `prazo` (data), `situacao` (`em_aberto` | `quitado`), `observacao`.
- **`Financeiro Casamento`**: `id`, `data`, `contrato_id`, `tipo` (`entrada` | `parcela`), `valor`, `observacao`.
- **`Financeiro Casados`**: `id`, `data`, `tipo` (`entrada` | `saida`), `descricao`, `categoria` (texto livre), `valor`.
- **`Ordem do cortejo`** (antes chamada `Cortejo`; renomeada em 11/11/2026 porque o Google não aceita duas abas com o mesmo nome mudando só maiúsculas, e a planilha já tem a aba antiga `cortejo`): `id`, `bloco`, `ordem` (inteiro, ordem global de entrada), `pessoa_1`, `pessoa_2` (pode ser vazia), `observacao`.
- **`Preferências`**: `id`, `email`, `bloco` (`convidados` | `buffet` | `financeiro_casados`), `visivel` (`sim` | `nao`). Se não houver uma linha para um bloco, ele aparece.

### Regras de negócio

- **Pagante**: todo adulto. **Criança é sempre até 10 anos e não paga**; quem tem mais de 10 anos é cadastrado como adulto (decisão de 11/11/2026, ticket 11). A coluna `ate_10_anos` continua na planilha e acompanha o tipo; linhas antigas com `tipo = crianca` e `ate_10_anos = nao` são lidas como adulto. A **capacidade contratada é de 200 pagantes**, configurada como constante do sistema. **Vagas restantes** = 200 − pagantes com presença diferente de `nao_vai`. Sem presença confirmada, o convidado continua contando, porque ocupa uma vaga até dizer que não vai.
- **Vaga reservada** (decisão de 11/11/2026, ticket 13): uma pessoa que ainda não sabemos quem é (esperando o ok dos pais). É o convidado com o nome **"RESERVADO"**, sem coluna nova, então as linhas RESERVADO da migração já entram assim. Só pode ser criada ao **adicionar**, marcando "Vaga reservada". Um convidado já cadastrado não vira reservado: é preciso excluí-lo e adicionar uma vaga nova. Na vaga reservada, só a observação pode ser alterada. Ela conta nos totais como qualquer convidado.
- **Fornecedor** (decisão de 11/11/2026, ticket 14): convidado marcado na coluna `fornecedor` (`sim`/`nao`, no fim da aba `Convidados`). Conta como convidado normal. Pode ser marcado e desmarcado em qualquer convidado, a qualquer momento. Na lista, aparece com marca-texto verde-água.
- **Margem extra** (decisão de 11/11/2026, ticket 12): como nem todo convidado vai, a lista pode passar dos 200 pagantes em **10% a 15%**. O máximo é 15% arredondado para cima: **230**. Do 201º ao 230º pagante, salvar pede confirmação ("Já tem cadastrado na lista 200 convidados… Tem certeza?", Sim / Não). A partir do 231º, salvar é recusado. Criança, quem "não vai" e a edição de quem já ocupava vaga não pedem confirmação.
- **Ciclo da presença com um toque**: `pendente` → `confirmado` → `nao_vai` → `pendente`. A `data_resposta` recebe a data de hoje quando a presença passa para `confirmado` ou `nao_vai`, e é limpa quando volta para `pendente`.
- **Excluir uma família** limpa o `familia_id` dos convidados dela. Os convidados não são apagados.
- **Saldo de um contrato** = `valor_total` − soma dos pagamentos do contrato. Nunca é digitado.
- **Meses restantes** = quantidade de meses do **mês atual até o mês do prazo, incluindo os dois**. O mês atual **só sai da conta quando termina**, mesmo que já tenha recebido um pagamento. Exemplo: em novembro de 2026, com prazo em 25/06/2027, são 8 meses (nov/26 a jun/27).
- **Valor mensal necessário** = saldo ÷ meses restantes, arredondado para cima no centavo. Se o saldo for ≤ 0, é 0 e o contrato aparece como quitado. Se o prazo já passou e ainda há saldo, aparece um alerta e o valor mensal necessário é o próprio saldo.
- Com os dados migrados, em novembro de 2026 o buffet fica assim: pago R$24.891,44, saldo **R$27.108,56**, 8 meses, cerca de **R$3.388,57/mês**.
- **Financeiro Casados**: o saldo do mês é a soma das entradas do mês menos a soma das saídas do mês. O saldo acumulado soma todos os meses até o atual.

### Migração (executada uma vez)

- É acionada manualmente pelo Pedro ou pela Sophia, por exemplo por um botão numa página de administração ou por um script. **Ela recusa rodar** se alguma aba nova já existir com dados.
- **Convidados**: coluna A da aba "lista de convidados" → `adulto`, `ate_10_anos = nao`. Colunas E e F → `crianca`, `ate_10_anos = sim` (as 15 crianças). Todos entram com `presenca = pendente` e sem família. A migração tira os espaços sobrando, ignora células vazias e o cabeçalho "Convidados", e ignora as colunas H, I e J (são totais informativos). As 4 linhas "RESERVADO" da coluna A **entram como convidados** (decisão de 05/11/2026), para serem renomeadas depois. Nomes repetidos (comparados sem diferenciar acentos e maiúsculas, fora os RESERVADO) **entram todos**, e o relatório lista as repetições.
- **Contratos**: Buffet (valor total R$52.000, prazo 25/06/2027, `em_aberto`) e Storymaker (R$600, `quitado`, prazo 30/11/2026).
- **Financeiro Casamento**, a partir da aba "Cópia de FINANCEIRO":
  - Buffet: entrada R$7.800,00 em 2026-03-01. Parcelas no dia 1 de cada mês de 2026: mar R$3.093,31; abr R$1.600,00; mai R$1.748,13; jun R$950,00; jul R$3.700,00; ago R$1.000,00; set R$3.700,00; out R$1.300,00. As linhas de R$0,00 são ignoradas.
  - Storymaker: 2026-05-01 R$60,00. De 2026-06-01 a 2026-11-01, R$90,00 por mês (6 parcelas).
- **Cortejo**, a partir da aba "cortejo": o bloco sem título vira **"Pais"** (Eli + Noivo; Junior + Ju). Depois vêm os blocos Avós, Padrinhos, Demoiselle e Daminha (Gigi, com a observação "pétalas"). As linhas finais sem título (descobertas ao ler a planilha pela API, decisão de 05/11/2026): **Noiva** (Noiva + Marcelo) e **Pajens e daminhas** (Bento + Maya "-> Bíblia"; Mel + gustavo "-> aliança"). As observações da coluna D vão para `observacao` do par na mesma linha: "(dourado)" no par Lamirte + João; "→ Rosa" no par Aísha + Giulia. Na linha Lucia + Mario + "João Pedro", a terceira pessoa vai para a observação. A `ordem` segue a ordem das linhas.
- **Famílias**, **Financeiro Casados** e **Preferências** são criadas vazias, só com o cabeçalho.
- Os "Outros gastos", a lua de mel e a aba "Planilha Gastos 2026" **não** são migrados.
- As abas antigas não são alteradas.

### Concorrência

Cada gravação é feita por `id`. Se o Pedro e a Sophia editarem o mesmo registro ao mesmo tempo, vale a última gravação, o que é aceitável para dois usuários. Antes de toda alteração, o servidor relê a aba para localizar a linha do `id`, porque a posição pode ter mudado por edição manual.

## Testing Decisions

- **Um único ponto de teste: o módulo de acesso à planilha.** Nos testes, ele é trocado pela implementação em memória. Tudo o que fica acima (regras de convidados e famílias, cálculos dos financeiros, cortejo, preferências, migração) é testado pelo seu comportamento externo: dado um estado da planilha falsa, uma operação produz um resultado ou um novo estado esperado na planilha falsa.
- Um bom teste **verifica o comportamento, não a implementação**. Por exemplo: "depois de registrar um pagamento de R$1.000, o saldo cai R$1.000" ou "em novembro de 2026 o buffet tem 8 meses restantes". Não se testa a estrutura interna nem as chamadas intermediárias.
- **Os cálculos que dependem de data recebem a data de hoje como parâmetro** (um relógio injetável), para que os testes sejam determinísticos.
- **A migração roda por partes** (decisão de 11/11/2026, ticket 16): convidados, financeiro (contratos + pagamentos) e cortejo. Uma parte cujas abas novas já têm dados é pulada, então rodar de novo completa uma migração que parou no meio, sem duplicar. Só recusa quando todas as partes já estão feitas. Antes de gravar, todas as abas novas são criadas: se o Google recusar alguma, nada é gravado.
- **A migração é testada** com uma reprodução, na planilha em memória, das abas antigas atuais (lista de convidados, Cópia de FINANCEIRO, cortejo). Os testes conferem os números da seção de migração: as 15 crianças, pago R$24.891,44 e saldo R$27.108,56 do buffet, Storymaker R$600 quitado, o bloco "Pais" do cortejo e o aviso de nomes repetidos. Também conferem que a migração recusa rodar uma segunda vez.
- **A implementação real** (Google Sheets API) e **as telas** não têm testes automáticos nesta fase. São verificadas manualmente contra uma **cópia** da planilha, configurada pela variável de ambiente do ID da planilha.
- **Ferramenta**: Vitest. Não há testes anteriores neste repositório: este é o primeiro conjunto de testes.

## Out of Scope

- **Site de presença (RSVP) para os convidados.** Em andamento no ticket 23 (`/convite`). Era a fase 2, no mesmo projeto, como página pública em que o convidado digita o nome (busca tolerante, poucos resultados) e confirma a própria presença.
- Design visual elaborado. Nesta fase basta que funcione e seja responsivo.
- "Outros gastos" (vestido, terno, aliança, flores etc.) e a lua de mel no financeiro.
- Domínio próprio.
- Arrastar e soltar para reordenar o cortejo.
- Funcionamento offline.
- Ligação entre os nomes do cortejo e a lista de convidados.
- Papéis ou permissões diferentes entre Pedro e Sophia.
- Testes automáticos de interface (navegador) e da integração real com o Google.

## Further Notes

- **Configuração manual necessária** (é trabalho para pessoas, não para o agente): criar o projeto no Google Cloud, ativar a Google Sheets API, criar a conta de serviço e a chave, configurar o cliente OAuth do login Google, **compartilhar a planilha com o e-mail da conta de serviço como editora** (o Pedro tem permissão de editor e de compartilhamento) e configurar as variáveis de ambiente na Vercel. Vale considerar o `/wizard` para guiar esses passos.
- Recomenda-se fazer uma **cópia da planilha** para desenvolver e testar a migração antes de rodá-la na planilha real.
- Data do casamento: 25/07/2027. Prazo para quitar o buffet: 25/06/2027.
- Toda a interface é em português do Brasil, com valores em R$ no formato `R$ 1.234,56` e datas em `DD/MM/AAAA`.
