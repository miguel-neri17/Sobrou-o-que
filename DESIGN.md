# Sistema visual: Sobrou o Quê?

Este documento descreve o visual **como ele é hoje**, a partir do `style.css`, com os contrastes **medidos**. Para quem usa o app e o que ele quer fazer, veja o [PRODUCT.md](PRODUCT.md). O `tests/design.test.js` confere que todo token citado aqui existe no CSS e que as regras de contraste e de movimento continuam valendo.

## 1. Identidade (o que não muda)

- **Verde** `#10362B`: texto, estrutura, painel da tela de entrada e, no escuro, o fundo.
- **Bege** `#EEE6D9`: o fundo do tema claro e o texto do escuro.
- **Vermelho** `#E53828`: ações (botões, links, aba atual) e `--sobra`, o que sobrou. Com texto branco em cima usa-se `--action`, um fio mais escuro; como texto, `--action-text`. Mensagens de sucesso e comparações positivas continuam verdes.
- **Vinho / rosa** `--danger` / `--danger-text` (não se confunde com o vermelho de ação): gastos que passaram da renda, orçamento estourado, erros.
- **Chonburi** (`--display`, serifada): só no valor que sobrou, nos títulos de página e no nome do site. Nunca em rótulo, tabela ou dado.
- **IBM Plex Sans** (`--font`): todo o resto.
- Modo **claro e escuro**: por padrão seguem o sistema (`prefers-color-scheme`), e o menu lateral tem o seletor **Aparência** (Sistema, Claro, Escuro, em `js/tema.js`). A escolha vira o atributo `data-theme` no `<html>` e fica no navegador, na chave `sobrou-tema`; um trecho no `<head>` a aplica antes de qualquer tela, para não piscar o tema errado.
- **As fontes são hospedadas no projeto** (`fonts/`, só o recorte latin; licença SIL OFL em `fonts/LICENSE.md`): o site não pede nada a servidores de fora, e `font-display: swap` evita texto invisível enquanto elas carregam.

## 2. Cor

| Papel | Token | Claro | Escuro |
|---|---|---|---|
| Marca, botão principal | `--brand` | `#10362B` | `#377E68` |
| Texto sobre a marca | `--on-brand` | `#FFFFFF` | `#FFFFFF` |
| Texto de apoio sobre a marca | `--on-brand-2` | `#EEE6D9` | `#FFFFFF` |
| Verde usado como texto | `--brand-text` | `#1F5A48` | `#7FCBB2` |
| O que sobrou | `--sobra` | `#E53828` | `#E53828` |
| Fundo de botão de ação | `--action` | `#DE3627` | `#DE3627` |
| Texto sobre a ação | `--on-action` | `#FFFFFF` | `#FFFFFF` |
| Vermelho usado como texto | `--action-text` | `#B42C1F` | `#FF9C8F` |
| Fundo da página | `--bg` | `#EEE6D9` | `#10362B` |
| Cartões e campos | `--surface` | `#FAF6EF` | `#0D2E25` |
| Camada secundária | `--soft` | `#E3D9C8` | `#21493B` |
| Divisórias decorativas | `--line` | `#D8CCB8` | `#2F5A4B` |
| Borda de campos e botões | `--field-line` | `#7D766A` | `#7F9A8F` |
| Texto | `--fg` | `#10362B` | `#EEE6D9` |
| Texto secundário | `--muted` | `#55594F` | `#B9C9BF` |
| Perigo | `--danger` | `#7E1440` | `#FF9DB8` |
| Perigo como texto | `--danger-text` | `#7E1440` | `#FF9DB8` |
| Barra que bateu a meta | `--bar` | `#10362B` | `#8FD5BD` |
| Barra abaixo da meta | `--bar-low` | `#677F75` | `#719A8C` |
| Fundo branco da logo | `--tile` | `#FFFFFF` | `#FFFFFF` |
| Película atrás de menu e diálogo | `--scrim` | `rgba(10,20,17,.5)` | igual |

**Categorias de gasto** (família do verde): `--c-alimentacao`, `--c-transporte`, `--c-lazer`, `--c-assinaturas`, `--c-estudos`, `--c-outros`, e `--c-sobra` (a mesma de `--sobra`). Elas **sempre vêm com legenda e valor em texto**, porque algumas ficam abaixo de 3:1 contra o cartão no tema claro (assinaturas 2,0:1). Nunca use a cor de categoria sozinha para transmitir informação. `--c-outros` é um **cinza quente** (`#9C8F7E` no claro, `#B3A999` no escuro) com **textura listrada** na barra da renda e na legenda, porque é o único trecho neutro e era o mais fácil de confundir com os verdes.

**Paleta de categorias validada com o validador da skill `dataviz`** (`validate_palette.js`, com as 7 cores do app). Resultado, sem maquiagem:

| Verificação | Resultado | Por quê é aceito |
|---|---|---|
| Contraste contra a superfície | aviso em 3 cores no claro (abaixo de 3:1) | Toda cor tem legenda com valor em texto |
| Faixa de luminosidade e croma mínimo | **falha** (os verdes "leem como cinza") | A paleta é **calma de propósito**: uma família de verdes em volta da sobra. É a identidade do app, e foi decidido preservá-la |
| Separação entre tons vizinhos, todos os pares | **falha** (visão comum, pior par: 7,9 no claro e 6,3 no escuro, para um piso de 15; com daltonismo, 2,7 e 3,4, envolvendo "Outros", que tem textura) | A barra ordena por valor, então qualquer par pode ficar vizinho. Compensado por: legenda na **mesma ordem** da barra, valor em texto, linha de 2 px entre os trechos e a textura em "Outros" |

Para repetir: `node validate_palette.js "#1F6F5C,#58A08C,#2D4F5E,#94BDB0,#3F8C9F,#9C8F7E,#E53828" --mode light --surface "#FAF6EF" --pairs all` (e `--mode dark` com as cores do escuro). Chegar ao piso de 15 em todos os pares exigiria uma paleta de matizes bem diferentes, o que trocaria a identidade.

**Regra:** nenhuma cor escrita direto numa regra do CSS. Tudo vem de um token (o teste confere).

### Contraste medido (WCAG 2.2)

| Par | Claro | Escuro | Mínimo |
|---|---|---|---|
| `--fg` sobre `--bg` | 10,7:1 | 10,7:1 | 4,5 |
| `--muted` sobre `--surface` | 6,7:1 | 8,5:1 | 4,5 |
| `--muted` sobre `--soft` | 5,1:1 | 5,8:1 | 4,5 |
| `--brand-text` sobre `--surface` | 7,5:1 | 7,7:1 | 4,5 |
| `--danger-text` sobre `--surface` | 9,5:1 | 7,5:1 | 4,5 |
| `--on-brand` sobre `--brand` | 13,3:1 | 4,8:1 | 4,5 |
| `--on-brand-2` sobre `--brand` | 10,7:1 | 4,8:1 | 4,5 |
| `--field-line` sobre `--bg` | 3,6:1 | 4,4:1 | 3 (componentes) |
| `--field-line` sobre `--surface` | 4,2:1 | 4,8:1 | 3 |
| `--bar` sobre `--surface` | 12,3:1 | 8,7:1 | 3 |
| `--on-action` sobre `--action` | 4,5:1 | 4,5:1 | 4,5 |
| `--action-text` sobre `--bg` | 5,1:1 | 6,6:1 | 4,5 |
| `--sobra` sobre `--bg` | 3,4:1 | 3,1:1 | 3 |
| `--bar-low` sobre `--soft` | 3,1:1 | 3,2:1 | 3 |

O teste confere 18 pares de texto (mínimo 4,5:1) e 10 pares de componentes (mínimo 3:1) nos dois temas. Antes deste sistema, a borda dos campos tinha 1,8:1 e o botão verde no escuro 2,85:1: ambos abaixo do mínimo.

## 3. Tipografia

Tamanhos fixos em px, com o corpo em 15 px (`font:var(--t-base)/1.55`).

| Token | px | Uso |
|---|---|---|
| `--t-xs` | 12 | Rótulos de gráfico |
| `--t-sm` | 13 | Dicas, tabelas compactas, rótulos das abas |
| `--t-md` | 14 | Rótulos de campo, texto secundário |
| `--t-base` | 15 | Corpo do texto, botões |
| `--t-lg` | 16 | Títulos de cartão |
| `--t-xl` | 20 | Botões de passo (− e +) |
| `--t-2xl` | 26 | Valores de destaque nos cartões |
| `--t-3xl` | 28 | Título de página (celular) |
| `--t-4xl` | 34 | Título de página (computador) |
| `--t-5xl` | 42 | Nome do site no painel da tela de entrada (computador) |

O valor que sobrou usa `clamp(44px,13vw,84px)` na Chonburi e é ajustado por script (`fitAmount`) para sempre caber em uma linha. Números usam `font-variant-numeric: tabular-nums`. Títulos usam `text-wrap: balance` e parágrafos `text-wrap: pretty`.

## 4. Espaçamento e raio

Escala de 4: `--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 20, `--s-6` 24, `--s-8` 32, `--s-10` 40.

Raios: `--r-xs` 3 (marcadores), `--r-sm` 4 (colunas), `--r-ctl` 6 (botões e campos), `--r` 8 (cartões), `--r-xl` 18 e `--r-2xl` 40 (a logo na tela de entrada).

Camadas: `--z-tabs` 30, `--z-scrim` 40, `--z-side` 50, `--z-dialog` 60. Altura da barra de abas do celular: `--tabs-h` 58.

**Regra (o teste confere):** todo `padding`, `margin` e `gap` usa a escala acima (6 e 10 px são aceitos como meio passo em ajustes finos), e todo `font-size` vem de um token `--t-*`. Só `clamp()` fluido, como o do valor que sobrou, pode ter px direto.

## 5. Movimento

**Quem manda, em ordem:** a preferência "reduzir movimento" do sistema da pessoa; o briefing do projeto; as regras de produto abaixo; e só então o gosto de quem implementa.

| Token | ms | Uso |
|---|---|---|
| `--dur-fade` | 150 | Entrada de cada tela (um desvanecer único) |
| `--dur-fast` | 160 | Hover e toque em botões, abas e links |
| `--dur-base` | 220 | Película do menu, seta dos blocos recolhíveis |
| `--dur-drawer` | 260 | Gaveta do menu lateral |
| `--dur-slow` | 320 | Barras de estudo e de orçamento |
| `--dur-reveal` | 700 | Abertura da barra da renda, ao entrar |

Curvas: `--ease-out` (saída suave, padrão) e `--ease-drawer` (a gaveta).

- **Um** momento de destaque: o valor que conta de zero até o saldo (800 ms, em JavaScript), uma vez por entrada.
- Toda tela entra com **um desvanecer de 150 ms** (`fade`), e não com cascata de cartões.
- Movimento comunica estado, nunca decora. Os gráficos da Análise não animam.
- `prefers-reduced-motion: reduce` **zera todas as transições** (regra em `*`), desliga o desvanecer e a abertura da barra da renda, e a contagem do valor também é pulada. O teste confere cada uma dessas regras.
- Toda duração vem de um token `--dur-*`: nada de "160ms" solto.

## 6. Componentes e estados

| Componente | Classe | Estados que existem hoje |
|---|---|---|
| Botão principal | `.btn` | normal, hover (só com mouse), pressionado, foco |
| Botão secundário | `.btn.alt` | idem, com borda `--field-line` |
| Botão pequeno | `.btn.sm`, `.rm` | idem; sobe para 44 px em aparelhos de toque |
| Campo de texto e seleção | `.f input`, `.f select` | normal, foco (borda e anel), somente leitura |
| Cartão | `.card` | estático; `.tip` é a variante de apoio |
| Lista | `.list` | uma linha por item, divisória fina |
| Tabela de lançamentos | `.tbl` | vira bloco por linha no celular (esconde o cabeçalho) |
| Tabela de dados | `.dtab` | mantém o cabeçalho no celular (Análise). A prévia do extrato vira uma lista de cartões no celular (sem cabeçalho; cada seletor de categoria tem `aria-label` com o número da linha) |
| Barra de progresso | `.bar` | animada ao mudar; usada no orçamento, nas horas de estudo (Início) e no progresso da meta de reserva ("Você já guardou X de Y"; cheia, com "Meta atingida", nunca passa de 100%) |
| Barra da renda | `.rbar` | um trecho por categoria; `.reveal` na entrada |
| Barras de estudo | `.col` | sólida = bateu a meta; **listrada** = abaixo da meta |
| Gráficos | `.an-svg` | SVG, sempre com tabela ou texto equivalente |
| Blocos de dois lados | `.an-split` | empilhados no celular; lado a lado a partir de 900 px (Análise: gráfico e tabela, comparação e categorias, pontos e texto) |
| Diálogo do extrato | `#extPanel`, `.ext` | `role="dialog"`, `aria-modal`, foco preso, `Esc` fecha, fundo inerte, foco volta ao título da tela |
| Cartão de observações | `.tip`, `.tip.is-warn` | `is-warn` quando há orçamento estourado ou gastos acima da renda. Mostra no máximo 2 linhas; o lembrete de backup (30 dias sem exportar) vem primeiro e **não** aciona `is-warn` |
| Seletor de categoria (extrato) | `.ext-cat` | uma lista por gasto novo na prévia; 44 px de altura, `aria-label` "Categoria da linha N"; foco com `outline` (não depende de `color-mix`) |
| Caixa "Substituir o total deste dia" | `.chk` no formulário de horas | desmarcada por padrão e desmarca sozinha depois de salvar, para não sobrescrever sem querer |
| Senha do arquivo (opcional) | `#arqSenha` no menu | campo `.f` de tipo senha, com rótulo e nota (`.side-note`); limpa depois de usado |
| Abas (celular) / links (computador) | `.tabs`, `.topnav` | normal, atual (`aria-current`), foco |
| Faixa de exemplo | `.demo-bar` | visível só na conta de exemplo |

**Desabilitado** parece desabilitado: `.btn:disabled` e `.lgc .go:disabled` ficam com metade da opacidade, sem a mão do cursor e sem o afundar do toque (antes ficavam idênticos ao botão ativo).

**Estados que ainda faltam:** *carregando* e *erro* padronizados nos botões e campos (hoje o login só desabilita o botão e mostra a mensagem); estados vazios existem, mas cada tela escreve o seu.

## 7. Acessibilidade

- **Foco:** anel de 2 px em `--brand-text` com deslocamento de 2 px (`:focus-visible`). Campos trocam a borda e ganham um anel suave.
- **Alvos de toque:** em aparelhos de toque (`pointer: coarse`), botões pequenos, passo, mês anterior/próximo e "Ocultar valores" têm 44 px. Os botões Editar/Remover **dentro da lista de lançamentos** têm 40 px, porque se repetem em toda linha. Os links soltos têm área de toque de 38 px, e as caixas de marcar têm 24 px (o mínimo do WCAG 2.5.8).
- **Nunca só cor:** barras abaixo da meta são listradas; a diferença entre meses é escrita ("a mais", "a menos"); categorias têm legenda com valor.
- **Rótulos:** todo campo tem `label`; todo botão só de ícone tem nome; títulos em ordem.
- **Gráficos:** SVG com `role="img"` e descrição, mais tabela ou texto equivalente.
- Medido em 5 larguras (320, 360, 390, 768 e 1280): **zero rolagem lateral**, zero campo sem rótulo, zero botão sem nome, zero id duplicado.

## 8. Superfícies do navegador

Caixas de marcar e botões nativos usam `accent-color` na cor da marca; o cursor de texto usa `caret-color`; a barra de rolagem usa `scrollbar-color`; a seleção de texto tem `::selection` tingida de verde; e `color-scheme` é declarado nos dois temas, para os controles nativos nascerem no tema certo.

## 8b. Aba do navegador, link compartilhado e app instalável

A aba usa o logotipo (`img/logo-1.png`) como `favicon`. O link compartilhado (WhatsApp, e-mail) mostra título, descrição e o ícone de 512 px por `og:` tags com endereço **absoluto**. Para instalar, `manifest.webmanifest` declara `theme_color` = verde da marca e `background_color` = fundo claro (os mesmos valores dos tokens `--brand` e `--bg`), ícones de 192 e 512 px "maskable" (o desenho ocupa ~62% do quadro, para o recorte circular do Android não cortá-lo) e `apple-touch-icon` de 180 px. Os dois `theme-color` do `index.html` acompanham o fundo claro e o escuro. Os PNG saem de `scripts/icones.js` a partir de `img/logo-2.png`; o de 512 é uma **ampliação** (o logotipo só existe em 300 px), nítido porque o desenho é chapado. O `test:design` confere tudo isso, inclusive que as cores do manifesto são iguais às dos tokens.

**Navegadores antigos.** Todo `color-mix()` tem antes uma linha de cor sólida (ou fica dentro de `@supports`): sem isso, em Safari anterior ao 16.2, Chrome anterior ao 111 e Firefox anterior ao 113, a barra "abaixo da meta" ficaria igual à que bateu a meta e o anel de foco sumiria. O `test:design` exige a alternativa e o `test:ui` simula o navegador antigo no Chrome real.

## 9. Como verificar

```bash
npm run test:design     # contraste, movimento, tokens e este documento em dia com o CSS
npm run test:all        # tudo, incluindo o navegador real
```

Para conferir a olho: `npm run screenshots -- <rotulo> <largura> <altura> [light|dark] exemplo`, em 360, 390, 768 e 1280 px, nos dois temas.

Para **provar** que uma mudança de CSS não alterou o que não devia, use a regressão visual: ela tira retratos de 6 telas (celular e computador, claro e escuro) e compara dois conjuntos byte a byte. Uma refatoração tem de dar 100% iguais; uma mudança de design mostra exatamente quais telas mudaram.

```bash
npm run visual -- capturar antes       # antes de mexer
npm run visual -- capturar depois      # depois
npm run visual -- comparar antes depois
```

As capturas usam as fontes do próprio projeto, então são iguais ao que a pessoa vê. **Limite conhecido:** a Análise no computador (em um tema ou em outro) às vezes oscila sozinha, sem nenhuma mudança de código. Uma diferença isolada nessa tela deve ser confirmada recapturando; várias telas diferentes ao mesmo tempo indicam mudança real.

## 10. Dívida visual conhecida

O que este sistema **ainda não** resolve, e para onde vai:

- **Finanças no celular** ainda tem cerca de 4.800 px com 22 lançamentos (eram 6.100 antes de os lançamentos ganharem valor e botões lado a lado). O que mais pesa são os próprios lançamentos (~85 px cada) e o cartão do orçamento. Só dá para encolher mais com um controle novo (por exemplo, recolher a lista), o que pede texto novo, fora do escopo "só o visual".
- **Cartões do Início:** ganharam ritmo e o cartão de observações muda quando há aviso, mas os três cartões ainda têm o mesmo peso visual.
- **Faixa de exemplo:** fica fixa no topo no computador; no celular rola junto, porque fixa ocuparia uns 16% da tela.
- **Paleta de categorias:** continua abaixo do piso do validador nos pares de tons vizinhos (ver a seção 2). É uma decisão de identidade, compensada por legenda, valor em texto, separador e textura, e não uma correção que falte.
- **Prévia do extrato:** no celular cada linha é um cartão (6 colunas não cabiam: o seletor de categoria ficava cortado), sem rolagem lateral em 390 e 320 px; o quadro rola só na vertical.
- **Estados carregando e erro** padronizados.
