# Uso de IA

Ferramenta: **Claude Code** (modelo Claude Opus 5.5), usado como assistente no terminal.

Este arquivo registra, em ordem cronológica, as sugestões da IA que o responsável **recusou ou
corrigiu**, com o motivo. Só entram decisões que realmente aconteceram.

---

## Especificação — rodada 1 → decisões P1–P17 (26/11/2026)

### P2 — Fechar o painel ao clicar fora

- **Sugestão da IA:** não fechar ao clicar fora, para evitar a perda acidental de dados.
- **Decisão:** fechar também por clique fora, além de X, Cancelar e Esc. Se houver dados
  digitados, qualquer tentativa de fechar pede uma confirmação Sim/Não. Sem dados, fecha direto.
- **Motivo** *(inferido pela IA, aguardando confirmação do responsável)*: a confirmação já protege os dados e mantém o comportamento esperado de um painel
  sobreposto.

### P13 — Mensagem de sucesso do cadastro

- **Sugestão da IA:** fechar o painel imediatamente após o 201 e mostrar um *toast* na página.
- **Decisão:** mostrar a mensagem de sucesso **dentro do painel**, informando o status "Novo", por
  1–1,5 s (constante nomeada). Só então fechar e recarregar a lista na página 1, mantendo o
  filtro.
- **Motivo** *(inferido pela IA, aguardando confirmação do responsável)*: o usuário vê a confirmação no mesmo lugar onde agiu, antes do painel sumir.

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
  
  Registrar a limitação teórica e documentar que, **nesta API**, o responsável verificou por HTTP
  que a falha ocorre antes da gravação, sem generalizar para outros servidores.
- **Motivo** *(parcialmente inferido pela IA, aguardando confirmação)*: a mensagem de erro interna não é adequada ao usuário, e a limitação precisa ser
  descrita com base em verificação real, não em suposição.

### P17 — Testes automatizados

- **Sugestão da IA:** não adicionar testes automatizados, só um roteiro de teste manual, por
  escopo.
- **Decisão:** implementar testes com Vitest e Testing Library cobrindo concorrência, validação e
  erros de cadastro, além do roteiro manual.
- **Motivo** *(inferido pela IA, aguardando confirmação do responsável)*: a concorrência é o requisito mais crítico e precisa de comprovação reproduzível.

---

## Especificação — rodada 2 → decisões Q1–Q9 (26/11/2026)

### Q9 — Mensagem fixa de falha de rede no cadastro

- **Sugestão da IA:** "Não foi possível se comunicar com o servidor. Verifique a conexão e tente
  novamente."
- **Decisão:** aprovar as mensagens fixas só se estiverem em português, **não culparem o usuário**
  e orientarem a tentar novamente. O texto foi reescrito sem o "verifique a conexão".
- **Motivo:** dito pelo responsável. A mensagem não deve atribuir a falha ao usuário.

### Etapa 6 — Plano dos testes de concorrência

- **Sugestão da IA:** um único arquivo de teste com vários cenários de concorrência misturados
  (fora de ordem, debounce, resposta antiga durante a janela, falha final).
- **Decisão:** separar em dois testes distintos:
  - (a) respostas fora de ordem com timers falsos, em que a mais antiga responde depois da mais
    nova;
  - (b) debounce gerando uma única chamada.
  
  No teste (a), demonstrar que ele protege de fato: remover temporariamente a flag de ignorar,
  mostrar o teste falhando e restaurar a flag.
- **Motivo** *(inferido pela IA, aguardando confirmação)*: um teste que nunca foi visto falhando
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
