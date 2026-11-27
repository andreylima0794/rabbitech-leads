/**
 * Testes de concorrência da listagem, pela TELA (o que o usuário vê).
 *
 * O `fetch` é simulado apenas aqui, com respostas que demoram tempos
 * diferentes por filtro. Os timers são falsos (vi.useFakeTimers): o teste
 * decide a ordem em que as respostas chegam avançando o relógio, sem
 * depender de tempo real. A aplicação continua usando a API real.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { FILTER_DEBOUNCE_MS } from './config'
import type { Lead, LeadsPage, LeadStatus } from './types/lead'

/** Atraso de resposta (ms) por filtro. Novo é o mais lento de propósito. */
const RESPONSE_DELAY_MS: Record<string, number> = {
  Todos: 50,
  Novo: 1000,
  'Em contato': 200,
  Convertido: 100,
}

function fakeLead(status: LeadStatus, index: number, label: string): Lead {
  return {
    id: `${label}-${index}`,
    nome: `Lead ${label} ${index}`,
    email: `lead${index}@${label.toLowerCase().replace(' ', '')}.test`,
    telefone: '(11) 90000-0000',
    origem: 'Site',
    status,
    criadoEm: '2025-06-15T11:42:00Z',
  }
}

/** Monta a página que a API devolveria para a URL pedida. */
function pageFor(url: string): LeadsPage {
  const params = new URL(url).searchParams
  const status = params.get('status')
  const label = status ?? 'Todos'
  const leadStatus: LeadStatus =
    status === 'Em contato' || status === 'Convertido' ? status : 'Novo'
  const items = [1, 2, 3].map((index) => fakeLead(leadStatus, index, label))
  return { items, page: Number(params.get('page')), limit: 10, total: items.length, totalPages: 1 }
}

/** fetch simulado: responde 200 com `{ data }` depois do atraso do filtro. */
const fetchMock = vi.fn((input: RequestInfo | URL) => {
  const url = String(input)
  const status = new URL(url).searchParams.get('status') ?? 'Todos'
  return new Promise<Response>((resolve) => {
    setTimeout(() => {
      resolve(
        new Response(JSON.stringify({ data: pageFor(url) }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    }, RESPONSE_DELAY_MS[status])
  })
})

/** Avança o relógio falso e deixa as promessas resolvidas atualizarem a tela. */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

function clickFilter(name: LeadStatus | 'Todos') {
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(`^${name}`) }))
}

/** Nomes nas linhas da tabela (ignora o esqueleto de carregamento). */
function rowNames(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1) // cabeçalho
    .map((row) => row.querySelector('td')?.textContent ?? '')
    .filter(Boolean)
}

function requestedStatuses(): (string | null)[] {
  return fetchMock.mock.calls.map(([input]) => new URL(String(input)).searchParams.get('status'))
}

beforeEach(() => {
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
  // Só os timers são falsos; o resto (Promise, Response) é real.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

describe('listagem — concorrência', () => {
  it('(a) resposta antiga que chega DEPOIS da mais nova não sobrescreve a tela', async () => {
    render(<App />)
    await advance(RESPONSE_DELAY_MS.Todos)
    expect(rowNames()).toEqual(['Lead Todos 1', 'Lead Todos 2', 'Lead Todos 3'])

    // 1ª consulta: Novo (lenta, 1000 ms). Passa o debounce para a requisição sair.
    clickFilter('Novo')
    await advance(FILTER_DEBOUNCE_MS)
    // 2ª consulta: Convertido (rápida, 100 ms).
    clickFilter('Convertido')
    await advance(FILTER_DEBOUNCE_MS)
    expect(requestedStatuses()).toEqual([null, 'Novo', 'Convertido'])

    // A 2ª (mais nova) responde primeiro…
    await advance(RESPONSE_DELAY_MS.Convertido)
    expect(rowNames()).toEqual(['Lead Convertido 1', 'Lead Convertido 2', 'Lead Convertido 3'])

    // …e a 1ª (mais antiga) responde DEPOIS. Ela tem de ser ignorada.
    // (o relógio passa do instante em que a resposta de Novo é entregue)
    await advance(RESPONSE_DELAY_MS.Novo)
    expect(fetchMock).toHaveBeenCalledTimes(3) // nenhuma chamada extra

    expect(rowNames()).toEqual(['Lead Convertido 1', 'Lead Convertido 2', 'Lead Convertido 3'])
    expect(screen.getByRole('radio', { name: /^Convertido/ })).toBeChecked()
    expect(screen.getByText('3 leads')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('') // nada carregando
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('(b) cliques rápidos no filtro geram uma única chamada, com o último filtro', async () => {
    render(<App />)
    await advance(RESPONSE_DELAY_MS.Todos)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // Três cliques, 100 ms entre eles (dentro da janela de debounce).
    clickFilter('Novo')
    // O carregando aparece no clique, sem esperar o debounce.
    expect(screen.getByRole('status')).toHaveTextContent('Carregando')
    await advance(100)
    clickFilter('Em contato')
    await advance(100)
    clickFilter('Convertido')

    // Até 1 ms antes do fim da janela contada a partir do ÚLTIMO clique: nenhuma chamada nova.
    await advance(FILTER_DEBOUNCE_MS - 1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // Ao fim da janela, sai exatamente uma chamada — com o último filtro e a página 1.
    await advance(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const lastUrl = new URL(String(fetchMock.mock.calls[1][0]))
    expect(lastUrl.searchParams.get('status')).toBe('Convertido')
    expect(lastUrl.searchParams.get('page')).toBe('1')

    await advance(RESPONSE_DELAY_MS.Convertido)
    expect(rowNames()).toEqual(['Lead Convertido 1', 'Lead Convertido 2', 'Lead Convertido 3'])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

// ---------------------------------------------------------------------------
// Paginação, linhas durante o carregamento e "Tentar de novo" da listagem.
// Um `fetch` simulado próprio, com 3 páginas, que pode responder 500 de propósito.
// ---------------------------------------------------------------------------

const PAGED_DELAY_MS = 100
const PAGED_TOTAL_PAGES = 3

/** Respostas 500 programadas, consumidas na ordem das chamadas. */
let pagedFailures: boolean[] = []

const pagedFetchMock = vi.fn((input: RequestInfo | URL) => {
  const params = new URL(String(input)).searchParams
  const label = params.get('status') ?? 'Todos'
  const page = Number(params.get('page'))
  const fail = pagedFailures.shift() ?? false
  return new Promise<Response>((resolve) => {
    setTimeout(() => {
      if (fail) {
        resolve(
          new Response(
            JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'Falha simulada.' } }),
            { status: 500, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        return
      }
      const leadStatus: LeadStatus =
        label === 'Em contato' || label === 'Convertido' ? label : 'Novo'
      const items = [1, 2].map((index) => fakeLead(leadStatus, index, `${label} p${page}`))
      const data: LeadsPage = {
        items,
        page,
        limit: 10,
        total: PAGED_TOTAL_PAGES * 10,
        totalPages: PAGED_TOTAL_PAGES,
      }
      resolve(
        new Response(JSON.stringify({ data }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    }, PAGED_DELAY_MS)
  })
})

function lastRequest(): URLSearchParams {
  const calls = pagedFetchMock.mock.calls
  return new URL(String(calls[calls.length - 1][0])).searchParams
}

function clickPage(page: number) {
  fireEvent.click(screen.getByRole('button', { name: `Página ${page}` }))
}

describe('listagem — paginação e falhas', () => {
  beforeEach(() => {
    pagedFailures = []
    pagedFetchMock.mockClear()
    vi.stubGlobal('fetch', pagedFetchMock)
  })

  it('trocar o filtro a partir da página 2 consulta a página 1', async () => {
    render(<App />)
    await advance(PAGED_DELAY_MS)

    clickPage(2)
    await advance(PAGED_DELAY_MS)
    expect(lastRequest().get('page')).toBe('2')
    expect(rowNames()).toEqual(['Lead Todos p2 1', 'Lead Todos p2 2'])

    clickFilter('Novo')
    await advance(FILTER_DEBOUNCE_MS)
    expect(lastRequest().get('status')).toBe('Novo')
    expect(lastRequest().get('page')).toBe('1')

    await advance(PAGED_DELAY_MS)
    expect(rowNames()).toEqual(['Lead Novo p1 1', 'Lead Novo p1 2'])
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('ao trocar de página, as linhas anteriores continuam na tela durante o carregamento', async () => {
    render(<App />)
    await advance(PAGED_DELAY_MS)
    expect(rowNames()).toEqual(['Lead Todos p1 1', 'Lead Todos p1 2'])

    clickPage(2)
    await advance(PAGED_DELAY_MS - 1) // a resposta ainda não chegou

    // A lista não fica vazia: as linhas da página 1 continuam, marcadas como ocupadas.
    expect(screen.getByRole('status')).toHaveTextContent('Carregando')
    expect(rowNames()).toEqual(['Lead Todos p1 1', 'Lead Todos p1 2'])
    expect(screen.getByRole('table').closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true')

    await advance(1)
    expect(rowNames()).toEqual(['Lead Todos p2 1', 'Lead Todos p2 2'])
    expect(screen.getByRole('status')).toHaveTextContent('')
  })

  it('"Tentar de novo" depois de uma falha traz a lista de volta', async () => {
    render(<App />)
    await advance(PAGED_DELAY_MS)

    // A página 2 falha com 500.
    pagedFailures = [true]
    clickPage(2)
    await advance(PAGED_DELAY_MS)

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar todos os leads (página 2).')
    // Os dados da página 1 continuam na tela enquanto isso.
    expect(rowNames()).toEqual(['Lead Todos p1 1', 'Lead Todos p1 2'])

    fireEvent.click(within(alert).getByRole('button', { name: 'Tentar de novo' }))
    await advance(PAGED_DELAY_MS)

    expect(lastRequest().get('page')).toBe('2')
    expect(rowNames()).toEqual(['Lead Todos p2 1', 'Lead Todos p2 2'])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(pagedFetchMock).toHaveBeenCalledTimes(3)
  })
})

// ---------------------------------------------------------------------------
// Painel: o foco volta ao botão que o abriu (defeito da §13.9).
// O jsdom não implementa showModal()/close() do <dialog> (Q7). Aqui entra um
// substituto mínimo, só neste bloco: abre e fecha pelo atributo `open`.
// ---------------------------------------------------------------------------

describe('painel — foco ao fechar', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open')
    }
  })

  afterEach(() => {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  })

  it('aberto por clique (que não dá foco ao botão, como no Safari), devolve o foco ao "+ Novo lead"', async () => {
    render(<App />)
    await advance(RESPONSE_DELAY_MS.Todos)

    const trigger = screen.getByRole('button', { name: '+ Novo lead' })
    // fireEvent.click não foca o botão: o mesmo que o clique do mouse no Safari.
    fireEvent.click(trigger)
    expect(trigger).not.toHaveFocus()
    expect(screen.getByLabelText('Nome')).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(trigger).toHaveFocus()
  })
})
