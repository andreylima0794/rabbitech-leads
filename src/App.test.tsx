/**
 * Testes de concorrência da listagem, pela TELA (o que o usuário vê).
 *
 * O `fetch` é simulado apenas aqui, com respostas que demoram tempos
 * diferentes por filtro. Os timers são falsos (vi.useFakeTimers): o teste
 * decide a ordem em que as respostas chegam avançando o relógio, sem
 * depender de tempo real. A aplicação continua usando a API real.
 */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
