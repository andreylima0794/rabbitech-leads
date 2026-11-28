# Gestão de clientes — tela de leads

Página única em React que lista leads da RabbITech API (paginação e filtro por status no
servidor) e cadastra novos leads num painel lateral. A tela foi feita para aguentar a API no
modo padrão, que demora de 300 a 800 ms e falha com 500 em cerca de 10% das chamadas a `/leads`.

Stack: React 19, Vite 8, TypeScript 7 (`strict`), CSS Modules, Vitest + Testing Library. Não há
biblioteca de runtime além de React e React DOM.

Dependências de teste (só `devDependencies`; ver especificação, §3):

- `vitest`: roda os testes sobre o próprio Vite, com o mesmo `vite.config.ts`, TS e CSS Modules;
- `@testing-library/react`: renderiza os componentes e interage com eles como o usuário;
- `@testing-library/dom`: dependência obrigatória (peer) da anterior, com as consultas por papel e
  por rótulo;
- `@testing-library/user-event`: simula digitação, cliques e teclas de forma realista;
- `@testing-library/jest-dom`: asserções de DOM, como `toBeInTheDocument`, `toHaveFocus` e
  `toHaveValue`;
- `jsdom`: o DOM simulado em que os testes rodam.

Documentos:

- [`docs/Registro_alteracoes_visuais_RabbITech.docx`](docs/Registro_alteracoes_visuais_RabbITech.docx):
  registro completo da reformulação visual, com antes/depois, arquivos alterados e verificações;
- [`docs/especificacao.md`](docs/especificacao.md): especificação, decisões e registro de cada
  etapa;
- [`docs/uso-de-ia.md`](docs/uso-de-ia.md): uso de IA e sugestões recusadas ou corrigidas;
- [`docs/api/README.md`](docs/api/README.md): cópia do README da API, a única referência usada
  para o contrato.

## Como rodar

Requisito: **Node 22** (há um `.nvmrc`).

**Terminal 1: API**, na pasta da RabbITech API (fora deste repositório), no modo padrão, com as
falhas propositais:

```bash
node src/server.js        # ou: npm start
```

A API sobe em `http://localhost:3001`.

**Terminal 2: front**, neste repositório:

```bash
npm install
npm run dev               # http://localhost:5173
```

Para apontar para outra URL da API, use `VITE_API_URL` (o padrão é `http://localhost:3001`). O
front chama a API direto: o CORS dela libera qualquer origem, e não há proxy.

Outros comandos:

```bash
npm test                  # testes (Vitest, uma execução)
npm run lint              # oxlint
npm run build             # tsc -b + build do Vite
```

## Reformulação visual de 27 de novembro de 2026

A atualização é restrita à aparência: identidade no cabeçalho, marca-d'água, espaçamentos,
superfícies, componentes e estilos dos estados já existentes. O painel continua sobreposto à
listagem, com desfoque; a tabela mantém sua posição e largura quando ele abre.

No redesenho, os temas claro e escuro seguiam só a preferência do sistema, por CSS. Depois dele,
o responsável pediu um botão de tema (ver abaixo), e o tema passou a ser aplicado por JavaScript
no atributo `data-theme`. As fontes locais
Archivo e Inter foram mantidas. Os dois símbolos em `src/assets/brand/` foram extraídos
diretamente do manual, preservando a transparência original.

Hooks, API, validações, filtros, paginação, mensagens, foco e fluxo de cadastro permanecem
inalterados. O documento de alterações registra as diferenças e os limites da verificação.

## Botão de tema claro/escuro (pedido pelo responsável, depois do redesenho)

- O botão fica no canto superior direito do cabeçalho (`ThemeToggle`). É um `<button>` com
  `aria-label="Tema escuro"` e `aria-pressed` ligado quando o tema escuro está ativo.
- **Sem escolha salva, segue a preferência do sistema** (`prefers-color-scheme`), inclusive se ela
  mudar com a página aberta. Depois de um clique, vale a escolha.
- A escolha fica no `localStorage` (chave `rabbitech-theme`), com try/catch. Se o storage falhar, a
  página funciona, só não lembra a escolha.
- Um script inline no `index.html` aplica `data-theme` e `color-scheme` no `<html>` **antes da
  renderização**, para não piscar. O CSS dos temas responde a `:root[data-theme='dark']`, com uma
  cópia só dos tokens. Sem JavaScript, fica o tema claro (o app também não abre sem ele).

## Setas na confirmação de descarte (pedido pelo responsável)

Na confirmação de descarte, ← e → movem o foco entre "Não" e "Sim". Nas pontas, nada muda: → em
"Sim" e ← em "Não" não fazem nada. O Enter ativa o botão focado (comportamento nativo). O foco
inicial continua em "Não", o Esc equivale a "Não", o clique fora não faz nada e o foco volta ao
painel ao fechar.

## Decisões e por quê

Fluxo da listagem, conferido em `src/hooks/useLeadsQuery.ts` e `src/App.tsx`:

```mermaid
flowchart TD
    A["Clique no filtro ou na página"]
    B["Estado query: status, page, reloadKey<br/>filtro novo volta à página 1; Tentar de novo soma 1 ao reloadKey<br/>chave da consulta = status|page|reloadKey"]
    C["useEffect a cada query nova<br/>timer de 300 ms só na troca de filtro; página e Tentar de novo: 0 ms<br/>a limpeza marca ignore = true e cancela o timer anterior"]
    D["listLeads: fetch GET /leads<br/>response.ok falso vira ApiError; falha de rede vira NetworkError"]
    E["Flag ignore da execução<br/>true: resposta de consulta antiga, descartada sem gravar nada<br/>false: grava o resultado"]
    F["Tela<br/>sucesso: novos dados<br/>falha com dados: lista antiga com aviso e Tentar de novo<br/>falha sem dados: aviso de erro e Tentar de novo"]
    A --> B --> C --> D --> E --> F
    F -. "Tentar de novo" .-> B
```

| Decisão | Por quê |
|---|---|
| **Flag de ignorar** na limpeza do `useEffect` da listagem, sem `AbortController` | Cada troca de filtro ou página invalida a consulta anterior no mesmo instante. Uma resposta antiga que chegue depois não grava nada (dados, erro nem loading). O `AbortController` ficou de fora por decisão: a flag é local e simples. O custo é que a requisição descartada continua na rede até terminar. |
| **Debounce de 300 ms só no filtro** | Cliques rápidos no filtro geram uma requisição só. Paginação e "Tentar de novo" saem na hora. O valor foi medido de 300 a 400 ms no navegador (`docs/uso-de-ia.md`, Etapa 4). A correção da tela não depende do debounce, só da flag. |
| **Loading derivado da chave da consulta** | `isLoading = chave aceita !== chave atual`, com chave = filtro, página e tentativa. Não existe `setLoading` manual para ficar dessincronizado. O indicador aparece no clique, e só a resposta da consulta atual o desliga. |
| **Lista antiga mantida com aviso quando a consulta falha** | A tela não fica vazia por causa de um 500. Uma faixa diz qual consulta falhou e de qual filtro e página são os dados exibidos, e oferece "Tentar de novo". A tabela fica marcada como desatualizada. |
| **400 com a mensagem do servidor; 500 e rede com texto fixo** | O 400 explica o que corrigir (por exemplo, e-mail já cadastrado). A mensagem interna de um 500 não serve ao usuário. Os textos fixos não culpam o usuário e oferecem "Tentar de novo". Os campos nunca são apagados numa falha. |
| **oxlint e TypeScript `strict`** | O oxlint é o linter que o template do Vite traz. Foi ativada só a regra `react/exhaustive-deps`, porque uma dependência esquecida no efeito da listagem faria a consulta usar parâmetros antigos. Sem `any`: o JSON da API é lido como `unknown` e verificado. |
| **CSS Modules, sem biblioteca de UI** | Estilo ao lado de cada componente, sem dependência nova. Archivo e Inter permanecem locais. A reformulação visual incorpora dois símbolos oficiais extraídos do manual, conforme o registro de alterações. Os temas usam os mesmos tokens CSS, escolhidos pelo atributo `data-theme`. |

## Limitações conhecidas

- **Edição e exclusão de leads:** fora do escopo, porque a API só oferece listar e cadastrar.
- **Cursor na máscara de telefone:** ao editar no meio do número, o cursor pula para o fim, e
  apagar um parêntese, espaço ou hífen não tem efeito (a máscara o recoloca).
- **Validação permissiva no front:** a máscara aceita DDD inexistente (por exemplo `(00)`), e o
  e-mail aceita erros de digitação como `gmai.com`; a API é a validadora final.
- **Telefone pode repetir:** a API recusa e-mail repetido, mas aceita clientes diferentes com o
  mesmo telefone. O front não verifica isso.
- **Repetir após um 500 (P16):** em tese, reenviar um cadastro depois de um 500 pode duplicar o
  lead, se o servidor gravar antes de falhar. **Nesta API**, o responsável verificou que não: fez
  vários `POST` até ocorrer um 500 e conferiu na lista e no total de leads que o lead não foi
  criado. Isso não vale para outros servidores.
- **Teclado no Safari:** a especificação previa o Tab circulando só dentro do painel. No Safari, o
  Tab normal só passa por campos de texto e pela barra de endereço (padrão do Safari, que pula
  botões); é preciso Option+Tab para chegar aos botões. Registrado como diferença; o código não
  foi alterado.
- **Foco depois de um "Tentar de novo" da listagem que dá certo:** a faixa sai da tela junto com o
  botão que tinha o foco, e o foco do teclado volta ao `body`. Não foi tratado.
- **Comportamentos da API fora do README dela:** o front depende de dois comportamentos que o
  `docs/api/README.md` não documenta. Ambos foram verificados por HTTP e estão na especificação:
  - **CORS:** a chamada direta de `http://localhost:5173` funciona, porque a API responde com
    `Access-Control-Allow-Origin: *` e aceita o preflight do `POST` (especificação, §2);
  - **status omitido lista todos:** "Todos" consulta sem o parâmetro `status`, e a API devolve a
    base inteira. Na verificação de 27/11/2026, sem `status` veio `total` 42, igual à soma dos três
    filtros (18 + 19 + 5); um 500 no "Novo" foi falha proposital e, repetido, deu 200
    (especificação, §2 e §9).
- **Lista antiga na tela:** quando a consulta falha, a tabela continua mostrando os dados da última
  consulta que deu certo, com aviso e marcação de desatualizada.
- **`<dialog>` fora dos testes automatizados:** o jsdom não implementa `showModal()`/`close()`.
  Painel, foco, Esc, clique fora e confirmação de descarte ficam no roteiro manual.
- **Testes no navegador:** os que a IA fez (CORS, medição do debounce, falha real com 500, posição
  e foco do painel) rodaram por script no **WebKit**, o motor do Safari, e não à mão. O desfoque do
  fundo não aparece na captura desse script.

## Testes

`npm test`: 6 arquivos, 45 testes. Só o `fetch` é simulado, e só nos testes.

| Arquivo | Cobre |
|---|---|
| `src/App.test.tsx` | concorrência pela tela inteira, com timers falsos: **(a)** resposta antiga que chega depois da nova não sobrescreve a tabela; **(b)** cliques rápidos no filtro geram uma chamada, com o último filtro. Também: trocar o filtro a partir da página 2 consulta a página 1; ao trocar de página, as linhas anteriores continuam na tela durante o carregamento; falha → faixa de aviso → "Tentar de novo" → a lista volta; o painel aberto por clique devolve o foco ao "+ Novo lead" ao fechar (com um substituto mínimo de `showModal()`/`close()`, só nesse teste) |
| `src/components/LeadForm.test.tsx` | formulário + hook, sem o painel: erros só depois do primeiro envio e em tempo real; e-mail inválido barrado; 400 com a mensagem do servidor e sem "Tentar de novo"; 500 e rede com texto fixo e "Tentar de novo"; valores mantidos após falhas; sucesso com status "Novo"; dois envios seguidos geram uma chamada |
| `src/utils/validation.test.ts` | regra de e-mail, campos vazios ou só com espaços, telefone incompleto |
| `src/components/ThemeToggle.test.tsx` | tema: sem escolha salva segue o sistema (e a mudança dele); alterna `data-theme`, `color-scheme` e `aria-pressed`; salva e restaura a escolha, que passa a valer acima do sistema; storage indisponível sem erro; sem `matchMedia`, tema claro. O jsdom não tem `matchMedia`: cada teste usa um substituto mínimo. O script inline do `index.html` é executado a partir do texto do arquivo (mesma chave, escolha salva, sistema, storage indisponível). Isso prova a lógica dele, **não** a ordem de carregamento no navegador: a ausência de "piscada" fica para o teste manual |
| `src/components/ConfirmDialog.test.tsx` | teclado na confirmação de descarte: foco inicial em "Não"; → vai para "Sim" e ← volta para "Não", sem dar a volta nas pontas; Enter ativa o botão focado; Esc equivale a "Não"; o foco volta a quem abriu (com o mesmo substituto mínimo de `showModal()`/`close()` do teste do painel) |
| `src/utils/phone.test.ts` | `formatPhone`: vazio, 10 e 11 dígitos, texto colado com letras e símbolos, mais de 11 dígitos |

**Prova de que os testes detectam o bug.** Cada proteção foi removida temporariamente, o teste
foi rodado e o código foi restaurado com `git checkout` (registro completo nas §14, §17, §18 e §19
da especificação).

- Sem a flag de ignorar (`useLeadsQuery.ts`):

  ```
  × (a) resposta antiga que chega DEPOIS da mais nova não sobrescreve a tela
    expected [ 'Lead Novo 1', … ] to deeply equal [ 'Lead Convertido 1', … ]
  Tests  1 failed | 1 passed (2)
  ```

- Sem a guarda de envio duplicado (`useLeadForm.ts`):

  ```
  × dois envios seguidos geram uma só chamada
    AssertionError: expected "vi.fn()" to be called 1 times, but got 2 times
  Tests  1 failed | 6 passed (7)
  ```

- Sem a volta à página 1 ao trocar o filtro (`useLeadsQuery.ts`):

  ```
  × trocar o filtro a partir da página 2 consulta a página 1
    AssertionError: expected '2' to be '1'
  Tests  1 failed | 4 passed (5)
  ```

- Foco ao fechar o painel (`SidePanel.tsx`): o teste foi escrito antes da correção e rodado contra
  o código anterior:

  ```
  × aberto por clique (que não dá foco ao botão, como no Safari), devolve o foco ao "+ Novo lead"
    expect(element).toHaveFocus() — recebeu o foco: <input autocomplete="name" …>
  Tests  1 failed | 5 passed (6)
  ```

Com as proteções no lugar, a suíte inteira passa.

### Roteiro manual e o que foi testado à mão

Testado à mão pelo responsável, com a API no modo padrão (detalhes na §13 da especificação):

- **Cadastro:** vários cadastros com sucesso, e a lista atualiza depois de cada um; não é possível
  cadastrar com campo faltando; máscara de telefone.
- **Falhas do cadastro:** um 500 no `POST` não cria o lead (P16: vários `POST` até um 500,
  conferindo na lista e no total); depois de um 500, o "Tentar de novo" reenviou, os campos
  continuaram preenchidos depois da falha, e o reenvio criou o lead; com e-mail repetido, a
  mensagem do servidor ("Já existe um
  lead cadastrado com este e-mail.") apareceu na tela, sem "Tentar de novo", e os campos
  continuaram preenchidos; telefone repetido é aceito pela API.
- **Falha real na listagem:** a faixa de aviso apareceu, e o "Tentar de novo" da faixa trouxe a
  lista de volta.
- **Filtros rápidos:** vários cliques em sequência, e a tabela sempre terminou no último filtro
  clicado. Durante o carregamento, a lista anterior fica marcada como desatualizada (planejado).
- **Volta à página 1:** na página 3 em "Todos", trocar para "Novo" voltou à página 1 e mostrou só
  leads "Novo".
- **Lista sem piscar:** ao trocar de página, a lista anterior continua na tela, esmaecida, e nunca
  pisca em branco.
- **Painel:**
  - o botão "+ Novo lead" abre o painel, e o desfoque do fundo funciona;
  - Esc sem dados fecha direto; com dados, abre o aviso de descarte; "Não" mantém o painel aberto;
    Esc de novo abre o aviso outra vez; o painel nunca fecha sem concordância; Esc dentro do aviso
    equivale a "Não";
  - clicar fora com dados digitados mostra a confirmação de descarte;
  - ao abrir a confirmação de descarte, o foco inicial está em "Não";
  - rolagem: a página atrás nunca anda; só o formulário rola;
  - teclado (Safari): o Tab normal só passa por campos de texto e pela barra de endereço (o Safari
    pula botões por padrão); com Option+Tab, o foco chega ao "+ Novo lead", e o Enter abre o painel
    (diferença em relação à especificação; ver "Limitações conhecidas");
  - com o painel aberto, Option+Tab repetido deixa o foco só dentro do painel (volta ao início);
  - foco ao fechar: com o painel aberto pelo teclado, o foco volta ao botão mesmo fechando com o
    mouse (várias vezes; o Enter reabre o painel);
  - foco ao fechar, com o painel aberto pelo **clique do mouse** (depois da correção do foco):
    fechando pelo X, por Cancelar, por clique fora, pelo Esc, por "Sim" no aviso de descarte (com
    dados digitados) e pelo fechamento automático depois de um cadastro com sucesso. Em todos, o
    Enter reabriu o painel, porque o foco voltou ao botão.

**Acompanhamento:**

- [ ] foco do teclado depois do "Tentar de novo" da listagem (limitação conhecida, ver acima);
- [x] redesenho visual (27/11/2026): paginação com largura conforme o conteúdo e opções do filtro
  com espaço estável para a marca "exibindo" e o ⚠; aparências clara e escura conferidas no Chromium (automático) e à mão no Safari pelo responsável
  (troca da aparência do sistema; sem faixa nem pulo no painel).
- [x] botão de tema (27/11/2026), à mão no Safari pelo responsável: alterna o tema; a escolha
  continua ao recarregar e a tela não pisca; o foco aparece com Option+Tab e o Enter alterna; a
  escolha manual não muda quando o sistema muda; filtro, paginação, painel e cadastro seguem ok nos
  dois temas. Não informado: voltar a seguir o sistema depois de apagar a escolha salva.
- [x] setas na confirmação de descarte (27/11/2026), à mão no Safari pelo responsável: o foco
  inicial está em "Não"; ← e → mudam o botão marcado entre "Não" e "Sim", e nas pontas a seta
  repetida não muda nada; o Enter ativa o botão marcado; Esc na confirmação equivale a "Não" (a
  confirmação fecha e o painel continua aberto); clique fora da confirmação não faz nada; depois
  de "Sim", o painel fecha, os dados são descartados e o foco volta ao "+ Novo lead" (o Enter
  reabre o painel vazio).

Para forçar cenários, use as variáveis da API: `MIN_DELAY=300 MAX_DELAY=3000` para respostas fora
de ordem e `FAIL_RATE=1` para falhas.

## Uso de IA

| Ferramenta | O que fez |
|---|---|
| **Claude Code** (Claude Opus 5.5) | Escreveu o código funcional, os testes e os documentos deste repositório, uma etapa por vez, com aprovação do responsável a cada etapa. |
| **Claude no chat** | Colega de engenharia para discutir opções: flag de ignorar + debounce, `response.ok`, a API aceitar um status só. |
| **ChatGPT** | Reformulação visual: CSS e identidade da marca, revisada pelo responsável. |
| **GPT e um amigo desenvolvedor** | Revisão crítica das decisões: README da API copiado, mensagem fixa no 500, e-mail permissivo e manter a lista antiga quando a consulta falha. |

**Isolamento da API.** O Claude Code leu só o README da API e falou com ela só por HTTP. Ele não
abriu o código nem os dados da API, não a alterou e não a iniciou. O Claude no chat leu e rodou o
código da API **fora deste projeto**.

**Exemplo de sugestão recusada (P17).** A IA sugeriu não ter testes automatizados, só um roteiro
manual, para conter o escopo. O responsável recusou e pediu testes com Vitest e Testing Library
cobrindo concorrência, validação e erros do cadastro. Motivo: a concorrência é o requisito mais
crítico e precisa de comprovação reproduzível.

Todas as sugestões recusadas ou corrigidas, com o motivo de cada uma, estão em
[`docs/uso-de-ia.md`](docs/uso-de-ia.md).
