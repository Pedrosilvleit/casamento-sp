# 23: Site do convite (fase 2: confirmação de presença pelos convidados)

**What to build:** Pedido do Pedro em 21/11/2026. É a fase 2 da spec: um site público em que cada convidado acha o próprio nome e confirma a presença. A capa segue a referência (`referencia/site_casamento`, pin "Château Wedding Invitation": envelope com relevo floral e selo de cera verde).

**Status:** ready-for-human (feito na `desenv` em 21/11/2026, ainda sem commit; o Pedro precisa conferir e completar o que está marcado "A CONFIRMAR")

## Retorno do Pedro sobre a 1ª versão (21/11/2026)

A 1ª versão usava a identidade Tropical: magenta, buganvílias coloridas, pétalas, modo escuro, seções de traje, como chegar e presentes. O Pedro achou "coisa de criança" e pediu:

- seguir a capa da referência, só que **branca**, mais sofisticada;
- **tirar o traje**, porque o site serve só para confirmar presença (saíram também "Como chegar" e "Presentes");
- **nada de tela escura**: sempre claro, com cara de casamento;
- buscar o nome deve trazer **a pessoa e a família dela**.

## Retorno do Pedro sobre a 2ª versão (21/11/2026)

A fonte ficou aprovada. Ele pediu três mudanças:
- usar o **logo P&S** de `referencia/site_casamento/Logo Casamento.png`;
- escrever **"Pedro & Sophia"**, nessa ordem;
- **nada de verde**, só cores da paleta.

O que mudou na 3ª versão:
- o logo foi convertido para PNG transparente em `public/convite/logo-ps.png` (3× maior, usado como máscara: a cor vem de `--logo-cor`, o taupe original `#5a5246`); ele aparece no cartão, na carta do envelope e no rodapé, e vai **gravado no selo**;
- o selo virou **cera dourado champanhe**;
- botões, rótulos, a escolha "Confirmo", a saudação e o nome da família ficaram em **vinho** `#8f0054`; os fios e o "&" estão em dourado.

## Como ficou (2ª versão; cores e logo atualizados acima)

- **Visual:** papel branco quente, tinta quase preta, vinho nos botões e detalhes (era sálvia na 2ª versão), e dourado discreto nos fios. Nomes e monograma em caligrafia (Pinyon Script); o resto em Cormorant e Manrope em caixa alta espaçada. Botões retos, sem degradê nem brilho. O site ignora o modo escuro do aparelho e o tema do painel (`convite.css`, escopo `.convite-raiz`).
- **Capa:**
  - envelope branco com relevo seco botânico em traço fino: anêmonas, ramos com folhas e raminhos de bagas;
  - selo de cera sálvia com S&P caligráfico gravado;
  - "Toque no selo para abrir" e "Pular";
  - pelo link pessoal, "Para Família X" em caligrafia;
  - no computador, o envelope fica em pé, no centro.
- **Abertura** (3,6 s, suave, sem pétalas): o selo se solta, a aba abre em 3D e a carta com o monograma sobe. Depois o envelope some. A abertura acontece uma vez por aba do navegador (`sessionStorage`).
- **Convite:** cartão branco com moldura dupla dourada e o monograma. A chamada vem em itálico, os nomes em caligrafia, e embaixo um fio com raminho, a data, "às 19h", "Faltam N dias" e "Confirmar presença". Pelo link pessoal, há uma saudação com os primeiros nomes e o texto vai para "vocês".
- **Confirmação:**
  - busca pelo nome; **cada resultado é um convite inteiro** (família + todos os nomes);
  - se só um convite combinar, ele abre direto;
  - por pessoa: "Confirmo" ou "Não poderei", com "Confirmar todos" e "Nenhum poderá ir";
  - depois de enviar: "Obrigado!" com o check desenhado e "Adicionar à agenda", além de "Alterar resposta".

## Decisões

- **Mesmo projeto, rota pública `/convite`.** Não tem login nem menu do painel. Na `desenv` (Preview) grava na cópia da planilha; na `main`, na planilha real. As ações (`src/app/convite/acoes.ts`) não chamam `exigirUsuario()` de propósito.
- **Busca tolerante:** ignora acentos e maiúsculas, e cada palavra é o começo de uma palavra do nome. Pede no mínimo 3 letras. Duas pessoas da mesma família viram um convite só. Com mais de 6 convites, pede o sobrenome: o site nunca mostra a lista toda.
- **Ficam de fora do site:** vagas reservadas e fornecedores.
- **Link pessoal:** `/convite?c=<id do convidado>`. O id é aleatório (12 caracteres hexadecimais). Escolher o convite na busca também grava `?c=` no endereço.
- **Aviso para o casal:** cada resposta vira uma atividade "Convite recebeu a resposta de …" e manda notificação para os dois.
- **Sem `revalidatePath`** na ação pública: ele recarregava a página do convidado e perdia o "Obrigado". As telas do painel já leem a planilha a cada acesso.

## Arquivos

- `src/modulos/convite.ts` (+ testes): `buscarConvites`, `abrirConvite`, `responderConvite`.
- `src/modulos/convite-info.ts`: textos (chamada, local para a agenda, prazo).
- `src/app/convite/`:
  - `page.tsx`, `layout.tsx` (fonte caligráfica, tema claro), `convite.css`;
  - `Envelope.tsx`, `Ornamentos.tsx` (relevo, selo, monograma), `Confirmacao.tsx`;
  - `Contagem.tsx`, `Revelar.tsx`, `acoes.ts`.

## Falta o Pedro decidir (A CONFIRMAR em `convite-info.ts`)

- [ ] Prazo para confirmar (hoje: 25/06/2027).
- [ ] Local que vai no "Adicionar à agenda" (hoje: "Casa Helenya").

## Testado em 21/11/2026 (servidor local, cópia de testes)

- [x] 249 testes; typecheck ok.
- [x] Puppeteer no celular e no computador, com o aparelho claro e escuro (o convite continua claro): envelope, abertura, convite, busca com vários convites, busca que abre a família direto, envio, "Obrigado" e link pessoal.
- [x] Na cópia de testes, a Família Medeiros (Lea, Juliana e Marcelo) ficou "confirmado" com data 21/11/2026. Dá para voltar para "pendente" pelo painel.
- [ ] Conferir no Preview da Vercel (precisa do commit/push na `desenv`).
- [ ] Conferir no iPhone de verdade (Safari): abertura 3D do envelope.

## Ideias para depois

- Recado para os noivos junto com a resposta.
- Botão no painel para copiar o link pessoal de cada família e mandar por WhatsApp.

## Retorno do Pedro sobre a 3ª versão (21/11/2026): a capa

Pedidos, um de cada vez, começando pela capa:
- usar o modelo **Convite_Inicial** (papel de algodão com copos-de-leite em relevo);
- usar o **Selo** da referência, com a mesma imagem (dois copos-de-leite em cera dourada);
- capa em **tela cheia**, no celular e no computador.

O que mudou na 4ª versão:
- **Capa nova** (`Capa.tsx`, no lugar do envelope): convite de duas abas que se abrem como portas; o selo fica no centro, unindo as abas.
- **Selo:** recortado da foto da referência, sem fundo, seguindo o contorno da cera (`public/convite/selo.png`, 500 px). Se houver uma foto maior do selo, dá para recortar de novo com mais nitidez.
- **Papel:** grão de algodão feito com ruído SVG; os copos-de-leite, folhas com nervuras paralelas e botões são desenhados em SVG, em relevo seco. São duas composições, uma para tela em pé e outra para tela deitada (`PapelRelevo` em `Ornamentos.tsx`).
- O selo de anêmonas, o envelope e o selo com o P&S gravado saíram. O logo P&S continua dentro do convite.
- **Próxima etapa:** o interior do convite. Há a referência "Botões de atalho": lista de presentes, igreja, buffet, traje, confirmar presença.

## Retorno do Pedro sobre a 4ª versão (21/11/2026)

O desenho em SVG "não tem nada a ver" com a referência, e a abertura em duas abas ficou pior que a do envelope. O que mudou na 5ª versão:
- **Papel:** é **a própria imagem** `Convite_Inicial.jpg`, com as bordas e os cantos arredondados da captura recortados (`public/convite/papel.jpg`, 706 × 1213). Ela cobre a tela sem distorcer, no envelope (fundo, bolso e aba, alinhados) e atrás do cartão do convite.
- **Abertura:** voltou a do envelope: o selo solta, a aba em V abre em 3D, a carta com o logo P&S sobe e o envelope some. O envelope agora ocupa a tela cheia também no computador.
- **Selo:** continua o recorte da foto da referência.
- Saíram os desenhos em SVG (copos-de-leite, anêmonas). O `Ornamentos.tsx` ficou só com `Papel`, `SELO` e `LogoPS`.
- **Limite:** a imagem tem 736 px de largura. Num monitor grande ela é ampliada e fica um pouco suave. Um arquivo maior da mesma imagem resolve.

## Ajustes da 5ª versão (21/11/2026)

- **Qualidade da imagem:** o papel agora é `public/convite/papel.webp`, com 1412 × 2426 px: o dobro do original, ampliado com Lanczos e um realce leve de nitidez, em WebP 92. Antes era um JPEG recomprimido que o navegador ampliava na hora.
- **Carta proporcional ao envelope:** ocupa 90% da largura e a altura quase toda. Ela sobe 40% (não sai da tela), e o logo, os nomes e a data crescem com a altura da tela.
- **Sem imagem de fundo** atrás do cartão do convite: o fundo voltou a ser liso.

## Ajustes da 6ª versão (21/11/2026)

- **A carta vira o convite, do mesmo tamanho:** o conteúdo do cartão é um componente só (`CartaoConvite`, em `page.tsx`), usado dentro do envelope e na página. Os dois têm 90% da largura, 90% da altura da tela e ficam a 7% do topo. No fim da abertura (3–4 s), o envelope some e a carta volta ao tamanho cheio, assentando exatamente sobre o cartão da página. A troca não aparece (conferido pelo puppeteer: mesma posição e mesmo tamanho, com 1 px de diferença no celular). O texto do cartão acompanha a altura da tela (dvh).
- A página do convite **não mostra a barra de rolagem** (a rolagem continua funcionando). Assim, a largura da carta e a do cartão são sempre iguais, e o envelope cobre a tela inteira.
- **Imagem do papel:** agora 3× maior (2118 × 3639), com contraste local (CLAHE) e nitidez mais forte. O relevo e o grão do papel ficam bem mais definidos (361 KB em WebP).

## Ajustes da 7ª versão (21/11/2026)

- **Tudo na mesma proporção, sempre:** a página usa a unidade `--u` (em `.convite-raiz`), que é o tamanho do cartão (90% × 90% da tela) em relação ao cartão de referência do celular (351 × 760 px). Fontes, logo, botões, molduras, espaços, a confirmação, o rodapé e os textos, o selo e o "Pular" do envelope são todos `calc(N * var(--u))`. A confirmação virou uma "tela" do mesmo tamanho do convite, com a mesma moldura e uma coluna de conteúdo de 300u. Conferido em 390×844, 360×640, 1440×900 e 2048×1152. **Regra para o que vier:** medida nova no convite é sempre em `--u`.
- **"S" de Sophia:** na Pinyon Script o S maiúsculo parece um "L". O componente `Caligrafia` (em `Ornamentos.tsx`) troca só essa letra pela Great Vibes (classe `.s-legivel`). Vale nos nomes, na saudação, no nome da família, no "Para…" do envelope e no rodapé.

## Ajustes da 8ª versão (21/11/2026)

- **Conteúdo proporcional ao cartão:** com u = 1, o conteúdo do convite tem 563 px de altura e até 261 px de largura (medido). Agora `--u = min(90vw × 0,8 / 261, 90dvh × 0,86 / 563)`: o conteúdo ocupa 86% da altura do cartão, sem passar de 80% da largura. Com isso fica ~15% maior numa janela de 830 × 770 e no computador, e ~8% maior no celular. Se o conteúdo do cartão mudar, medir de novo e atualizar esses números.
- **"Sophia" do mesmo tamanho de "Pedro":** o S da Great Vibes ficou em 0,84em (`.s-legivel`). Os dois nomes medem 75 px de altura no celular.
- **Texto e logo em preto** (`#111111`): saudação, "&", "Faltam N dias", rótulos, nome da família e "criança" também. O vinho ficou só no fundo dos botões, na borda do botão de contorno e no efeito de passar o mouse.

## Ajustes da 9ª versão (21/11/2026): conteúdo distribuído pelo cartão

O Pedro pediu os textos espalhados pela página toda, não só no centro, em todas as telas.
- **Convite:** três faixas de cima a baixo (`justify-content: space-between`):
  - em cima, o logo, a saudação e o convite;
  - no meio, os nomes;
  - embaixo, a data em bloco (`.cv-quando`: DIA DA SEMANA | dia grande | MÊS e ANO, com fios dourados alinhados), a hora, a contagem e o botão.
- **Tela deitada** (`@media (min-aspect-ratio: 1/1)`): "Pedro & Sophia" numa linha só, grande, e um bloco de data mais largo.
- **Confirmação:**
  - no celular, título em cima, formulário no meio e o logo P&S fechando embaixo;
  - na tela deitada, duas colunas com um fio dourado vertical entre elas: título e logo à esquerda, busca, família e agradecimento à direita.
- O fio com raminho e a linha de data antiga saíram.

## Ajustes de 23/11/2026

- **Botões:** todos no dourado do selo (miolo `#e8b983`, aro bronze `#a8803f`, texto preto). O vinho saiu do site; os detalhes que eram vinho viraram bronze.
- **Capa nítida:** `papel.webp` refeito do original (recorte das bordas, 2× Lanczos, nitidez leve, sem CLAHE) e com a foto espelhada ao lado. A foto cabe pela altura da tela e repete espelhada na largura (escolha do Pedro para o computador).
- **Cartão do convite sem o botão "Confirmar presença":** só as informações.
- **Página nova, "mensagem do casal"** (`.cv-mensagem`, entre o convite e a confirmação), com a mesma moldura: o texto do casal assinado "Com carinho, Pedro & Sophia" e a foto num arco com fio dourado. No computador, texto à esquerda e foto à direita; no celular, foto em cima e texto embaixo. O texto fica em `CONVITE.mensagem`.
- **A CONFIRMAR:** a foto do pré-wedding. Pôr o arquivo em `public/convite/` e o caminho em `CONVITE.fotoCasal`. Enquanto for `null`, o arco mostra o papel com o logo P&S.
- **Página nova, "contagem regressiva"** (`.cv-contagem-pagina`, entre a mensagem e a confirmação): o título "O grande dia está chegando!", o texto, a frase "Falta pouco para o nosso para sempre!" em caligrafia, um fio dourado sutil e a contagem em placas que viram (`ContagemPlacas.tsx`, com o mesmo `Flap` do painel): meses, dias, horas, minutos e segundos. As placas são brancas, com borda e vinco dourados e número preto. Os textos ficam em `CONVITE.contagem`.
- **Cartão sem o "Faltam N dias":** a contagem ficou só na página da contagem (o `Contagem.tsx` saiu).
- **Página nova, "local"** (`.cv-local`, entre a contagem e a confirmação):
  - o título "Onde vamos celebrar", o nome do local em caligrafia, o endereço, a data e a hora;
  - um fio dourado e os botões Google Maps e Waze, que abrem a rota;
  - um mapa do Google embutido, em tons de papel (sem as cores do Google) e com moldura dourada.
  - No computador, o texto fica à esquerda e o mapa à direita; no celular, o mapa fica embaixo.
  - Os links saem de `buscaDoLocal()` (nome + endereço) em `convite-info.ts`. O "Adicionar à agenda" usa a mesma busca.
- **A CONFIRMAR:** o endereço (`CONVITE.endereco`), preenchido com o que o Google Maps achou para "Casa Helenya": Av. Paes de Barros, 3670, Vila Prudente, São Paulo – SP.
- **Busca da confirmação refeita:** um seletor "Por nome | Por família" com a pílula dourada deslizante, um campo largo e centralizado, uma dica do que cada busca faz e o botão "Procurar" embaixo.
  - **Por nome:** acha pessoas, uma por uma, com o nome da família ao lado. A pessoa responde **só por ela** (`individual`). Há o link "Responder pela família toda" para abrir a família inteira.
  - **Por família:** acha pelo nome da família (a palavra "família" é ignorada) e traz todos para responder juntos. Quem não tem família e combina pelo nome aparece como "Convite individual".
  - Quando a busca não acha nada, o aviso sugere a outra busca.
  - O link pessoal `?c=` continua abrindo a família inteira.
- **Busca enquanto digita:** a partir de 3 letras, a lista se atualiza 350 ms depois da última tecla (só vale a resposta mais recente). Enter ou "Procurar" busca na hora e abre direto se achar um só. O campo agora diz "Seu Nome Aqui" ou "Sua Família Aqui", sem o exemplo.
- **Busca sempre livre:** depois de escolher um nome, a busca continua à vista e editável, e o convite abre logo abaixo dela, depois de um fio dourado (a tela desce até ele). Digitar, apagar ou trocar "Por nome | Por família" fecha o convite aberto e a lista volta a atualizar. Um "×" no campo apaga tudo, e "Não sou eu" limpa o campo e põe o cursor nele. O que foi digitado continua lá depois de enviar e de "Alterar resposta".
- **Atalhos na página da mensagem**, abaixo do texto e da foto: três círculos dourados iguais, lado a lado (miolo do selo, aro bronze e um anel claro por dentro), no estilo de `referencia/site_casamento/Botões de atalho.png`.
  - Os ícones são recortes da própria referência, em `public/convite/atalhos/*.png`, usados como máscara e pintados de preto: a taça de brinde, a igreja e o presente.
  - Os atalhos são "Confirmar Presença" (`#confirmar`), "Local Cerimônia e Buffet" (`#local`) e "Lista de Presentes", que ainda não tem página e aparece mais claro, com "em breve".
  - A rolagem até a seção é suave.
  - Para ligar a lista: pôr o `href` em `ATALHOS` (`page.tsx`).
- **Ícones e prévia do link com o monograma P&S** (o "S&P" antigo era do painel):
  - `public/convite/icone-32/180/192/512.png` (logo preto sobre branco), para a aba do navegador, a tela de início do iPhone e o Android;
  - `compartilhar.jpg` (1200 × 630, só o monograma sobre branco), para a prévia no WhatsApp e afins; o ícone da aba tem fundo transparente, e os da tela de início ficam em branco (iOS e Android pintam a transparência de preto);
  - `manifest.webmanifest` próprio do convite.
  - Tudo vem dos metadados de `/convite`. Para trocar uma imagem: mudar `VERSAO_ICONES` em `page.tsx`.
- **Link pessoal da família no painel** (Convidados, família aberta):
  - "Copiar link do convite" copia `/convite?c=<id>`, que abre o envelope "Para Família X" já com a família para responder;
  - "Enviar no WhatsApp" abre o WhatsApp com uma mensagem pronta (`mensagemDoConvite`).
  - O id é o do primeiro membro, em ordem alfabética, que aparece no site (`conviteDaFamilia`).
  - O link usa o endereço aberto: na produção, o da produção.
  - Ícones novos no painel: `link` e `mensagem`.
- **Música** ("Can't Take My Eyes Off You", de `referencia/site_casamento`): o arquivo era WebM/Opus com extensão .mp3, e o Safari do iPhone não toca esse formato. Foi convertido com o Media Foundation do Windows para MP3 de 128 kbps (`public/convite/musica.mp3`, 3,2 MB, 3min21s).
  - Começa com fade-in no toque no selo (ou no "Pular") e toca a música inteira, uma vez.
  - Ao tocar em "Enviar resposta" com alguém em "Confirmo", pula para 1:34 (`MOMENTO_CONFIRMOU` em `musica.ts`). O pulo acontece no próprio toque, antes da resposta do servidor, porque o celular exige.
  - Um botão redondo dourado no canto de baixo (`BotaoMusica`) pausa e volta a tocar. Quem pausou não tem a música religada sozinha ao confirmar.
- **Correção:** na busca enquanto digita, um resultado único não aparecia (a lista só era mostrada com 2 ou mais). Agora aparece "É você?" ou "É a sua família?".
- **Aviso do volume** (`AvisoVolume.tsx`): ao entrar no site, aparece por cima do envelope um cartãozinho com papel branco, moldura dupla dourada, alto-falante bronze, "Aumente o volume" e "para ter toda a experiência do nosso convite.", e o botão OK dourado. Só informa: o OK apenas fecha. Aparece uma vez por visita (`sessionStorage`).
- **Ajustes da análise visual do celular (23/11/2026):**
  - **Abertura:** "Pular" com folga da área segura (entalhe); o aviso do volume no alto da tela, deixando o selo livre.
  - **Celular (< 480 px):** moldura dupla mais fina e menos margem lateral, para o texto ganhar largura.
  - **Atalhos no celular:** um por linha (ícone, texto numa linha só, cantos de 12 px). No computador continuam lado a lado.
  - **Contagem no celular:** em duas linhas (meses e dias; horas, minutos e segundos). Todos os números com 2 dígitos.
  - **Confirmação:** depois de escolher o nome, a busca vira a linha "Você procurou X · Trocar" (continua livre para corrigir). A lista de resultados ganhou recuo lateral.
  - **Mapa:** sem moldura, cantos de 12 px e altura mínima de 280 px. Maps e Waze com a mesma largura.
  - **Folga:** 80 px no fim das páginas, para o botão da música não cobrir o conteúdo.
  - **Circunflexo dos títulos** ("Você vem?"): na Cormorant o acento fica alto e solto, então ê, â e ô dos títulos vêm da EB Garamond (componente `Titulo`, classe `.acento-legivel`).
  - O "N" redondo no canto dos prints é o indicador do Next.js em desenvolvimento; não aparece no site publicado.
- **Rolagem no celular "pulando" (23/11/2026):** o convite usava dvh em tudo, inclusive no `--u`. No celular, a barra de endereço some ao descer e volta ao subir, e o dvh muda junto: fontes, cartões e espaços mudavam de tamanho no meio do gesto. Agora tudo usa `var(--vh)`, que é `1svh` (altura pequena, fixa) ou `1vh` em navegador sem svh. **Regra:** não usar dvh no convite.
- **Foto do casal no arco** (página 2): `referencia/site_casamento/foto_p2.jpg`, recortada em 4:5 no casal, em `public/convite/casal.webp` (`CONVITE.fotoCasal`).
- **Mural "Nossos momentos"** (`.cv-mural`, entre a mensagem e a contagem; `MuralFotos.tsx`):
  - polaroides brancas com fita dourada, levemente inclinadas, sobre um quadro de papel claro (2 colunas no celular, 4 no computador);
  - ao aparecerem na tela, cada polaroide "pousa", caindo girando de leve e assentando com mola; no computador, passar o mouse endireita e levanta a foto;
  - tocar numa foto abre a foto grande, sobre fundo de papel (nunca escuro), com zoom lento, setas douradas, contador "02 / 12", deslizar para os lados, puxar para baixo para fechar e teclado (setas e Esc).
  - **Sem baixar:** sem menu da imagem (botão direito e toque longo), sem arrastar, e a imagem não recebe o toque (`pointer-events: none` e `-webkit-touch-callout: none`). Captura de tela não dá para impedir.
  - **Fotos:** `node scripts/fotos-convite.mjs [pasta]` (padrão `referencia/Fotos_teste`) gera `public/convite/fotos/NN-mini.webp` (900 px) e `NN.webp` (2200 px), sem os dados EXIF, e a lista `src/modulos/convite-fotos.ts`. As 12 fotos de teste ocupam 3,9 MB, contra cerca de 150 MB dos originais.
- **Mural sem espaços em branco (17 fotos):** grade montada em `src/modulos/convite-mural.ts` (com testes).
  - Cada foto deitada ocupa 1 espaço, cada foto em pé ocupa 1 × 2, e a mais panorâmica vira destaque 2 × 2 quando é preciso fechar a conta em múltiplo de 4.
  - O encaixe é calculado para 2 colunas (celular) e 4 (computador), com volta atrás quando trava. Se não houver encaixe possível, o mural volta às colunas soltas.
  - A ordem vem de `referencia/Fotos_teste/ordem.txt` (lido por `scripts/fotos-convite.mjs`) e foi escolhida para que fotos parecidas (anel, escadaria, portão, caminhando) não fiquem encostadas.
- **Mural no fim** (depois da confirmação) e **4º atalho, "Nossos Momentos"** (`#fotos`). A referência não tem ícone de fotos, então a câmera foi desenhada em traço fino, no estilo dos outros ícones (`public/convite/atalhos/fotos.svg`). No computador, os 4 atalhos ficam lado a lado; no celular, em lista.
- **Busca "Por família" só com famílias:** antes, ela também trazia as pessoas sem família com o sobrenome. Com muitos "Silva" sem família, passava do limite e mostrava "muitas". Agora devolve só famílias, até 12 (`MAXIMO_FAMILIAS`); quem não tem família é achado pela busca por nome. A busca por nome continua com o limite de 6.
- **Sem o botão "Procurar":** a busca já acontece enquanto se digita. No lugar do botão, aparece um "Procurando…" discreto, em bronze, durante a busca. O Enter continua buscando e abre direto se achar um só.
