# Especificação — Tela de cadastro e listagem de leads

> **Status:** versão 3, **aprovada**. As decisões P1–P17 (rodada 1) e Q1–Q9 (rodada 2, ver §12)
> foram aprovadas pelo responsável. Nada foi implementado ainda.
> **Data:** 26/11/2026.
> **Fontes lidas:**
> - `Teste_Semana2_web.pdf` (desafio);
> - `README.md` da RabbITech API (cópia do `rabbitech-api/README.md`);
> - `Manual de Marca - RabbITech.pdf`, usado só para cores e tipografia;
> - instruções do responsável.
>
> Os arquivos `src/` e `data/` da API **não foram abertos**.

---

## 1. Visão geral

Página única de um sistema interno de gestão de clientes. A tela:

- lista leads da API local, com paginação e filtro por status aplicados **no servidor**;
- permite cadastrar um lead em um painel lateral, com validação dos campos;
- se comporta bem quando a API demora (300–800 ms) ou falha (cerca de 10% das chamadas a `/leads`).

**Público:** time interno. Não há login, outras telas nem rotas.

**Fora do escopo:**

- edição e exclusão de leads (a API não tem essas rotas);
- autenticação;
- indicadores, gráficos e dashboards.

---

## 2. Contrato da API (somente o que o README documenta)

A base é `http://localhost:3001`. A API é executada **externamente** pelo responsável, em outro
terminal.

| Rota | Uso no frontend | Observações |
|---|---|---|
| `GET /leads?page&limit&status` | Listagem | `limit=10` é fixo. `status` aceita `Novo`, `Em contato` ou `Convertido`; quando omitido, lista todos. Status desconhecido devolve 400. |
| `POST /leads` | Cadastro | Corpo: `nome`, `email`, `telefone` e `origem`. O `status` é omitido e o servidor assume `Novo`. Responde 201 `{ data: Lead }` ou 400 `INVALID_INPUT`. |
| `GET /health` | Não é usada pela tela | Só para diagnóstico manual. |

**Envelopes:**

- Sucesso: `{ "data": T }`.
- Erro (400/404/413/500): `{ "error": { "code", "message" } }`.
- Códigos de erro: `INVALID_INPUT`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE`, `NOT_FOUND` e
  `INTERNAL_ERROR`.

**Fatos observados pelo responsável em chamadas HTTP:**

- o filtro aceita um status por vez;
- valor com vírgula devolve 400;
- quando o parâmetro se repete, só vale o primeiro;
- sem `status`, a API lista todos;
- nesta API, um 500 no `POST /leads` acontece **antes** da gravação (ver §8.3). **Verificado pelo
  responsável:** fez vários `POST` até ocorrer um 500 e conferiu, na lista e no total de leads, que
  o lead não foi criado.

**Comportamentos da API que a tela precisa respeitar:**

- latência de 300–800 ms e falha 500 em cerca de 10% das chamadas a `/leads`, **incluindo o POST**;
- leads criados ficam só em memória;
- a ordenação, do mais recente para o mais antigo, é feita pelo servidor.

### 2.1 Isolamento da API (decisão registrada)

- A API **nunca** é alterada, iniciada, empacotada ou incorporada ao frontend.
- O frontend não lê `rabbitech-api/src` nem `rabbitech-api/data`. A única referência é o README,
  copiado para `docs/api/README.md` (P15).
- A comunicação é **só por HTTP**. A aplicação não usa mock, fixture nem dado local.
  - O `fetch` é simulado **exclusivamente** nos testes automatizados (§10).
- A URL base vem de `VITE_API_URL`, com padrão `http://localhost:3001`.
- **CORS (P6) — resultado:**
  - Testado em 26/11/2026, por HTTP, com a API no modo padrão e o cabeçalho
    `Origin: http://localhost:5173`.

    | Chamada | Status | Cabeçalhos CORS |
    |---|---|---|
    | `GET /health` | 200 | `Access-Control-Allow-Origin: *` |
    | `GET /leads?page=1&limit=10` | 200 | `Access-Control-Allow-Origin: *` |
    | `OPTIONS /leads` (preflight de POST com `Content-Type: application/json`) | 204 | `Allow-Origin: *`, `Allow-Methods: GET, POST, OPTIONS`, `Allow-Headers: Content-Type`, `Max-Age: 86400` |

  - **Decisão:** o frontend chama `http://localhost:3001` **diretamente**. O proxy do Vite **não é
    necessário** e não foi configurado.
  - **Confirmado no navegador (Etapa 3):** com a página servida pelo Vite em
    `http://localhost:5173`, o WebKit (motor do Safari) fez `fetch` para
    `http://localhost:3001/leads?page=1&limit=10` e recebeu 200 em 6 de 6 chamadas, sem bloqueio de
    CORS. A tabela foi preenchida com os dados reais.

---

## 3. Stack e ambiente

| Item | Versão | Observação |
|---|---|---|
| Node | **22.23.5 LTS** (instalado via Homebrew, `/opt/homebrew/bin/node`) | npm 10.9.9. Atende o Vite 8 (`^20.19.0 \|\| >=22.12.0`) e o jsdom 31 (`^22.22.2`). O projeto declara `engines.node` e um `.nvmrc` com `22`. |
| React / React DOM | **19.3.1** | — |
| Vite | **8.4.0**, via `create-vite` 9.4.0 com o template `react-ts` | — |
| TypeScript | **7.0.2** (`~7.0.2`, fixada pelo template) | `"strict": true` declarado explicitamente em `tsconfig.app.json` e `tsconfig.node.json`. Confirmado com `tsc --showConfig`. |
| Linter | **oxlint 1.95** (o do template, mantido conforme P10) | O `create-vite` 9.4 trocou o ESLint pelo oxlint. A configuração do template (`.oxlintrc.json`) foi mantida sem alterações (ver nota abaixo). |
| Estilos | **CSS puro com CSS Modules** (P1, P4), sem biblioteca de UI | — |

**Nota sobre o linter.** A especificação previa "manter o ESLint do template" (P10), mas o template
atual entrega o **oxlint**. Foi mantido o linter que o template fornece, que é a intenção da P10.

- A configuração do template ativa `react/rules-of-hooks`, mas **não** ativa a regra
  `react/exhaustive-deps`, que confere as dependências do `useEffect`.
- Essa regra existe no oxlint e só exige uma linha no `.oxlintrc.json`, sem dependência nova.
- **Decisão (aprovada na Etapa 2):** `react/exhaustive-deps` ativada como `error`. É o único
  desvio da configuração original do template.

**Testes** (P17, somente `devDependencies`, versões de 26/11/2026):

| Pacote | Versão | Para quê |
|---|---|---|
| `vitest` | 5.1.x | runner integrado ao Vite. Reaproveita o `vite.config.ts` e o TS sem configuração extra. |
| `@testing-library/react` | 16.3.x | renderiza componentes e hooks (`renderHook`) do jeito que o usuário interage. Suporta React 19. |
| `@testing-library/dom` | 10.4.x | peer obrigatória da anterior. |
| `jsdom` | 31.x | ambiente de DOM para o Vitest. |
| `@testing-library/user-event` | 14.6.x | simula digitação e cliques realistas (aprovado em Q8) |
| `@testing-library/jest-dom` | 8.x | asserções como `toBeInTheDocument` e `toHaveValue` (aprovado em Q8) |

O README justifica **cada** dependência de teste individualmente (Q8).

Nenhuma outra biblioteca de runtime (estado, requisições, formulários, rotas, componentes, datas,
fontes) será adicionada sem aprovação.

---

## 4. Identidade visual (`Manual de Marca - RabbITech.pdf`)

Na implementação inicial, foram usadas apenas cores e tipografia, sem copiar logotipo ou
imagens. Na reformulação visual de 27/11/2026, o responsável solicitou expressamente o uso
do símbolo e da marca-d'água. Essa decisão visual substitui a restrição inicial: dois símbolos
oficiais, com transparência, passam a integrar `src/assets/brand/`. O PDF continua no `.gitignore`.
As demais decisões históricas abaixo são mantidas como registro. A descrição atual dos temas,
estilos e verificações está em [Registro de alterações visuais](Registro_alteracoes_visuais_RabbITech.docx).

### 4.1 Paleta extraída

| Nome no manual | Hex | Contraste com branco |
|---|---|---|
| Azul acinzentado | `#0a0b13` | 19,6:1 |
| Azul apagado (escuro) | `#404850` | 9,3:1 |
| Azul apagado (claro) | `#8d99a8` | **2,9:1**: não serve para texto sobre fundo claro |
| Cinza claro | `#d9d9d9` | `#0a0b13` sobre ele: 13,9:1 |

O manual aplica essas cores sobre fundos escuros, com estética "tech": linhas de circuito e
recortes chanfrados. É uma paleta **monocromática**, sem cores de sucesso, erro, aviso nem cores
distintas para os status (ver Q2).

Tom de voz pedido pelo manual: profissional, claro, objetivo e acessível, sem informalidade nem
excesso de termos técnicos. Os textos da interface seguem esse tom.

### 4.2 Tipografia identificada e licenças

| Fonte do manual | Uso no manual | Licença | Pode ser usada? |
|---|---|---|---|
| **Prachason Neue** | "exclusivamente para a escrita do nome e em apresentações" | comercial (vendida pela MyFonts; a única versão gratuita encontrada é demo de uso pessoal) | Não. Também não é necessária, porque a tela não escreve o nome da marca (ver Q4). |
| **Agrandir** (Pangram Pangram) | títulos, cabeçalhos e subtítulos, em negrito, regular e médio | gratuita **só para uso pessoal**. Uso comercial, web e app exige licença paga. | Não, sem licença. |
| Texto corrido | não especificado (as legendas do manual parecem usar uma sans geométrica) | — | — |

**Decisão (Q1):**

- Archivo e Inter, em arquivos `.woff2` versionados em `src/assets/fonts/<fonte>/`.
- Cada pasta tem o `OFL.txt` da sua fonte, baixado de `github.com/google/fonts` (`ofl/archivo` e
  `ofl/inter`). São dois arquivos porque cada fonte tem o próprio aviso de copyright.
- Não há dependência npm nem requisição externa em tempo de execução.
- **Origem dos `.woff2`:**
  - O repositório `google/fonts` só publica os TTF variáveis: 658 KB (Archivo) e 876 KB (Inter).
  - Para não instalar ferramenta de conversão, foram usados os `.woff2` que o próprio serviço do
    Google Fonts gera a partir desses TTFs (`fonts.gstatic.com`).
  - Só o subconjunto **latin**, que cobre o português: Archivo com peso 400–700 e largura 100–125%
    (90 KB); Inter com peso 400–700 (73 KB).

Alternativas livres (licença SIL OFL) consideradas:

- **Títulos:** **Archivo**, uma grotesca com eixo de largura. A variante *SemiExpanded/Expanded*
  em 500/700 lembra a forma larga e geométrica da Agrandir.
- **Texto e tabela:** **Inter**, muito legível em interfaces densas e com algarismos tabulares
  (`font-variant-numeric: tabular-nums`) para telefone e data.
- **Alternativa mínima:** pilha de fontes do sistema (`system-ui, -apple-system, "Segoe UI",
  Roboto, sans-serif`). Não precisa de arquivo nem de requisição.

### 4.3 Aplicação das cores (proposta, ver Q2 e Q3)

Proposta de **tema claro na área de dados e faixa escura da marca no cabeçalho**. O motivo: tabelas
densas são mais legíveis em fundo claro, e o escuro da marca fica no cabeçalho, mantendo a
identidade.

| Token | Valor | Aplicação |
|---|---|---|
| `--color-brand-ink` | `#0a0b13` | cabeçalho da página (fundo), texto principal, botão primário (fundo), foco |
| `--color-brand-slate` | `#404850` | texto secundário, cabeçalho da tabela, ícones, botão secundário (borda/texto) |
| `--color-brand-mist` | `#8d99a8` | **somente** detalhes não textuais (bordas de destaque, divisores no cabeçalho escuro) e texto sobre o fundo escuro (6,8:1) |
| `--color-brand-silver` | `#d9d9d9` | bordas, separadores de linha, trilho da paginação, texto sobre o cabeçalho escuro |
| `--color-surface` | `#ffffff` | tabela, painel |
| `--color-page` | `#f4f5f6` (derivado neutro) | fundo da página |
| `--color-danger` / `-bg` | `#b42318` / `#fdecea` (5,8:1) | **fora do manual (Q2)**: erros de campo e de API |
| `--color-success` / `-bg` | `#1e6b47` / `#e7f4ee` (5,7:1) | **fora do manual (Q2)**: mensagem de cadastro concluído |
| `--color-warning` / `-bg` | `#7a4d00` / `#fdf3dc` (6,6:1) | **fora do manual (Q2)**: aviso de dados desatualizados |

As cores de feedback (danger, success, warning) foram **aprovadas em Q2**.

**Badges de status (Q2, aprovado).** Usam só os tons da marca. O **texto do status fica sempre
visível**: a cor nunca carrega o significado sozinha.

- **Novo:** contorno `#404850`, fundo branco.
- **Em contato:** fundo `#d9d9d9`, texto `#0a0b13`.
- **Convertido:** fundo `#404850`, texto branco.

A alternativa com cores semânticas (azul, âmbar, verde), fora do manual, foi descartada.

Elementos gráficos do manual (linhas de circuito e chanfros): **não** serão reproduzidos. No máximo,
um canto chanfrado sutil via `clip-path` no cabeçalho, sujeito a aprovação. O padrão é não usar.

---

## 5. Interface

### 5.1 Organização da tela

```
┌───────────────────────────────────────────────────────────────────────┐
│ ████ Gestão de clientes (faixa #0a0b13, texto #d9d9d9)                 │  cabeçalho da marca
├───────────────────────────────────────────────────────────────────────┤
│ Leads                                              [ + Novo lead ]    │  título (Archivo 700)
│ 42 leads                                                               │  total = `total` da API
│                                                                        │
│ Status  [ Todos | Novo | Em contato | Convertido ]   ◌ Carregando…     │  filtro + indicador
│ ┌ faixa de aviso (só em falha, §7.4) ─────────────────────────────────┐│
│ ┌──────────────────────────────────────────────────────────────────┐  │
│ │ Nome │ E-mail │ Telefone │ Origem │ Status │ Criado em          │  │  tabela (fundo branco)
│ │ … 10 linhas …                                                     │  │
│ └──────────────────────────────────────────────────────────────────┘  │
│ Mostrando 1–10 de 42           ‹ Anterior  1 2 3 4 5  Próxima ›        │  paginação
└───────────────────────────────────────────────────────────────────────┘
```

**Hierarquia e espaçamento:**

- Escala de 4/8/12/16/24/32/48 px. O conteúdo fica centralizado, com largura máxima de cerca de
  1200 px e respiro lateral de 24 px (16 px no mobile).
- O título (Archivo 700, cerca de 28 px) é o elemento dominante. O total vem logo abaixo, em
  `#404850` e 14–16 px.
- O botão "+ Novo lead" (decidido na aprovação da Etapa 7; ver §15) é o **único** elemento preenchido em `#0a0b13` na área de conteúdo.

**Filtro:**

- Controle segmentado (`role="radiogroup"` com rádios estilizados, escolha única, navegável por
  setas).
- A opção ativa fica preenchida em `#0a0b13` com texto branco. As inativas têm borda `#d9d9d9`.

**Tabela:**

- Fundo branco, borda `#d9d9d9` e raio de 8 px.
- Cabeçalho em `#f4f5f6` com texto `#404850`, 12–13 px, peso 600.
- Linhas de cerca de 48 px, com separador `#d9d9d9` e realce suave no hover.
- Telefone e data com algarismos tabulares. Data no formato `dd/mm/aaaa hh:mm` via
  `Intl.DateTimeFormat('pt-BR')` no fuso do navegador (P7).

**Paginação:**

- Botões Anterior/Próxima e números de página.
- A página atual fica preenchida em `#0a0b13` e tem `aria-current="page"`.
- Anterior e Próxima ficam desabilitadas nos limites.
- O texto "Mostrando X–Y de Z" usa os valores da API.

### 5.2 Estados visuais da listagem

| Estado | Visual |
|---|---|
| Carregando inicial | linhas *skeleton* (barras cinza animadas, ou estáticas com `prefers-reduced-motion`) |
| Carregando com dados | spinner pequeno + "Carregando…" ao lado do filtro (`aria-live="polite"`). A tabela fica a ~70% de opacidade com `aria-busy="true"`. **As linhas anteriores permanecem.** |
| Vazio | dentro da tabela, em tom neutro e sem ícone de alerta: "Nenhum lead com status *Convertido*." |
| Erro sem dados | bloco no lugar da tabela, no tom `danger`, com mensagem e "Tentar de novo" |
| Erro com dados anteriores | proposta aprovada (P8), descrita na §7.4 |

### 5.3 Painel de cadastro

- Usa `<dialog>` nativo aberto com `showModal()`, que **sobrepõe** a página.
  - Entra pela direita (`translateX`, cerca de 200 ms, desligado com `prefers-reduced-motion`).
  - Largura de 440 px no desktop e 100% abaixo de 768 px.
- `::backdrop` com `rgba(10, 11, 19, .45)` e `backdrop-filter: blur(4px)`. A tabela **não** é
  empurrada nem redimensionada.
- Cabeçalho: título "Novo lead" (Archivo 700) e botão X (`aria-label="Fechar"`).
- Corpo, um campo por linha, cada um com rótulo visível e erro **logo abaixo do campo**:
  - texto `danger` + ícone;
  - `aria-invalid` + `aria-describedby`.
- Campos: Nome, E-mail, Telefone (`type="tel"`, com máscara automática; P12 revista, ver §8.1) e Origem (grupo de
  rádio com Site, Indicação e Evento, sem nenhum pré-selecionado).
- Erro do servidor: faixa no topo do formulário, em `role="alert"`.
- Rodapé fixo: [Cancelar] secundário e [Cadastrar] primário.
- Durante o envio, o botão mostra um spinner + "Cadastrando…" e fica `disabled`.
- **Sucesso:** a área do formulário é substituída por uma mensagem em `role="status"`, no tom
  `success`: "Lead *Fulano* cadastrado com status **Novo**." Ela fica visível por
  `SUCCESS_MESSAGE_MS` antes de o painel fechar (P13).

### 5.4 Responsividade

- **≥ 1024 px:** layout completo.
- **768–1023 px:** nenhuma coluna é ocultada. A tabela ganha rolagem horizontal dentro do próprio
  contêiner e a página nunca rola na horizontal.
- **< 768 px:**
  - o painel ocupa 100% da largura;
  - o título e o botão "+ Novo lead" se empilham;
  - o filtro pode rolar na horizontal;
  - a paginação mostra só Anterior / "Página X de Y" / Próxima.

---

## 6. Arquitetura e estrutura de pastas (definitiva)

```
/                                   raiz do repositório git (P15)
├── .gitignore                      node_modules, dist, desafio.zip, Teste_Semana2_web.pdf, "Manual de Marca - RabbITech.pdf"
├── .nvmrc                          22
├── README.md                       README do projeto (ver Q5)
├── docs/
│   ├── especificacao.md            este documento
│   ├── uso-de-ia.md                sugestões recusadas/corrigidas e uso de IA
│   └── api/README.md               cópia fiel do README da RabbITech API
├── index.html
├── package.json                    scripts dev/build/lint/test; engines.node
├── vite.config.ts                  plugin React + bloco `test` do Vitest (jsdom, setup)
├── tsconfig*.json                  do template
└── src/
    ├── main.tsx                    ponto de entrada
    ├── App.tsx / App.module.css    compõe a página: liga listagem, painel e recarga pós-cadastro
    ├── App.test.tsx                testes de concorrência pela tela: fora de ordem (a) e debounce (b)
    ├── config.ts                   API_BASE_URL, PAGE_SIZE=10, FILTER_DEBOUNCE_MS=300, SUCCESS_MESSAGE_MS=1200
    ├── types/
    │   └── lead.ts                 Lead, LeadStatus, LeadOrigem, NewLead, StatusFilter, envelopes, LeadsPage
    ├── services/
    │   └── leadsApi.ts             listLeads(), createLead(), ApiError, NetworkError
    ├── hooks/
    │   ├── useLeadsQuery.ts        consulta, debounce, flag de ignorar, estados, dados exibidos × selecionados
    │   └── useLeadForm.ts          valores, erros, tentativa de envio, isSubmitting, sucesso, "tem dados"
    ├── utils/
    │   ├── validation.ts           validateLead(): obrigatórios + regra de e-mail (P1b)
    │   ├── validation.test.ts
│   ├── phone.ts                formatPhone() e phoneDigits(): máscara do telefone (P12 revista)
│   ├── phone.test.ts
    │   └── format.ts               formatDateTime() com Intl
    ├── components/
    │   ├── LeadsTable.tsx / .module.css     tabela apresentacional (linhas, skeleton, vazio, desatualizada)
    │   ├── StatusFilter.tsx / .module.css   radiogroup de escolha única (selecionado × exibido)
    │   ├── Pagination.tsx / .module.css
    │   ├── ListNotice.tsx / .module.css     faixa de erro/dados desatualizados + "Tentar de novo"
    │   ├── SidePanel.tsx / .module.css      <dialog> lateral genérico: abrir, fechar, foco, Esc, clique fora
    │   ├── ConfirmDialog.tsx / .module.css  confirmação Sim/Não de descarte (Q3)
    │   ├── LeadForm.tsx / .module.css       campos, erros por campo, erro do servidor, mensagem de sucesso
    │   └── LeadForm.test.tsx                validação na UI, 400, 500, preservação dos campos
    ├── env.d.ts                    tipagem de import.meta.env (VITE_API_URL)
    ├── assets/fonts/               archivo/ e inter/: .woff2 + OFL.txt de cada fonte (Q1)
    ├── styles/
    │   └── global.css              tokens (:root), reset leve, @font-face, foco visível
    └── test/
        └── setup.ts                jest-dom, limpeza de mocks, substituto mínimo de <dialog> só se o jsdom não suportar (Q7)
```

**Responsabilidades:**

- **services:** o único lugar que conhece URL, `fetch`, `response.ok` e os envelopes.
- **hooks:** lógica de negócio e estado (listagem e formulário).
- **utils:** funções puras e testáveis.
- **components:** apresentação. Recebem *props* e emitem eventos, sem chamar a API diretamente.
  `SidePanel` e `ConfirmDialog` são genéricos e reutilizáveis.
- **CSS Modules:** o arquivo de estilo fica ao lado do componente. Os componentes ficam lado a lado
  em `components/`, sem uma pasta por componente, o que é proporcional a ~7 componentes.

**Tipos principais:**

```ts
type LeadStatus = 'Novo' | 'Em contato' | 'Convertido';
type LeadOrigem = 'Site' | 'Indicação' | 'Evento';
interface Lead { id: string; nome: string; email: string; telefone: string;
                 origem: LeadOrigem; status: LeadStatus; criadoEm: string }
type NewLead = Pick<Lead, 'nome' | 'email' | 'telefone' | 'origem'>;
type StatusFilter = LeadStatus | 'Todos';            // 'Todos' => omite `status`
interface ApiSuccess<T> { data: T }
type ApiErrorCode = 'INVALID_INPUT' | 'INVALID_JSON' | 'PAYLOAD_TOO_LARGE' | 'NOT_FOUND' | 'INTERNAL_ERROR';
interface ApiErrorBody { error: { code: ApiErrorCode; message: string } }
interface LeadsPage { items: Lead[]; page: number; limit: number; total: number; totalPages: number }
```

---

## 7. Listagem: regras de comportamento

### 7.1 Parâmetros da consulta

Estado único: `{ status: StatusFilter, page: number, reloadKey: number, debounce: boolean }`.

| Ação | Novo estado | Debounce |
|---|---|---|
| Trocar o filtro | `status = novo`, `page = 1`, `debounce = true` — **numa única atualização de estado** (nunca sai `status` novo com página antiga) | sim, `FILTER_DEBOUNCE_MS` = **300 ms** (calibrado na Etapa 4, ver `docs/uso-de-ia.md`) |
| Trocar a página | `page = n`, `debounce = false` | não |
| "Tentar de novo" | `reloadKey + 1`, mesmos `status` e `page` | não |
| Cadastro concluído (após fechar o painel) | `page = 1`, `reloadKey + 1`, **filtro mantido** (P5) | não |

- `'Todos'` gera `GET /leads?page=N&limit=10`, sem `status`.
- Clicar no filtro ou na página que já estão selecionados não gera consulta.
- Enquanto o filtro selecionado difere do exibido, a paginação fica desabilitada, porque o total de
  páginas na tela é do outro filtro.
- Nunca há filtragem ou contagem local. O total exibido é o `total` da resposta aceita.

### 7.2 Concorrência: flag de ignorar com invalidação imediata

Restrições obrigatórias: a flag de ignorar fica na *cleanup* do `useEffect`; **sem
`AbortController`**; **sem biblioteca**.

Um único `useEffect` depende do objeto de consulta:

```
effect(consulta):
  let ignore = false
  const timer = setTimeout(executar, consulta.debounce ? FILTER_DEBOUNCE_MS : 0)
  async executar():
    try   { const pagina = await listLeads(consulta); if (!ignore) aceitarSucesso(chave, consulta, pagina) }
    catch (e)                                       { if (!ignore) aceitarErro(chave, consulta, e) }
  cleanup: ignore = true; clearTimeout(timer)
```

- **A invalidação é imediata.** O clique altera a consulta no mesmo instante, e isso executa a
  *cleanup* do efeito anterior, que marca `ignore = true`. Nenhuma resposta iniciada antes pode
  gravar estado durante a janela de debounce.
- **O debounce só decide quando a requisição sai** (o atraso do `setTimeout`). Cada clique dentro
  da janela cancela o timer anterior (a requisição nem sai) e reinicia a contagem. Assim, sai uma
  única requisição após a última alteração.
- A paginação e o "Tentar de novo" usam atraso 0, ou seja, disparam imediatamente.
- **O carregando é derivado:** `isLoading = ultimoAceito.chave !== chaveAtual`, com
  `chave = status|page|reloadKey`.
  - O indicador aparece no mesmo render do clique, antes do debounce terminar.
  - Só a resposta da consulta atual o desliga.
  - Respostas invalidadas não gravam **nenhum** estado: dados, erro, loading, nada.
- **Trade-off:** a requisição descartada continua na rede até terminar. Só o resultado dela é
  ignorado. O `AbortController` foi excluído por decisão, em favor de um mecanismo local e simples.
  Em desenvolvimento, o `StrictMode` gera uma requisição extra descartada pelo mesmo mecanismo.

### 7.3 Estados

| Estado | Condição |
|---|---|
| Carregando inicial | nenhum resultado aceito ainda |
| Normal | último aceito = sucesso da consulta atual, com itens |
| Carregando | consulta atual sem resultado aceito. Os dados anteriores são mantidos. |
| Vazio | sucesso da consulta atual com `items = []` (nunca por falha) |
| Erro com dados | consulta atual falhou e existem dados de uma consulta anterior |
| Erro sem dados | falha sem nenhum dado aceito até então |

### 7.4 Falha com dados antigos (P8 aprovada)

O hook mantém separados:

- **`exibidos`**: dados + filtro + página do último sucesso aceito;
- **`selecionados`**: filtro + página atuais.

Se a última consulta falhar, os dados exibidos permanecem, mesmo que consultas intermediárias
invalidadas tenham tido sucesso. Nesse caso:

1. **Faixa de aviso** (`warning`, `role="alert"`):
   > **Não foi possível carregar os leads com status "Convertido".** Os dados abaixo são de
   > **Todos — página 2** e podem estar desatualizados. **[Tentar de novo]**
2. **Tabela marcada como desatualizada:** opacidade de cerca de 60%, borda lateral `warning` e
   `<caption>` com "Exibindo: Todos — página 2".
3. **Filtro com dois estados:**
   - a opção selecionada fica com contorno tracejado e o ícone ⚠;
   - a opção exibida ganha a marcação "exibindo".
4. O total e o texto "Mostrando X–Y de Z" passam a citar o filtro exibido: "42 leads (Todos)".
5. Se o selecionado for igual ao exibido, a faixa mostra apenas "Falha ao atualizar. [Tentar de
   novo]".
6. "Tentar de novo" repete a consulta **selecionada**.
7. **Implementado na Etapa 5:**
   - Durante a nova tentativa, a faixa continua na tela e o botão vira "Tentando…" com
     `aria-disabled="true"` (e não `disabled`). Assim, o foco do teclado não se perde.
   - Se a nova tentativa dá certo, a faixa, a legenda "Exibindo…", a marca "exibindo" e o ⚠
     somem juntos. Se falha, a faixa volta ao estado normal.
   - A faixa usa `role="alert"`.
   - Testado com falha real (500 proposital) da API no modo padrão.

---

## 8. Cadastro: regras de comportamento

### 8.1 Validação (P1b, P11, P12)

`validateLead(values): Partial<Record<keyof NewLead, string>>` é uma função pura em
`utils/validation.ts`.

- **Todos os campos são obrigatórios.** O valor passa por `trim()`, então só espaços contam como
  vazio. As mensagens aparecem **no próprio campo**.
- **Regra do e-mail** (permissiva):
  - sem nenhum espaço;
  - exatamente um `@`;
  - texto antes do `@`;
  - domínio, depois do `@`, contendo ao menos um ponto.

  A implementação é feita com checagens explícitas, sem regex opaca. A API é a validação
  definitiva.
- **Telefone** (P12, **revista pelo responsável na Etapa 8**; a versão original era "só
  obrigatório, sem máscara"):
  - **máscara automática, sem biblioteca:** `formatPhone()` em `utils/phone.ts`, função pura. Remove
    o que não é dígito, limita a 11 dígitos e formata `(DD) 9999-9999` (10 dígitos) ou
    `(DD) 99999-9999` (11 dígitos);
  - o campo formata **enquanto a pessoa digita** (e também ao colar);
  - a validação exige **10 ou 11 dígitos**. Vazio: "Informe o telefone."; incompleto: "Informe um
    telefone válido, como (42) 99999-9999.";
  - o `POST` envia o **texto formatado**, por exemplo `(42) 99999-9999`;
  - **limitação conhecida:** ao editar no meio do número, o cursor pula para o fim, porque o React
    reescreve o valor do campo. Apagar um caractere da máscara (parêntese, espaço ou hífen) também
    não tem efeito, porque a máscara o recoloca.
- **Origem:** obrigatória, entre `Site`, `Indicação` e `Evento`.
- **Momento:**
  - a validação roda no primeiro envio;
  - a partir daí, passa a rodar em tempo real a cada alteração;
  - o foco vai para o primeiro campo inválido quando o envio é barrado.
- Os valores são enviados já com `trim()`.

### 8.2 Envio e sucesso (P13)

- **Durante o envio:**
  - o botão "Cadastrar" fica `disabled` com spinner;
  - a guarda `isSubmitting` impede envios duplicados, inclusive por Enter repetido;
  - o painel **não fecha** por X, Cancelar, Esc ou clique fora.
- **No 201:**
  1. Mostra a mensagem de sucesso **dentro do painel**: "Lead *Nome* cadastrado com status Novo."
  2. Mantém essa mensagem por `SUCCESS_MESSAGE_MS` (1200 ms, constante nomeada, dentro de 1–1,5 s).
     Durante esse intervalo o painel também não fecha (Q3b).
  3. Depois fecha o painel, limpa o formulário e devolve o foco ao botão "+ Novo lead".
  4. Recarrega a listagem na página 1, **mantendo o filtro** (P5). O filtro nunca muda para "Novo"
     automaticamente.

### 8.3 Erros (P16)

| Situação | Mensagem | "Tentar de novo" | Campos |
|---|---|---|---|
| 400 | `error.message` **exatamente como veio** do servidor (por exemplo, e-mail já existente) | não. O usuário corrige e reenvia. | preservados |
| 500 (ou outro status ≥ 500) | fixa do frontend: "Não foi possível concluir o cadastro agora. Seus dados continuam preenchidos — tente novamente." | sim, reenvia os mesmos dados | preservados |
| Falha de rede (`fetch` rejeita) | fixa do frontend: "Não foi possível se comunicar com o servidor no momento. Seus dados continuam preenchidos — tente novamente em instantes." | sim | preservados |
| Outro status 4xx inesperado ou corpo fora do contrato | usa `error.message` se existir; senão, a mensagem genérica | sim | preservados |

As mensagens fixas foram aprovadas em Q9 com estas condições:

- estar em português;
- **não culpar o usuário** (por isso não sugerem "verifique sua conexão");
- orientar a tentar novamente.

**Limitação conhecida (vai para o README):**

- Repetir um cadastro após um 500 pode, **em tese**, gerar duplicidade se um servidor gravar os
  dados antes de responder com erro.
- **Nesta API específica**, o responsável verificou que a falha acontece antes da gravação: fez
  vários `POST` até ocorrer um 500 e conferiu, na lista e no total de leads, que o lead não foi
  criado.
- Essa observação **não** é generalizada para outros servidores.

**Outra limitação observada pelo responsável** (não faz parte da verificação do 500):

- A máscara aceita DDD inexistente (por exemplo `(00)`), e o e-mail permissivo do front aceita
  erros de digitação como `gmai.com`; a API é a validadora final.
- A API recusa e-mail repetido (400), mas **aceita** cadastrar clientes diferentes com o **mesmo
  telefone**. O frontend não verifica telefone duplicado: a regra de unicidade é da API, e nenhum
  código foi alterado por causa disso.

### 8.4 Fechamento do painel (P2, P14)

- **Formas de fechar:** botão X, Cancelar, tecla Esc e **clique fora** (no `::backdrop`).
- **"Tem dados digitados"** (Q3c): algum campo de texto não está vazio após o `trim()`, ou uma
  origem foi selecionada.
- **Com dados digitados:** qualquer tentativa de fechar abre a confirmação "Descartar as
  informações digitadas?" [Não] [Sim].
  - "Sim" limpa e fecha.
  - "Não" ou Esc volta ao painel com os dados intactos.
- **Sem dados digitados:** fecha direto e limpa.
- **Durante o envio e durante a mensagem de sucesso:** nenhuma tentativa de fechar tem efeito.
- **Detalhe técnico do Esc:**
  - O Esc é tratado no `keydown` do `<dialog>`, com `preventDefault()`, e passa pela mesma função
    `requestClose()`.
  - Isso evita uma armadilha do Chrome: o evento `cancel` do `<dialog>` deixa de ser cancelável
    quando o Esc é pressionado repetidamente sem outra interação, e o diálogo fecharia sem
    confirmação.
- **Detalhe técnico do clique fora:**
  - Detectado quando o alvo do clique é o próprio `<dialog>` (a área do backdrop) e não o conteúdo.
  - O conteúdo ocupa um contêiner interno com `padding: 0` no `<dialog>`.

### 8.5 Acessibilidade do painel

- `role="dialog"`, `aria-modal="true"` e `aria-labelledby` apontando para o título.
  - Mesmo sendo implícitos no `<dialog>` modal, ficam declarados como pedido.
- **Foco:**
  - ao abrir, vai para o campo Nome;
  - o Tab é cíclico dentro do painel (o tratamento do primeiro e do último focável complementa o
    `showModal()`, para o foco não sair para a barra do navegador);
  - **diferença observada (teste à mão do responsável, Safari):** o Tab normal só passa por campos
    de texto e pela barra de endereço, porque o Safari pula botões por padrão; para chegar aos
    botões é preciso Option+Tab. Registrada como diferença documentada, sem mudança de código
    (§13.4);
  - ao fechar, volta ao botão "+ Novo lead".
- **Fundo inerte:** feito nativamente pelo `showModal()`. Não há clique nem foco nos elementos da
  página.
- **Confirmação de descarte:**
  - usa um segundo `<dialog>` modal, com `role="alertdialog"`, por cima do painel;
  - o foco inicial vai para **"Não"**, a opção segura;
  - Esc equivale a "Não";
  - ao fechar, o foco volta ao elemento do painel que estava ativo.
- O foco é sempre visível (`:focus-visible` com contorno `#0a0b13` de 2 px e deslocamento).
- A animação respeita `prefers-reduced-motion`.

---

## 9. Camada de serviço

- **Sempre** verificar `response.ok`, porque o `fetch` só rejeita em falha de rede.
- Erro HTTP com corpo `{ error: { code, message } }` vira `ApiError(status, code, message)`.
- Corpo de erro ausente ou fora do contrato vira `ApiError(status, 'INTERNAL_ERROR', mensagem
  genérica)`.
- Rejeição do `fetch` (rede, CORS, API desligada) vira `NetworkError`.
- O JSON é lido como `unknown` e estreitado com *type guards* mínimos (`data` existe, `items` é um
  array). **Sem `any`.**
- **Implementado na Etapa 2** (`src/services/leadsApi.ts`):
  - `ApiError` expõe `status`, `code` e `serverMessage`. `serverMessage` é a mensagem original, ou
    `null` se o corpo veio fora do contrato.
  - `describeCreateLeadError()` aplica a tabela da §8.3. Com 5xx, a mensagem fixa do frontend é
    usada **mesmo quando o servidor manda uma mensagem**.
  - Verificado contra a API real, sem gravar nada:
    - listagem sem o parâmetro `status` 200 (`total` 42) e com `status=Novo` 200 (`total` 18);
    - 400 de status inválido;
    - 400 de e-mail inválido no POST;
    - 500 proposital;
    - `NetworkError` com uma porta sem servidor.
  - **Nova verificação (27/11/2026, por HTTP, depois de o responsável reiniciar a API):**
    - `GET /leads?page=1&limit=10`, **sem** `status`: 200, `total` 42, igual ao `/health`
      (`leads: 42`);
    - com `status`: `Novo` = 18, `Em contato` = 19, `Convertido` = 5. A soma, 18 + 19 + 5 = 42,
      é igual ao total sem `status`: omitir o parâmetro lista todos;
    - a primeira chamada com `status=Novo` respondeu 500 `INTERNAL_ERROR` ("Falha temporária no
      servidor. Tente novamente."). Foi uma das falhas propositais (cerca de 10%) do README da
      API; repetida, respondeu 200.

---

## 10. Testes

### 10.1 Automatizados (P17), Vitest + Testing Library + jsdom

**Por que essas ferramentas:**

- O Vitest roda sobre o próprio Vite, com o mesmo `vite.config.ts`, TS e CSS Modules, sem Babel nem
  configuração duplicada.
- A Testing Library testa pelo que o usuário vê e faz (rótulos, papéis, textos), e não por detalhes
  internos.

O `fetch` é simulado **apenas** nos testes (`vi.stubGlobal('fetch', …)`). A aplicação nunca usa
mock.

**Cenários mínimos:**

1. **Concorrência** (`src/App.test.tsx`; originalmente previsto em `useLeadsQuery.test.tsx`, movido para
   testar **a tela** — o `App` inteiro renderizado —, e não só o estado do hook). São **dois testes distintos**, todos com **timers
   falsos** (`vi.useFakeTimers()`) e sem depender de tempo real.
   - **(a) Respostas fora de ordem.**
     - Disparar duas consultas em sequência.
     - O `fetch` simulado responde com um atraso por chamada, feito com `setTimeout` sob timers
       falsos: a **primeira** (mais antiga) com atraso maior, a **segunda** com atraso menor.
     - Avançar os timers para que a segunda responda e, **depois**, a primeira.
     - Comprovar que a tela mostra só o resultado da segunda, mesmo após a chegada da primeira.
     - **Prova de proteção:** remover temporariamente a flag de ignorar, mostrar o teste falhando
       (saída do Vitest), restaurar a flag e mostrar o teste passando de novo. Essa demonstração é
       apresentada na Etapa 6 e **não** é commitada com a flag removida.
   - **(b) Debounce.** Vários cliques rápidos no filtro dentro da janela de `FILTER_DEBOUNCE_MS`
     geram **uma única** chamada ao `fetch`, com o último filtro.
   - Cenários complementares, se couberem sem inflar a etapa:
     - uma resposta antiga chegando durante a janela de debounce não altera dados, erro nem
       loading;
     - uma falha na última consulta mantém os dados exibidos.
2. **Validação** (`validation.test.ts` + `LeadForm.test.tsx`):
   - campos vazios ou só com espaços;
   - e-mails inválidos (sem `@`, dois `@`, sem texto antes, domínio sem ponto, com espaço) e
     válidos;
   - erro exibido no próprio campo;
   - validação em tempo real só depois do primeiro envio.
3. **Cadastro** (`LeadForm.test.tsx`):
   - 400 mostra a `message` original;
   - 500 mostra a mensagem genérica + "Tentar de novo";
   - os campos continuam preenchidos após as falhas;
   - o botão fica desabilitado durante o envio (sem duplicidade).

**`<dialog>` nos testes (Q7):**

- Antes de escrever os testes, verificar se o jsdom suporta `showModal()`/`close()`.
  **Resultado (Etapa 6):** jsdom 31.0.1 tem `HTMLDialogElement`, mas **não** implementa
  `showModal()` nem `close()` ("is not a function"). Confirma a decisão de testar o formulário sem o
  `<dialog>`.
- Os testes de validação e de cadastro renderizam o `LeadForm` **diretamente, sem o `<dialog>`**.
  Assim, o eventual substituto de teste fica mínimo.
- O comportamento real do `<dialog>` (foco, inerte, Esc, clique fora, confirmação) é validado no
  roteiro manual.

Comando: `npm test` (modo único) e `npm run test:watch`.

### 10.2 Roteiro manual (vai para o README)

Com a API no ar em outro terminal:

1. Filtro, paginação e total.
2. Cliques rápidos no filtro: conferir na aba Network que sai uma requisição só.
3. Para forçar respostas fora de ordem, subir a API com `MIN_DELAY=300 MAX_DELAY=3000` e trocar de
   página rapidamente.
4. Para forçar falhas, usar `FAIL_RATE=1`, e conferir a faixa de dados antigos e o "Tentar de novo".
5. Validação, 400 de e-mail repetido, preservação dos campos e confirmação de descarte.
6. Navegação só por teclado.

Todas essas variáveis estão documentadas no README da API.

---

## 11. Etapas e commits

Cada etapa termina com: resumo, arquivos criados ou alterados, decisões relevantes, como validar,
commit e **pausa para aprovação**.

| # | Etapa | Conteúdo | Commit previsto |
|---|---|---|---|
| 0 | Especificação | `git init`, `.gitignore`, `docs/especificacao.md`, `docs/uso-de-ia.md`, `docs/api/README.md` (cópia). Antes do commit, conferir `git config user.name`/`user.email`. | `docs: add project specification and API reference` |
| 1 | Projeto base | `create-vite` react-ts, limpeza do boilerplate, `.nvmrc`/`engines`, `config.ts`, `global.css` com tokens e fontes, cabeçalho; **teste de CORS** com a API no ar | `chore: initialize React and Vite project with brand tokens` |
| 2 | Tipos e serviço | `types/lead.ts`, `services/leadsApi.ts` (`response.ok`, `ApiError`, `NetworkError`) | `feat: define lead types and API service` |
| 3 | Listagem | `useLeadsQuery` com flag de ignorar, `LeadsTable`, total, estados inicial, normal, vazio e erro sem dados, `format.ts` | `feat: implement lead listing` |
| 4 | Filtro e paginação | `StatusFilter`, `Pagination`, debounce com invalidação imediata, carregando sem piscar | `feat: add server-side pagination and status filter` |
| 5 | Falha com dados antigos | `ListNotice`, "Tentar de novo", exibidos × selecionados | `feat: handle listing failures with retry and stale-data notice` |
| 6 | Testes de concorrência | configuração do Vitest, Testing Library e jsdom, `test/setup.ts`, teste **(a)** fora de ordem e teste **(b)** debounce (§10.1). Inclui a demonstração de que (a) falha sem a flag de ignorar e passa com ela. Execução com `npm test`. | `test: cover out-of-order responses and filter debounce` |
| 7 | Painel lateral | `SidePanel`, `ConfirmDialog`, foco, Esc, clique fora, inerte, desfoque | `feat: add accessible side panel with discard confirmation` |
| 8 | Formulário de cadastro | `validation.ts`, `useLeadForm`, `LeadForm`, POST, erros 400/500/rede, sucesso no painel, recarga | `feat: implement lead registration form` |
| 9 | Testes do cadastro | `validation.test.ts` e `LeadForm.test.tsx`; execução com `npm test` | `test: cover form validation and registration errors` |
| 10 | Documentação | README completo (execução, decisões, concorrência, erros, testes, roteiro manual, limitações, "Uso de IA") | `docs: add project documentation` |
| 11 | Revisão final | critérios de aceite, `tsc --noEmit`, `npm run lint`, `npm test`, roteiro manual e histórico de commits | `chore: final review adjustments` (só se houver ajustes) |

Correções descobertas no meio do caminho ganham commits `fix:` próprios.

---

## 12. Decisões da rodada 2 (aprovadas)

| # | Decisão |
|---|---|
| Q1 | Archivo + Inter em `.woff2` no repositório (`src/assets/fonts/<fonte>/`), cada uma com o seu `OFL.txt`. |
| Q2 | Cores de feedback aprovadas. Etiquetas de status nos tons da marca, com o texto sempre visível (a cor não carrega o significado sozinha). |
| Q3 | Confirmação de descarte em um segundo `<dialog>`, com foco inicial em "Não" e Esc = "Não". Fechamento bloqueado durante a mensagem de sucesso. Definição de "tem dados digitados" conforme a §8.4. |
| Q4 | Cabeçalho "Gestão de clientes", sem o nome da marca. **Nota:** no redesenho de 27/11/2026 (§20), o cabeçalho passou a mostrar o símbolo e o nome "RabbITech" antes de "Gestão de clientes", a pedido do responsável. |
| Q5 | README da API copiado para `docs/api/README.md`. O `README.md` da raiz não é versionado até ser substituído pelo README do projeto. O zip do desafio permanece intacto e fora do versionamento. |
| Q6 | `Teste_Semana2_web.pdf` no `.gitignore`. |
| Q7 | Primeiro, verificar o suporte do jsdom a `<dialog>`. Os testes de validação e cadastro rodam no formulário sem o `<dialog>`, o substituto de teste fica mínimo e o comportamento real fica no roteiro manual. |
| Q8 | `@testing-library/user-event` e `@testing-library/jest-dom` aprovados. Cada dependência de teste é justificada no README. |
| Q9 | Textos fixos da §8.3 aprovados: em português, sem culpar o usuário e orientando a tentar novamente. |
| Etapa 6 | Dois testes distintos: (a) respostas fora de ordem com timers falsos, com a demonstração de falha sem a flag de ignorar; (b) debounce com uma única chamada. |

---

## 13. Pendências antes da entrega

> Registradas a pedido do responsável em 27/11/2026, ao fim da Etapa 5.
> **Nenhuma destas pendências foi implementada ainda.** Elas devem ser resolvidas antes da entrega
> (no mais tardar, na Etapa 11, a revisão final).

### 13.1 Corrigir `docs/uso-de-ia.md`

- [x] **P16:** corrigido antes da Etapa 10. A verificação foi feita pelo responsável e agora está
  descrita como foi feita (vários `POST` até um 500, conferindo na lista e no total que o lead não
  foi criado), nos três lugares:
  - §2, lista "Fatos observados pelo responsável" (linha "nesta API, um 500 no `POST /leads`
    acontece antes da gravação");
  - §8.3, "Limitação conhecida";
  - `docs/uso-de-ia.md`, entrada da P16.
- [x] **Ferramentas:** incluir as outras ferramentas e apoios usados no trabalho (o chat e o
  GPT/amigo), não só o Claude Code.
- [x] **Motivos inferidos:** confirmados pelo responsável (P2, P13, P16, P17 e o plano da Etapa 6).
  O texto foi mantido, sem a marca de inferido.
- [x] **Modelo:** conferido pelo responsável: Claude Opus 5.5.
- [x] **Q9:** o responsável não lembra o motivo; registrado como "motivo não registrado na hora".

### 13.2 Teste manual com a API no modo padrão

Feito pelo responsável, no navegador, com a API rodando via `node src/server.js` (sem
`start:estavel` nem variáveis de ambiente):

> Resultados informados pelo responsável antes da Etapa 11 (27/11/2026).

- [x] Clicar rapidamente entre os filtros: a tabela termina no último filtro escolhido. O
  responsável clicou várias vezes em sequência, e a tabela sempre terminou no último filtro
  clicado. Durante o carregamento, a lista anterior fica marcada como desatualizada
  (comportamento planejado, §7.4).
- [x] Provocar uma falha real: a faixa de aviso apareceu (o responsável tem print), e o "Tentar de
  novo" da faixa trouxe a lista de volta.
- [ ] Identificação dos dados exibidos na faixa ("Os dados abaixo são de…"): não informado
  separadamente.

### 13.3 Redesenho do Figma

- [ ] Conferir se o redesenho do Figma foi aplicado **somente** nos arquivos `.module.css`, sem
  alterar a lógica dos componentes (`.tsx`) nem os hooks.
- [ ] **Anotação do responsável (revisão final):** "Manter o feedback 'selecionado × exibido' ao
  trocar de filtro (marca 'exibindo' no filtro antigo e texto 'Carregando <filtro> — página 1…'):
  mostra ao usuário que ele ainda vê dados antigos. Ajustes de CSS: a marca 'exibindo' empurra os
  botões vizinhos (reservar espaço ou usar um pontinho); a legenda 'Exibindo: …' na tabela repete
  o que a marca e o total já dizem e pode sair."

### 13.4 Teste manual do painel lateral (Etapa 7)

> Registrado na aprovação da Etapa 7 e atualizado antes da Etapa 11 com o que o responsável
> testou.

- [x] Botão "+ Novo lead" abre o painel.
- [x] Desfoque do fundo (`backdrop-filter`) funciona.
- [x] Tab muda de campo dentro do painel.
- [x] Clique fora com dados digitados mostra a confirmação de descarte.
- [x] Esc: sem dados, fecha direto; com dados, abre o aviso de descarte; "Não" mantém o painel
  aberto; Esc de novo abre o aviso outra vez; o painel nunca fecha sem o responsável concordar;
  Esc dentro do aviso equivale a "Não".
- [x] Rolagem: a página atrás nunca anda; só o formulário rola.
- [x] **Teclado — diferença documentada (Safari):** o Tab normal só passa por campos de texto e
  pela barra de endereço (padrão do Safari, que pula botões). Com Option+Tab, o foco chegou ao
  botão "+ Novo lead", e o Enter abriu o painel. A §8.5 previa o Tab cíclico só dentro do painel.
  Decisão do responsável: registrar a diferença, sem mudar código.
- [x] Foco ao fechar, com o painel **aberto pelo teclado**: o foco volta ao botão mesmo fechando
  com o mouse (testado várias vezes; o Enter reabre o painel).
- [x] Option+Tab dentro do painel (Safari): repetido, deixa o foco só dentro do painel (volta ao
  início).
- [x] **Defeito (§13.9), corrigido e testado à mão:** aberto com o clique do mouse, o foco não
  voltava ao botão. Depois da correção, o foco volta em todos os modos de fechar (§13.9).
- [x] Foco inicial em "Não" ao abrir o aviso de descarte (testado à mão no Safari, 27/11/2026).
- [ ] **Não informado:** clique fora sem dados (fecha direto); arrastar uma seleção de dentro para
  fora (não fecha).

### 13.5 Redesenho: botões de navegação esticam

- [ ] **Observação visual do responsável (Etapa 7):** os botões de navegação esticam. Tratar no
  redesenho (§13.3), **sem mexer agora**.

### 13.6 Redesenho: filtro de status muda de largura

- [ ] **Observação visual do responsável (Etapa 8):** o filtro de status muda de largura quando a
  marca "exibindo" ou o ⚠ aparece e empurra as opções vizinhas. Corrigir no redesenho (§13.3),
  **sem mudar a lógica**.

### 13.7 Foco após recuperação da listagem

- [x] **Decisão do responsável (revisão final):** fica como **limitação conhecida**, sem mudar
  código. Registrada no README.
- Quando um "Tentar de novo" dá certo, a faixa de aviso sai da tela junto com o botão que
  tinha o foco, e o foco do teclado fica sem destino definido (volta ao `body`).
  - Observado na Etapa 5.

### 13.8 Teste manual do cadastro (API no modo padrão)

> Resultados informados pelo responsável antes da Etapa 11 (27/11/2026).

- [x] Cadastro completo com sucesso: vários cadastros, e a lista atualiza normalmente depois de cada
  um.
- [x] Campos obrigatórios: não é possível cadastrar se faltar algum campo.
- [x] Máscara de telefone.
- [x] Um 500 no `POST` não cria o lead (P16): vários `POST` até ocorrer um 500, conferindo na lista
  e no total que o lead não foi criado.
- [x] Cadastro com falha (500): o "Tentar de novo" reenviou, deu sucesso e o lead foi criado. Os
  campos continuaram preenchidos.
- [x] E-mail repetido: a mensagem do servidor ("Já existe um lead cadastrado com este e-mail.")
  apareceu na tela, sem "Tentar de novo", e os campos continuaram preenchidos.
- [x] Telefone repetido é aceito pela API.

### 13.9 Defeito: foco não volta ao botão quando o painel é aberto com o mouse

- [x] **Resolvido** no commit `fix: return focus to the trigger button on panel close` (§19).
- [x] **Testado à mão pelo responsável, no Safari, depois da correção:** painel aberto com o clique
  do mouse e fechado pelo X, por Cancelar, por clique fora, pelo Esc, por "Sim" no aviso de descarte (com dados digitados) e pelo fechamento automático depois de um cadastro com sucesso. Em todos, o Enter reabriu o painel: o foco voltou ao botão.
- Encontrado no teste à mão do responsável: "abri o painel com o clique do mouse
  em '+ Novo lead', fechei com o X e apertei Enter: nada aconteceu, o foco não voltou ao botão. Só
  ocorre quando o painel é aberto com o clique do mouse no Safari; aberto pelo teclado, funciona."

---

## 14. Registro da Etapa 6 — prova de que o teste (a) detecta o bug

- **Procedimento:**
  1. Comentar as duas linhas `if (ignore) return` de `src/hooks/useLeadsQuery.ts`.
  2. Rodar `npx vitest run`.
  3. Restaurar com `git checkout -- src/hooks/useLeadsQuery.ts`.
  4. Rodar de novo.
- **Sem a flag**, o teste (a) falhou, e o (b) passou:

  ```
  × (a) resposta antiga que chega DEPOIS da mais nova não sobrescreve a tela
    AssertionError: expected [ 'Lead Novo 1', 'Lead Novo 2', …(1) ] to deeply equal [ 'Lead Convertido 1', …(2) ]
    - "Lead Convertido 1" / "Lead Convertido 2" / "Lead Convertido 3"
    + "Lead Novo 1" / "Lead Novo 2" / "Lead Novo 3"
  ✓ (b) cliques rápidos no filtro geram uma única chamada, com o último filtro
  Tests  1 failed | 1 passed (2)
  ```

  A resposta antiga (Novo, 1000 ms) chegou depois da mais nova (Convertido, 100 ms) e sobrescreveu
  a tabela, que é exatamente o bug que a flag impede.
- **Com a flag restaurada**, o arquivo ficou idêntico ao commit (`git diff` vazio), e os dois testes
  passaram (`Tests 2 passed (2)`).

---

## 15. Registro da Etapa 7 — painel lateral e confirmação de descarte

- **Rótulo do botão que abre o painel:** a IA propôs "+ Cadastrar lead", porque o pedido da Etapa 7
  chamou o botão de "Cadastrar". O responsável **recusou** a proposta na aprovação da Etapa 7 e
  manteve **"+ Novo lead"**, como previa a §5.1. A troca foi feita na Etapa 8. O título do painel
  continua "Novo lead".
- **Confirmação dentro do painel:** o `ConfirmDialog` é renderizado como filho do `SidePanel`. Os
  efeitos do filho rodam antes dos do pai, então no "Sim" a confirmação fecha primeiro e o painel
  devolve o foco ao botão por último. Como irmãos, o foco ia para o `<body>` (defeito encontrado
  no teste no navegador). O `keydown` da confirmação não propaga, para o Esc dela não chegar ao
  painel.
- **Rolagem travada:** `html:has(dialog[open]) { overflow: hidden }`. Não foi usado
  `scrollbar-gutter: stable`, porque a faixa reservada fica visível ao lado do painel. Com barra
  de rolagem clássica (Windows), a página desloca cerca de 15 px atrás do fundo desfocado; com
  barra sobreposta (macOS, celular), não há deslocamento.
  - **Atualização (redesenho de 27/11/2026, §20):** a regra voltou. A faixa reservada agora recebe
    a cor do painel (e o escurecimento na confirmação), e o painel avança sobre ela
    (`right: calc(100% - 100vw)`). Testado à mão pelo responsável no Safari: sem faixa nem pulo
    no painel.
- **Clique fora:** só fecha se o `pointerdown` e o `click` acontecerem no fundo. Assim, arrastar uma
  seleção de texto de dentro para fora não fecha o painel. Na confirmação, o clique fora não faz
  nada.
- **Esc:** tratado no `keydown` (com `preventDefault`) e também no evento `cancel`. Os dois caminhos
  passam pela mesma regra de "tem dados digitados?".
- **Botão "Cadastrar":** ficou desabilitado até a Etapa 8.

---

## 16. Registro da Etapa 8 — formulário de cadastro

**Pedido do responsável (pontos obrigatórios):** validar no envio e depois em tempo real; campos
obrigatórios; e-mail permissivo (a API é a validadora final); telefone só obrigatório e sem
máscara; animação de envio; 400 com a mensagem do servidor; 500 e falha de rede com texto fixo e
"Tentar de novo"; campos nunca apagados quando o cadastro falha; sucesso dentro do painel com
status "Novo" por 1–1,5 s, depois fechar e recarregar a página 1 mantendo o filtro.

**Como ficou:**

- **Validação** (`src/utils/validation.ts`): `validateLead()` pura, com a regra de e-mail da §8.1
  em checagens explícitas (`isPlausibleEmail`). O tipo `LeadFormValues` mudou de
  `useLeadForm.ts` para este arquivo, que é quem o valida; o hook o reexporta.
- **Tempo real sem estado extra:** os erros não ficam guardados. Depois da primeira tentativa de
  envio, o hook recalcula `validateLead(values)` a cada render.
- **Foco quando o envio é barrado:** vai para o primeiro campo inválido, na ordem da tela. Para a
  origem sem nada marcado, vai para a primeira opção ("Site").
- **Guarda contra envio duplo:** uma `ref` síncrona (`busyRef`), além do status `submitting`.
  Dois Enter seguidos chegam antes do render que atualiza o status; a `ref` barra o segundo.
- **Durante o envio:** "Cadastrar" fica `disabled`, com spinner e "Cadastrando…". O botão usa
  `aria-busy="true"` e, nesse estado, não fica esmaecido (o esmaecido fica para "indisponível").
  Cancelar e X também ficam `disabled`; Esc e clique fora são ignorados.
- **Falhas:** a mensagem aparece no topo do formulário (`role="alert"`) e **recebe o foco**, porque
  o botão que tinha o foco estava desabilitado. O "Tentar de novo" (só em 500, rede e 4xx
  inesperado) reenvia o que está nos campos, passando pela validação. Os valores nunca são
  tocados numa falha.
- **Sucesso:** os campos são trocados por "Lead *Nome* cadastrado com status **Novo**." (`role="status"`,
  com foco). O nome e o status vêm da resposta 201. Depois de `SUCCESS_MESSAGE_MS` (1200 ms), o
  painel fecha, o formulário é limpo, o foco volta ao "+ Novo lead" e a listagem recarrega na
  página 1 com o filtro atual (`reloadFirstPage()` em `useLeadsQuery`, que incrementa `reloadKey`
  para a consulta sair mesmo já estando na página 1).
- **Botão que abre o painel:** "+ Novo lead" (decisão da aprovação da Etapa 7).
- **Telefone com máscara (mudança da P12, pedida pelo responsável depois de testar na mão):** ver
  §8.1. Commit próprio (`feat: add phone mask and validation`), com testes unitários da
  `formatPhone` em `src/utils/phone.test.ts`: vazio, 10 dígitos, 11 dígitos, texto colado com
  letras e símbolos, mais de 11 dígitos e formatação parcial durante a digitação. Detalhes de
  implementação escolhidos pela IA:
  - `inputMode="numeric"`, para o celular abrir o teclado numérico;
  - `autoComplete="tel-national"` (antes `tel`): o preenchimento automático do navegador vem sem o
    `+55`, que a máscara leria como DDD 55;
  - o hífen só aparece quando há dígito depois dele, para o Backspace não ficar preso nele.

**Textos novos (os de nome, e-mail e origem foram propostos pela IA e aguardam aprovação):**

| Situação | Texto |
|---|---|
| Nome vazio | "Informe o nome." |
| E-mail vazio | "Informe o e-mail." |
| E-mail fora da regra | "Informe um e-mail válido, como nome@empresa.com." |
| Telefone vazio | "Informe o telefone." (definido pelo responsável) |
| Telefone com menos de 10 dígitos | "Informe um telefone válido, como (42) 99999-9999." (definido pelo responsável) |
| Origem não escolhida | "Selecione a origem." |

**Verificação feita:** `tsc -b`, `npm run lint` e `npm test` sem erros. Um teste descartável
(apagado depois, não commitado) passou pelo fluxo completo com `fetch` simulado: erros só depois
do envio, foco no campo, tempo real, 400, 500, rede, campos preservados, sucesso e 4 chamadas no
total. Os testes definitivos são a Etapa 9.

**Não verificado:** o fluxo no navegador contra a API real. A IA não criou leads de teste na API
do responsável. Roteiro manual sugerido:

- [ ] Enviar vazio: erros nos campos e foco no Nome; corrigir um campo e ver o erro sumir na hora.
- [ ] Telefone: digitar e ver a máscara se montar; colar um número com letras; enviar com 9 dígitos
  (erro de incompleto) e com 10 e 11 dígitos (aceito).
- [ ] E-mail de um lead existente: aparece a mensagem do servidor, sem "Tentar de novo".
- [ ] Repetir envios até cair um 500 (cerca de 10%): texto fixo, "Tentar de novo" e campos
  mantidos.
- [ ] Desligar a API e enviar: texto de falha de rede e campos mantidos.
- [ ] Cadastro válido: spinner, mensagem verde por cerca de 1,2 s, painel fecha, lista volta à
  página 1 com o mesmo filtro e o lead novo aparece no topo (se o filtro for "Todos" ou "Novo").

---

## 17. Registro da Etapa 9 — testes do cadastro

**Arquivos:**

- `src/components/LeadForm.test.tsx`: o `LeadForm` ligado ao `useLeadForm` real, **sem o
  `SidePanel`** (o jsdom não tem `showModal()`/`close()`, §10.1). Um componente de teste monta o
  formulário com um botão de envio fora do `<form>`, ligado por `form=`, como no rodapé do painel.
- `src/utils/validation.test.ts`: `isPlausibleEmail`, `validateLead` e `firstInvalidField`.
- Só o `fetch` é simulado (`vi.stubGlobal`), e só nos testes.

**Casos cobertos em `LeadForm.test.tsx`:**

| Caso | O que o teste confere |
|---|---|
| Erros só depois do primeiro envio | digitar e apagar antes de enviar não mostra erro; o envio vazio mostra os 4 erros, foca o Nome e não chama o `fetch` |
| Tempo real | corrigir o nome tira o erro (e o `aria-invalid`); o e-mail troca de "inválido" para sem erro enquanto se digita; só espaços voltam a ser erro |
| E-mail inválido barrado | `ana@empresa` mostra o erro, foca o e-mail e não chama o `fetch` |
| 400 | a `message` do servidor aparece como veio, sem "Tentar de novo"; valores mantidos |
| 500 | texto fixo, sem a mensagem interna do servidor; valores mantidos; "Tentar de novo" reenvia o mesmo corpo e chega ao sucesso |
| Falha de rede | texto fixo com "Tentar de novo"; valores mantidos |
| Sucesso | "Lead Ana Souza cadastrado com status Novo."; o corpo do `POST` vai com `trim()` e telefone formatado |
| Envio duplicado | dois `submit` no mesmo `act` (sem render entre eles) e um terceiro durante o envio geram **uma só** chamada |

**Prova de que o teste de envio duplicado detecta o bug:**

- **Procedimento:**
  1. Comentar a guarda `if (busyRef.current) return …` em `src/hooks/useLeadForm.ts`.
  2. Rodar `npx vitest run src/components/LeadForm.test.tsx`.
  3. Restaurar com `git checkout -- src/hooks/useLeadForm.ts`.
  4. Rodar `npx vitest run`.
- **Sem a guarda**, só esse teste falhou:

  ```
  × dois envios seguidos geram uma só chamada 103ms
  AssertionError: expected "vi.fn()" to be called 1 times, but got 2 times
  Tests  1 failed | 6 passed (7)
  ```

  O segundo `submit` chegou antes do render que desabilita o botão, e o `POST` saiu duas vezes.
  É por isso que a guarda é uma `ref` síncrona, e não só o estado `status`.
- **Com a guarda restaurada**, o arquivo ficou idêntico ao commit (`git diff` vazio) e a suíte
  inteira passou: `Test Files 4 passed (4)`, `Tests 28 passed (28)`.

---

## 18. Registro da revisão final — testes da listagem

Lacunas apontadas na revisão (critérios 2, 3 e o "Tentar de novo" da listagem), cobertas a pedido
do responsável em `src/App.test.tsx`, com um `fetch` simulado de 3 páginas que pode responder 500:

| Teste | O que confere |
|---|---|
| Trocar o filtro a partir da página 2 consulta a página 1 | depois de ir à página 2, a troca para "Novo" sai com `status=Novo&page=1`, e a página 1 fica marcada como atual |
| Linhas anteriores durante o carregamento | 1 ms antes da resposta da página 2, as linhas da página 1 continuam na tela, com "Carregando" e `aria-busy="true"` |
| "Tentar de novo" da listagem | a página 2 falha com 500, a faixa aparece e os dados da página 1 continuam; o clique repete a página 2, a lista volta e a faixa some |

**Prova de que o primeiro teste detecta o bug:**

1. Em `changeStatus` (`src/hooks/useLeadsQuery.ts`), trocar `page: 1` por `page: current.page`.
2. Rodar `npx vitest run src/App.test.tsx`:

   ```
   × trocar o filtro a partir da página 2 consulta a página 1 24ms
   AssertionError: expected '2' to be '1' // Object.is equality
   Tests  1 failed | 4 passed (5)
   ```

3. Restaurar com `git checkout -- src/hooks/useLeadsQuery.ts` (`git diff` vazio). A suíte inteira
   passou: `Test Files 4 passed (4)`, `Tests 31 passed (31)`.

**Testes manuais correspondentes** (responsável, API no modo padrão):

- [x] Critério 2: na página 3 em "Todos", trocar para "Novo" voltou à página 1 e mostrou só leads
  "Novo".
- [x] Critério 3: ao trocar de página, a lista anterior continua na tela, esmaecida, e nunca pisca
  em branco.
- [x] "Tentar de novo" da faixa, depois de uma falha real, trouxe a lista de volta (§13.2).

---

## 19. Registro da correção do foco ao fechar o painel (§13.9)

- **Defeito:** encontrado no teste à mão do responsável, que isolou a condição: só acontece quando
  o painel é aberto com o **clique do mouse no Safari**; aberto pelo teclado, funciona.
- **Causa** (confirmada pela leitura do código; a IA **não** testou no Safari): ao abrir, o
  `SidePanel` guardava `document.activeElement` para devolver o foco ao fechar. No Safari do macOS,
  o clique do mouse não dá foco ao botão, então o elemento guardado era o `<body>`, e
  `body.focus()` não leva o foco a lugar nenhum.
- **Correção** (aprovada pelo responsável):
  - `SidePanel.tsx`: prop opcional `returnFocusRef`. Ao fechar, o foco vai para
    `returnFocusRef.current`; sem a prop, continua indo para o elemento focado ao abrir.
  - `App.tsx`: `useRef` no botão "+ Novo lead", passado como `returnFocusRef`. Vale para todos os
    caminhos de fechamento: X, Cancelar, Esc, clique fora, "Sim" no descarte e o fechamento
    automático depois do sucesso.
- **Teste automático** (`src/App.test.tsx`, "painel — foco ao fechar"):
  - No jsdom, `fireEvent.click` também não dá foco ao botão, como o clique do mouse no Safari.
  - O jsdom não tem `showModal()`/`close()` (Q7). O teste usa um substituto mínimo, **só nesse
    bloco**, que abre e fecha pelo atributo `open`, e o remove no `afterEach`.
  - **Antes da correção** (rodado contra o código anterior):

    ```
    × aberto por clique (que não dá foco ao botão, como no Safari), devolve o foco ao "+ Novo lead"
    Expected element with focus: <button …>
    Received element with focus: <input autocomplete="name" …>
    Tests  1 failed | 5 passed (6)
    ```

  - **Depois da correção:** `tsc -b`, `npm run lint` e `npm run build` sem erros;
    `Test Files 4 passed (4)`, `Tests 32 passed (32)`.
- **Teste à mão do responsável, no Safari, depois da correção:** painel aberto com o clique do
  mouse e fechado de todos os modos: pelo X, por Cancelar, por clique fora, pelo Esc, por "Sim" no aviso de descarte (com dados digitados) e pelo fechamento automático depois de um cadastro com sucesso. Em todos, o Enter reabriu o painel: o foco
  voltou ao botão.


## 20 Atualização de aparência em 27 de novembro de 2026

O responsável autorizou somente alterações visuais, mantendo as funcionalidades existentes.
A implementação acrescenta identificação estática da marca, símbolos oficiais como decoração,
cores para os dois temas (então só por CSS; ver §21) e refinamentos de espaçamento, bordas, sombras e componentes.
Os estados de feedback e todas as regras anteriores permanecem. A reserva de espaço da barra
de rolagem trata exclusivamente a estabilidade visual da página ao abrir o painel.

O inventário completo de arquivos, os motivos, as comparações e as verificações estão no
[Registro de alterações visuais](Registro_alteracoes_visuais_RabbITech.docx). Esse registro
atualiza a apresentação visual descrita nas seções anteriores, sem mudar o contrato da API
ou as decisões funcionais.


## 21 Botão de tema claro/escuro (pedido do responsável, depois do redesenho)

Funcionalidade nova, pedida pelo responsável depois do redesenho (§20). Até aqui, o tema seguia só
`prefers-color-scheme`, por CSS. A partir desta seção, o tema é escolhido por JavaScript.

### 21.1 Comportamento

- Botão no canto superior direito do cabeçalho. Alterna entre claro e escuro.
- **Sem escolha salva, segue o sistema**, inclusive quando a preferência muda com a página aberta
  (listener do `matchMedia`). Depois de um clique, vale a escolha, e o sistema deixa de mandar.
- A escolha fica no `localStorage`, chave `rabbitech-theme`. Leitura e gravação em try/catch: se o
  storage falhar, a página funciona e o botão alterna, só não lembra a escolha na próxima visita.
- O tema é o atributo `data-theme="light|dark"` do `<html>`, com `color-scheme` igual (estilo
  inline), para os controles nativos e a barra de rolagem acompanharem o tema.

### 21.2 Sem piscar

Um script inline no `<head>` do `index.html` roda antes do React: lê a escolha salva (ou, sem ela,
o `matchMedia`) e aplica `data-theme` e `color-scheme`. Depois disso, o `ThemeToggle` só aplica as
trocas. O script repete a chave do storage; um teste confere que ela é a mesma de
`src/utils/theme.ts`.

### 21.3 CSS

O bloco escuro do `global.css` saiu de `@media (prefers-color-scheme: dark) { :root { … } }` e foi
para `:root[data-theme='dark'] { … }`, com uma cópia só dos tokens. O grep confirmou que
`prefers-color-scheme` não aparecia em outro CSS. Sem JavaScript, fica o tema claro (o app React
também não abre sem JavaScript).

### 21.4 Acessibilidade

`<button>` com `aria-label="Tema escuro"` e `aria-pressed` (pressionado = escuro ativo). Ícone de
sol ou lua com `aria-hidden`. Alvo de 40 × 40 px e foco visível com o `--focus-ring`.

### 21.5 Arquivos

Novos: `src/components/ThemeToggle.tsx`, `ThemeToggle.module.css`, `ThemeToggle.test.tsx` e
`src/utils/theme.ts`. Alterados: `index.html` (script), `src/styles/global.css` (seletor do tema
escuro), `src/App.tsx` e `App.module.css` (um espaço no cabeçalho). Hooks, serviço, formulário,
painel, filtro e paginação não foram tocados.

### 21.6 Testes e limitações

- `ThemeToggle.test.tsx`, 9 testes: segue o sistema e a mudança dele; alterna o atributo, o
  `color-scheme` e o `aria-pressed`; salva e restaura a escolha; storage indisponível; sem
  `matchMedia`; e o script inline (mesma chave, escolha salva, sistema, storage indisponível).
- O teste do storage indisponível foi visto falhando ao tirar o try/catch da leitura.
- **Limitação:** o jsdom não tem `matchMedia`, então os testes usam um substituto mínimo. O
  script inline é executado a partir do texto do `index.html`: isso prova a lógica dele, não a
  ordem de carregamento no navegador real. A ausência de "piscada" fica para o teste manual no
  Safari.

### 21.7 Teste manual (Safari, 27/11/2026, pelo responsável)

- [x] O botão alterna o tema.
- [x] A escolha continua ao recarregar, e a tela não pisca.
- [x] O foco aparece com Option+Tab, e o Enter alterna.
- [x] A escolha manual não muda quando o sistema muda.
- [x] Filtro, paginação, painel e cadastro seguem ok nos dois temas.
- [ ] **Não informado:** voltar a seguir o sistema depois de apagar a escolha salva.


## 22 Setas na confirmação de descarte (pedido do responsável)

Melhoria de teclado pedida pelo responsável, depois do botão de tema (§21).

### 22.1 Comportamento

- ← e → movem o foco entre "Não" (à esquerda) e "Sim" (à direita), com `preventDefault`.
- **Nas pontas, nada muda** (decisão do responsável): → em "Sim" e ← em "Não" não fazem nada.
- O Enter ativa o botão focado: é o comportamento nativo do `<button>`, sem código novo.
- **Não mudam:** foco inicial em "Não"; Esc equivale a "Não"; clique fora não faz nada; o foco
  volta ao painel ao fechar; o `keydown` continua sem propagar para o painel; o Tab continua preso
  na confirmação.

### 22.2 Arquivos

`src/components/ConfirmDialog.tsx`: uma ref para o botão "Sim" e o caso das setas no `onKeyDown`
que já tratava Esc e Tab. Teste novo: `src/components/ConfirmDialog.test.tsx`.

### 22.3 Testes

- 4 testes, com o mesmo substituto mínimo de `showModal()`/`close()` do teste de foco do painel
  (§19), só nesse arquivo: setas e pontas; Enter em "Sim" depois de → (e o foco volta a quem
  abriu); Enter no foco inicial ativa "Não"; Esc equivale a "Não" mesmo com o foco em "Sim".
- **Visto falhando antes da implementação:** os 2 testes das setas falharam com o código anterior
  (o foco não saía de "Não"); os outros 2 passaram, porque cobrem regras que já existiam.
- Depois da implementação: tsc, lint, 45 testes e build passaram.

### 22.4 Teste manual (Safari, 27/11/2026, pelo responsável)

- [x] O foco inicial está em "Não".
- [x] ← e → mudam o botão marcado entre "Não" e "Sim"; nas pontas, a seta repetida não muda nada.
- [x] O Enter ativa o botão marcado.
- [x] Esc na confirmação equivale a "Não": a confirmação fecha e o painel continua aberto.
- [x] Clique fora da confirmação não faz nada.
- [x] Depois de "Sim", o painel fecha, os dados são descartados e o foco volta ao "+ Novo lead"
  (o Enter reabre o painel vazio).
