# 17: Financeiro com cores e progresso + notificações entre o Pedro e a Sophia

**What to build:** Pedido do Pedro em 11/11/2026.
1. Financeiro do casamento com destaque em cores: o que foi pago em verde, o que falta em vermelho (tons delicados), e uma barra de progresso do total pago, como em Convidados.
2. Lançar pagamento tem que ser fácil de achar.
3. Notificações: quando um dos dois mexe no app, o outro recebe uma notificação com o ícone do app, o título "Casamento S&P" e "Pedro fez tal coisa, toque para ver", que abre a tela da mudança. Só para o Pedro e a Sophia.

**Status:** done (publicado em 11/11/2026, commit d01b778; falta testar a notificação nos celulares)

## Financeiro Casamento

- [x] Cores novas `--pago` (verde suave) e `--falta` (vermelho suave), com versão para o tema escuro.
- [x] Topo com o total: **Pago** (caixa verde) × **Falta pagar** (caixa vermelha) e uma barra de progresso com a % paga.
- [x] Cada contrato é um cartão com a mesma barra, uma etiqueta da situação (valor por mês até o prazo, "Prazo vencido" ou "Quitado") e um botão **"+ Pagamento"**. Contrato quitado fica todo verde e vai para o fim da lista.
- [x] Botão principal **"+ Registrar pagamento"** no topo. Ele abre `/financeiro-casamento/pagamentos/novo`, onde se escolhe o contrato (mostrando quanto falta em cada um). Vindo de um contrato, ele já vem escolhido.
- [x] Página do contrato: botão de registrar pagamento no topo, histórico com os valores em verde (mais recentes primeiro) e "Editar contrato" recolhido no fim.
- [x] O painel Buffet do Início usa as mesmas cores.

## Notificações

- [x] Duas abas novas na planilha: **`Atividades`** (`id`, `quando`, `autor`, `mensagem`, `link`) e **`Notificações`** (`id`, `email`, `endpoint`, `p256dh`, `auth`, `criado_em`, `aparelho`). Teste garante que os nomes não colidem com as abas de vocês.
- [x] Toda ação registra um aviso e notifica **só a outra pessoa** (todos os aparelhos dela):
  - Convidados: adicionar, editar, excluir, confirmar presença, "não vai", voltar para sem resposta, vaga RESERVADO e criar família pela ficha.
  - Famílias: criar, editar, excluir.
  - Financeiro Casamento: contrato (cadastrar, editar, excluir) e pagamento (registrar, editar, excluir).
  - Finanças do casal: lançar, editar, excluir.
  - Cortejo: adicionar, editar, tirar e mudar a ordem.
  - Administração: trazer os dados.
- [x] A notificação mostra o ícone do app, o título "Casamento S&P" e, por exemplo, "Pedro adicionou o convidado Ana. Toque para ver.". Ao tocar, abre a tela da mudança (ex.: `/convidados?busca=Ana`). Se o app já estiver aberto, ele vai para essa tela.
- [x] Várias mudanças seguidas na mesma tela (ex.: reordenar o cortejo) **substituem** a notificação anterior em vez de empilhar.
- [x] O registro e o envio rodam **depois** da resposta (`after()` do Next): não deixam a tela lenta e, se falharem, a ação continua valendo.
- [x] Aparelho que não aceita mais notificações (resposta 404/410) é apagado sozinho.
- [x] Tela **Avisos** (sininho na barra de cima do celular e na lateral do computador): cartão para ativar ou desativar as notificações no aparelho, com botão "Enviar teste", e o histórico agrupado por dia (Hoje, Ontem…), em que cada item abre a tela da mudança.
- [x] iPhone: a notificação só funciona com o app instalado na Tela de Início (iOS 16.4+). A tela explica isso quando o app está aberto pelo Safari.
- [x] Chaves VAPID no `.env.local` (geradas com `web-push`) e documentadas no `.env.example`. Sem elas, o histórico funciona e só não há notificação.

## Testes

- [x] Módulo `atividades`: histórico em ordem, nomes, conteúdo da notificação, aparelho sem duplicar, só a outra pessoa recebe, expirado é apagado, falha num aparelho não para os outros, teste só para si.
- [x] No navegador (modo demonstração, dois perfis): a Sophia ativou, o Pedro adicionou uma convidada, o aviso apareceu na lista da Sophia, e o servidor registrou "2 enviadas, 0 falhas" (o serviço de push do Google aceitou). O Pedro não recebeu nada.
- [x] O service worker exibe a notificação com o título, o texto, o ícone e o link certos (push simulado). O Chrome de automação no Windows não recebe o push de volta do Google, então a prova final é no celular.

## Falta

- [ ] Cadastrar as chaves VAPID na Vercel (Production e Preview) e publicar.
- [ ] Ativar no celular do Pedro e no da Sophia (em ⚙ → Avisos, ou pelo sininho) e testar de verdade.
