# RabbITech API (processo seletivo)

API local usada em dois testes do processo: a **Semana 2** consome `/leads` e a **Semana 4**
carrega os dados de vendas por `/sales.csv`.

Não precisa instalar nada: só Node 20.19 ou superior. Sem dependências, sem build.

```bash
node src/server.js       # ou: npm start
```

Sobe em `http://localhost:3001`. Para conferir se está no ar: `curl http://localhost:3001/health`.

---

## Comportamento proposital

Esta API **é lenta e falha de vez em quando, de propósito**. Isso não é bug:

- toda resposta de `/leads` demora entre **300 e 800 ms**;
- cerca de **10% das chamadas a `/leads` respondem 500** com o corpo de erro padrão.

`/health` e `/sales.csv` nunca falham nem sofrem atraso — servem para você confirmar que o
servidor está de pé quando desconfiar.

Se precisar trabalhar sem as falhas em algum momento (para isolar um problema seu, por
exemplo), rode `npm run start:estavel`. **A entrega, porém, será avaliada com a API no modo
padrão** — sua tela precisa aguentar os 500.

Variáveis de ambiente: `PORT` (3001), `FAIL_RATE` (0.1), `MIN_DELAY` (300), `MAX_DELAY` (800).

---

## Contrato

Toda resposta JSON vem em um envelope. Sucesso:

```json
{ "data": { "...": "..." } }
```

Erro, em qualquer status (400, 404, 413, 500):

```json
{ "error": { "code": "INVALID_INPUT", "message": "Informe um e-mail válido." } }
```

Códigos usados: `INVALID_INPUT`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE`, `NOT_FOUND`,
`INTERNAL_ERROR`.

### `GET /leads`

Parâmetros: `page` (padrão 1), `limit` (padrão 10, máximo 50) e `status`
(`Novo`, `Em contato` ou `Convertido`). Status desconhecido devolve 400.

```bash
curl "http://localhost:3001/leads?page=2&limit=10&status=Novo"
```

```json
{
  "data": {
    "items": [
      {
        "id": "lead_007",
        "nome": "Larissa Fontes",
        "email": "larissa.fontes@vertice.io",
        "telefone": "(41) 98123-4567",
        "origem": "Indicação",
        "status": "Novo",
        "criadoEm": "2025-06-15T11:42:00Z"
      }
    ],
    "page": 2,
    "limit": 10,
    "total": 18,
    "totalPages": 2
  }
}
```

Os leads vêm ordenados do mais recente para o mais antigo. A base tem 42 registros.

### `POST /leads`

Corpo JSON com `nome`, `email`, `telefone` e `origem`. O `status` é opcional e vale `Novo`
quando ausente.

```bash
curl -X POST http://localhost:3001/leads \
  -H 'Content-Type: application/json' \
  -d '{"nome":"Fulano de Tal","email":"fulano@empresa.com","telefone":"(11) 91234-5678","origem":"Site"}'
```

Responde 201 com `{ "data": { ...lead } }`. Recusa com 400 e `INVALID_INPUT` quando falta
campo obrigatório, o e-mail é inválido, a origem não é uma das três, ou o e-mail já existe.

Os leads criados ficam **em memória**: reiniciar o servidor volta aos 42 originais.

### `GET /sales.csv`

Devolve a base bruta de vendas (232 linhas, com duplicatas, nulos e datas em formatos
diferentes) como `text/csv`. É a mesma base do arquivo `vendas_brutas.csv` entregue em
anexo — use a que preferir.

### `GET /health`

`{ "data": { "status": "ok", "leads": 42 } }`. Nunca falha.
