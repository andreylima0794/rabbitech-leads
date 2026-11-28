# Uso de IA

Ferramentas e apoios usados no trabalho:

- **Claude Code** (modelo Claude Opus 5.5): assistente no terminal, que escreveu o código funcional, os testes e os documentos deste repositório.
- **ChatGPT:** reformulação visual (CSS e identidade da marca), revisada pelo responsável.
- **Claude no chat:** colega de engenharia para discutir opções (flag de ignorar + debounce, `response.ok`, a API aceitar um status só). Leu e rodou o código da API fora do projeto; o Claude Code não teve acesso a ele.
- **GPT e um amigo desenvolvedor:** revisão crítica das decisões (README copiado, mensagem fixa no 500, e-mail permissivo e manter a lista antiga quando a consulta falha).

Este arquivo registra, em ordem cronológica, as sugestões da IA que o responsável **recusou ou
corrigiu**, com o motivo. Só entram decisões que realmente aconteceram.

---

## Especificação — rodada 1 → decisões P1–P17 (26/11/2026)

### P2 — Fechar o painel ao clicar fora

- **Sugestão da IA:** não fechar ao clicar fora, para evitar a perda acidental de dados.
- **Decisão:** fechar também por clique fora, além de X, Cancelar e Esc. Se houver dados
  digitados, qualquer tentativa de fechar pede uma confirmação Sim/Não. Sem dados, fecha direto.
- **Motivo:** a confirmação já protege os dados e mantém o comportamento esperado de um painel
  sobreposto.

### P13 — Mensagem de sucesso do cadastro

- **Sugestão da IA:** fechar o painel imediatamente após o 201 e mostrar um *toast* na página.
- **Decisão:** mostrar a mensagem de sucesso **dentro do painel**, informando o status "Novo", por
  1–1,5 s (constante nomeada). Só então fechar e recarregar a lista na página 1, mantendo o
  filtro.
- **Motivo:** o usuário vê a confirmação no mesmo lugar onde agiu, antes do painel sumir.

### P15 — README da API

- **Sugestão da IA:** **mover** o README da API da raiz para `docs/api/`.
- **Decisão:** **copiar** para `docs/api/`, mantendo o arquivo original intacto.
- **Motivo:** não alterar nada que pertença à API.

### P16 — Retentativa do cadastro após erro 500

- **Sugestão da IA:** não tratar o caso de forma especial e registrar a possível duplicidade como
  limitação.
- **Decisão:** separar o tratamento:
  - 400 mostra a mensagem do servidor como vier;
  - 500 e falha de rede mostram mensagens fixas do frontend com "Tentar de novo".
  
  Registrar a limitação teórica e documentar que, **nesta API**, a falha ocorre antes da gravação,
  sem generalizar para outros servidores.
- **Verificação:** feita **pelo responsável**. Fez vários `POST` até ocorrer um 500 e conferiu, na
  lista e no total de leads, que o lead não foi criado.
- **Observação separada** (não faz parte da verificação do 500): a API recusa e-mail repetido, mas
  aceita cadastrar clientes diferentes com o mesmo telefone. Registrado nas limitações da
  especificação (§8.3), sem mudança de código.
- **Motivo:** a mensagem de erro interna não é adequada ao usuário, e a limitação precisa ser
  descrita com base em verificação real, não em suposição.

### P17 — Testes automatizados

- **Sugestão da IA:** não adicionar testes automatizados, só um roteiro de teste manual, por
  escopo.
- **Decisão:** implementar testes com Vitest e Testing Library cobrindo concorrência, validação e
  erros de cadastro, além do roteiro manual.
- **Motivo:** a concorrência é o requisito mais crítico e precisa de comprovação reproduzível.

---

## Especificação — rodada 2 → decisões Q1–Q9 (26/11/2026)

### Q9 — Mensagem fixa de falha de rede no cadastro

- **Sugestão da IA:** "Não foi possível se comunicar com o servidor. Verifique a conexão e tente
  novamente."
- **Decisão:** aprovar as mensagens fixas só se estiverem em português, **não culparem o usuário**
  e orientarem a tentar novamente. O texto foi reescrito sem o "verifique a conexão".
- **Motivo:** motivo não registrado na hora.

### Etapa 6 — Plano dos testes de concorrência

- **Sugestão da IA:** um único arquivo de teste com vários cenários de concorrência misturados
  (fora de ordem, debounce, resposta antiga durante a janela, falha final).
- **Decisão:** separar em dois testes distintos:
  - (a) respostas fora de ordem com timers falsos, em que a mais antiga responde depois da mais
    nova;
  - (b) debounce gerando uma única chamada.
  
  No teste (a), demonstrar que ele protege de fato: remover temporariamente a flag de ignorar,
  mostrar o teste falhando e restaurar a flag.
- **Motivo:** um teste que nunca foi visto falhando
  não prova que detecta o bug. Separar os testes deixa claro qual garantia cada um cobre.

---

## Etapa 1 → Etapa 2 (26/11/2026)

### Linter do template e regra de dependências dos hooks

- **Contexto:** a especificação previa manter o ESLint do template (P10). Ao criar o projeto, a IA
  verificou que o template atual (`create-vite` 9.4.0, `react-ts`) traz o **oxlint** no lugar do
  ESLint. O oxlint foi mantido, porque a intenção da P10 era ficar com o linter que o template
  fornece.
- **Sugestão da IA:** a configuração do template ativa `react/rules-of-hooks`, mas não
  `react/exhaustive-deps`. A IA propôs ativá-la, porque a listagem depende de um `useEffect` com
  flag de ignorar e debounce, e uma dependência esquecida faria o efeito usar parâmetros antigos.
- **Decisão do responsável:** **aprovada**. Ativar `react/exhaustive-deps`, rodar o lint e
  registrar em commit separado (`chore: enable exhaustive-deps lint rule`).
- **Motivo:** dito pelo responsável ao aprovar. É uma decisão explícita sobre a ferramenta,
  justificada pelo requisito de concorrência.

---

## Etapa 4 (27/11/2026)

### Calibração do debounce do filtro (300–400 ms)

- **Pedido do responsável:** começar com 300 ms, testar de 300 a 400 ms com a aplicação rodando
  e anotar aqui o valor escolhido.
- **Como foi medido:**
  - no navegador (WebKit), com a API real no modo padrão;
  - sequências de 3 cliques no filtro, com intervalos de 250, 320, 370 e 420 ms;
  - 3 repetições para cada combinação de debounce e intervalo.

  | Debounce | 250 ms | 320 ms | 370 ms | 420 ms | Espera média do último clique até a tabela atualizar |
  |---|---|---|---|---|---|
  | 300 ms | 1 chamada | 3 chamadas | 3 chamadas | 3 chamadas | 863 ms (680–1035) |
  | 350 ms | 1 | 1 | 3 | 3 | 929 ms (726–1122) |
  | 400 ms | 1 | 1 | 1 | 3 | 971 ms (756–1123) |

  A espera inclui a latência proposital da API (300–800 ms).
- **Valor escolhido: 300 ms.** É uma escolha da IA com base na medição, e o responsável pode
  ajustá-la.
- **Motivo:**
  - O debounce é pago em **toda** troca de filtro, inclusive no clique único, que é o caso mais
    comum.
  - Subir para 350 ou 400 ms só economiza requisições quando os cliques ficam entre 300 e 400 ms
    de distância.
  - A correção da tela não depende do debounce: as respostas extras são descartadas pela flag de
    ignorar. Nas medições, a tabela terminou no último filtro com qualquer um dos três valores.

### Ambiente de teste no navegador (registro técnico)

- Os primeiros testes de cliques rápidos mostraram 3 chamadas para cliques a 80 ms de distância.
- **Causa:** o WebKit segura em 1 s os timers de páginas ocultas, e a janela da ferramenta de
  teste é oculta. Os intervalos reais medidos foram de ~1000 ms, e não de 80 ms.
- A economia de timers foi desligada **somente na ferramenta de teste** (fora do repositório). Com
  isso, os cliques rápidos passaram a gerar 1 chamada, que sai cerca de 306 ms após o último
  clique.
- Nenhum código da aplicação foi alterado por causa disso.

## Etapa 7 — defeitos do código gerado, encontrados no teste no navegador

- **Foco após "Sim" na confirmação:**
  - Primeira versão: o painel e a confirmação eram irmãos.
  - O teste mostrou que o foco ia para o `<body>`, e não para o botão que abre o painel (então "+ Cadastrar lead", hoje "+ Novo lead"). O painel
    tentava devolver o foco enquanto a confirmação ainda deixava a página inerte.
  - Correção: a confirmação passou a ser filha do painel, e o `keydown` dela não propaga.
- **`scrollbar-gutter: stable` (sugestão da própria IA, revertida):**
  - Foi adicionado para evitar que o layout deslocasse ao travar a rolagem.
  - A captura de tela mostrou uma faixa de 15 px do fundo ao lado do painel.
  - Uma tentativa de compensar com `right` negativo não funcionou, porque o navegador recorta
    essa faixa.
  - A regra foi removida (detalhes na especificação, §15).
  - **Atualização (redesenho de 27/11/2026):** a regra voltou, com a faixa pintada na cor do
    painel e o painel avançando sobre ela. Testado à mão pelo responsável no Safari: sem faixa
    nem pulo no painel.
- **Limitação da ferramenta de teste:**
  - A captura fora da tela não avança animações CSS. Na primeira medição, o painel parecia
    deslocado (`x=1265`).
  - Para medir a posição final, a animação foi desligada **só no script de teste**.
  - O efeito de desfoque (`backdrop-filter`) não apareceu na captura, então não foi verificado
    visualmente.

## Aprovação da Etapa 7 (27/11/2026)

### Rótulo do botão que abre o painel

- **Sugestão da IA:** "+ Cadastrar lead", porque o pedido da Etapa 7 chamou o botão de
  "Cadastrar". A especificação (§5.1) previa "+ Novo lead".
- **Decisão do responsável:** **recusada**. O rótulo ficou "+ Novo lead", como na especificação.
- **Motivo:** motivo não registrado na hora.

## Etapa 8 → mudança da P12: máscara de telefone (27/11/2026)

- **Decisão anterior (P12):** telefone só obrigatório, em texto livre, sem máscara nem formatação.
- **Nova decisão:** **do responsável**, tomada depois de testar o formulário na mão. O telefone
  passa a ter máscara automática, sem biblioteca: `formatPhone()` pura em `src/utils/phone.ts`,
  formato `(DD) 9999-9999` ou `(DD) 99999-9999`, validação de 10 ou 11 dígitos e envio do texto
  formatado. Os textos das mensagens também foram definidos pelo responsável.
- **Motivo:** dito pelo responsável. No teste na mão, o campo de telefone aceitava letras.
- **Feito pela IA:** a implementação e os testes unitários da `formatPhone`. Detalhes escolhidos pela
  IA estão na §16 da especificação (`inputMode`, `autoComplete="tel-national"`, hífen só com dígito
  depois dele).
- **Limitação conhecida:** ao editar no meio do número, o cursor pula para o fim do campo, porque o
  React reescreve o valor a cada alteração. Apagar um caractere da máscara (parêntese, espaço ou
  hífen) não tem efeito, porque a máscara o recoloca. Não foi tratado, para manter a máscara simples.

## Revisão final — defeito encontrado no teste manual do responsável (27/11/2026)

### Foco não voltava ao botão "+ Novo lead" ao fechar o painel

- **Como foi encontrado:** no teste à mão do responsável, no Safari. Ele abriu o painel com o
  clique do mouse, fechou com o X e apertou Enter: nada aconteceu. O responsável **isolou a
  condição**: só acontece quando o painel é aberto com o clique do mouse no Safari; aberto pelo
  teclado, funciona.
- **Defeito do código gerado pela IA:** o `SidePanel` devolvia o foco a `document.activeElement`,
  guardado ao abrir. No Safari, o clique do mouse não foca o botão, e o elemento guardado era o
  `<body>`.
- **Causa:** confirmada pela leitura do código. A IA **não** testou no Safari.
- **Correção:** proposta pela IA e aprovada pelo responsável. O painel passou a receber a referência
  do botão que o abriu (`returnFocusRef`). Um teste automático foi escrito antes da correção, falhou
  com o código anterior e passou com a correção (especificação, §19).


## Reformulação somente visual com ChatGPT em 27 de novembro de 2026

- **Escopo definido pelo responsável:** alterar apenas aparência e registrar todas as mudanças
  em um documento. Nenhuma funcionalidade deve ser acrescentada, removida ou modificada.
- **Uso de IA:** leitura do frontend e do manual, extração fiel dos símbolos oficiais, proposta
  e aplicação de estilos, revisão do diff e preparação do registro de alterações visuais.
- **Correção solicitada pelo responsável:** os primeiros conceitos do painel comprimiam a
  tabela. Essa representação foi recusada e corrigida: o painel cobre a página sem deslocar
  ou redimensionar a tabela. O frontend já usava o diálogo modal correto, que foi preservado.
- **Limite aplicado:** o seletor de tema aparecia nos conceitos, mas não existia no frontend.
  Não foi acrescentado no redesenho: nele, os dois temas eram tratados apenas por CSS e pela
  preferência do sistema. O botão veio depois, como funcionalidade pedida pelo responsável (abaixo).
- **Preservações:** dependências, fontes locais, hooks, API, validações, máscara, mensagens,
  filtros, paginação e fluxos de foco/descarte/cadastro permanecem como recebidos.
- **Registro e evidências:** [Registro de alterações visuais](Registro_alteracoes_visuais_RabbITech.docx).
  O documento distingue verificações realizadas de limitações e observações fora do escopo.
- **Commit e atribuição:** o commit `6786510` (`style: apply RabbITech visual redesign`) aplica o
  CSS e a identidade da marca produzidos no ChatGPT e revisados pelo responsável. O Claude Code
  conferiu, aplicou e commitou esses arquivos, por isso o commit leva o trailer
  `Co-Authored-By: Claude Opus 5.5`. O trailer registra quem fez o commit, não quem escreveu o
  CSS. O histórico do git não foi reescrito.

## Botão de tema claro/escuro (27/11/2026)

- **Pedido do responsável**, depois do redesenho: um botão de tema no canto superior direito do
  cabeçalho. Os requisitos foram definidos por ele: seguir o sistema sem escolha salva,
  `localStorage` com try/catch, `data-theme` no `<html>` antes da renderização, CSS sem duplicar os
  tokens, botão acessível, componente pequeno, testes e commits separados.
- **Ajustes pedidos pelo responsável na proposta da IA:** conferir com grep se
  `prefers-color-scheme` aparecia em outro CSS (só no `global.css`); definir também
  `color-scheme` no `<html>` junto com o `data-theme`; atualizar os textos que diziam "tema só por
  CSS, sem JavaScript".
- **Feito pela IA:** implementação (`ThemeToggle`, `src/utils/theme.ts`, script inline no
  `index.html`, bloco escuro do `global.css` trocado de `@media` para `:root[data-theme='dark']`) e
  testes (especificação, §21). O teste do storage indisponível foi visto falhando ao tirar o
  try/catch da leitura, e o try/catch foi restaurado.
- **Limitação dos testes:** o jsdom não tem `matchMedia`; os testes usam um substituto mínimo. O
  script inline é executado a partir do texto do `index.html`, o que prova a lógica, mas não a
  ordem de carregamento no navegador real. A ausência de "piscada" depende do teste manual.

## Setas na confirmação de descarte (27/11/2026)

- **Pedido do responsável:** ← e → movem o foco entre "Não" e "Sim", o Enter ativa o botão
  focado, e as regras de foco inicial, Esc, clique fora e devolução do foco não mudam.
- **Decisão do responsável na proposta da IA:** a IA perguntou se as setas davam a volta nas
  pontas. O responsável decidiu que não: → em "Sim" e ← em "Não" não fazem nada.
- **Feito pela IA:** o teste antes da implementação (os 2 testes das setas falharam com o código
  anterior) e a implementação no `ConfirmDialog` (especificação, §22).
