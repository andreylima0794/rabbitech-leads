/**
 * Testes do cadastro: o LeadForm ligado ao useLeadForm, SEM o SidePanel.
 *
 * O jsdom não implementa showModal()/close() do <dialog> (verificado na
 * Etapa 6), então o formulário é renderizado direto, com um botão de envio
 * fora do <form> ligado por `form=`, como no rodapé do painel. O comportamento
 * do <dialog> fica no roteiro manual.
 *
 * Só o `fetch` é simulado, e só aqui. A aplicação sempre usa a API real.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useLeadForm } from '../hooks/useLeadForm'
import {
  CREATE_LEAD_NETWORK_ERROR_MESSAGE,
  CREATE_LEAD_SERVER_ERROR_MESSAGE,
} from '../services/leadsApi'
import type { Lead } from '../types/lead'
import { VALIDATION_MESSAGES } from '../utils/validation'
import { LeadForm } from './LeadForm'

const FORM_ID = 'lead-form-test'

/** O formulário com o hook real e um botão de envio como o do painel. */
function LeadFormHarness() {
  const form = useLeadForm()
  return (
    <>
      <LeadForm
        id={FORM_ID}
        values={form.values}
        errors={form.errors}
        status={form.status}
        submitError={form.submitError}
        createdLead={form.createdLead}
        onFieldChange={form.setField}
        onSubmit={form.submit}
      />
      <button type="submit" form={FORM_ID} disabled={form.status !== 'idle'}>
        Cadastrar
      </button>
    </>
  )
}

const CREATED_LEAD: Lead = {
  id: 'lead_999',
  nome: 'Ana Souza',
  email: 'ana@empresa.com',
  telefone: '(42) 99999-8888',
  origem: 'Site',
  status: 'Novo',
  criadoEm: '2026-11-27T12:00:00Z',
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const created = () => jsonResponse(201, { data: CREATED_LEAD })
const badRequest = (message: string) =>
  jsonResponse(400, { error: { code: 'INVALID_INPUT', message } })
const serverError = () =>
  jsonResponse(500, { error: { code: 'INTERNAL_ERROR', message: 'Falha simulada.' } })

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

function setup() {
  const user = userEvent.setup()
  render(<LeadFormHarness />)
  return {
    user,
    nome: screen.getByLabelText('Nome'),
    email: screen.getByLabelText('E-mail'),
    telefone: screen.getByLabelText('Telefone'),
    submitButton: screen.getByRole('button', { name: 'Cadastrar' }),
  }
}

type Fields = ReturnType<typeof setup>

async function fillValidLead({ user, nome, email, telefone }: Fields) {
  await user.type(nome, 'Ana Souza')
  await user.type(email, 'ana@empresa.com')
  await user.type(telefone, '42999998888')
  await user.click(screen.getByLabelText('Site'))
}

/** Os valores digitados continuam nos campos. */
function expectValuesKept({ nome, email, telefone }: Fields) {
  expect(nome).toHaveValue('Ana Souza')
  expect(email).toHaveValue('ana@empresa.com')
  expect(telefone).toHaveValue('(42) 99999-8888')
  expect(screen.getByLabelText('Site')).toBeChecked()
}

describe('LeadForm — validação', () => {
  it('só mostra erros depois do primeiro envio e, a partir dele, em tempo real', async () => {
    const fields = setup()
    const { user, nome, email } = fields

    // Antes do primeiro envio: digitar e apagar não mostra erro.
    await user.type(nome, 'x')
    await user.clear(nome)
    expect(screen.queryByText(VALIDATION_MESSAGES.nomeRequired)).not.toBeInTheDocument()

    // Envio vazio: um erro em cada campo, foco no primeiro, nenhuma chamada.
    await user.click(fields.submitButton)
    expect(screen.getByText(VALIDATION_MESSAGES.nomeRequired)).toBeInTheDocument()
    expect(screen.getByText(VALIDATION_MESSAGES.emailRequired)).toBeInTheDocument()
    expect(screen.getByText(VALIDATION_MESSAGES.telefoneRequired)).toBeInTheDocument()
    expect(screen.getByText(VALIDATION_MESSAGES.origemRequired)).toBeInTheDocument()
    expect(nome).toHaveFocus()
    expect(nome).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).not.toHaveBeenCalled()

    // Tempo real: o erro some ao corrigir e muda de mensagem conforme o valor.
    await user.type(nome, 'Ana')
    expect(screen.queryByText(VALIDATION_MESSAGES.nomeRequired)).not.toBeInTheDocument()
    expect(nome).not.toHaveAttribute('aria-invalid')

    await user.type(email, 'ana')
    expect(screen.getByText(VALIDATION_MESSAGES.emailInvalid)).toBeInTheDocument()
    await user.type(email, '@empresa.com')
    expect(screen.queryByText(VALIDATION_MESSAGES.emailInvalid)).not.toBeInTheDocument()

    // Só espaços contam como vazio.
    await user.clear(nome)
    await user.type(nome, '   ')
    expect(screen.getByText(VALIDATION_MESSAGES.nomeRequired)).toBeInTheDocument()
  })

  it('barra o envio com e-mail inválido e leva o foco ao campo', async () => {
    const fields = setup()
    await fillValidLead(fields)
    await fields.user.clear(fields.email)
    await fields.user.type(fields.email, 'ana@empresa')

    await fields.user.click(fields.submitButton)

    expect(screen.getByText(VALIDATION_MESSAGES.emailInvalid)).toBeInTheDocument()
    expect(fields.email).toHaveFocus()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('LeadForm — envio', () => {
  it('400: mostra a mensagem do servidor como veio, sem "Tentar de novo", e mantém os valores', async () => {
    const serverMessage = 'Já existe um lead com este e-mail.'
    fetchMock.mockResolvedValueOnce(badRequest(serverMessage))
    const fields = setup()
    await fillValidLead(fields)

    await fields.user.click(fields.submitButton)

    expect(await screen.findByRole('alert')).toHaveTextContent(serverMessage)
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()
    expectValuesKept(fields)
  })

  it('500: mostra o texto fixo com "Tentar de novo", mantém os valores e reenvia', async () => {
    fetchMock.mockResolvedValueOnce(serverError()).mockResolvedValueOnce(created())
    const fields = setup()
    await fillValidLead(fields)

    await fields.user.click(fields.submitButton)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(CREATE_LEAD_SERVER_ERROR_MESSAGE)
    // A mensagem interna do servidor não aparece para o usuário.
    expect(alert).not.toHaveTextContent('Falha simulada.')
    expectValuesKept(fields)

    await fields.user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Novo')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    // O "Tentar de novo" reenvia os mesmos dados.
    expect(fetchMock.mock.calls[1][1]?.body).toBe(fetchMock.mock.calls[0][1]?.body)
  })

  it('falha de rede: mostra o texto fixo com "Tentar de novo" e mantém os valores', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const fields = setup()
    await fillValidLead(fields)

    await fields.user.click(fields.submitButton)

    expect(await screen.findByRole('alert')).toHaveTextContent(CREATE_LEAD_NETWORK_ERROR_MESSAGE)
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
    expectValuesKept(fields)
  })

  it('sucesso: envia os valores sem espaços nas pontas e mostra o status "Novo"', async () => {
    fetchMock.mockResolvedValueOnce(created())
    const fields = setup()
    await fillValidLead(fields)
    await fields.user.type(fields.nome, '  ') // espaço no fim, removido no envio

    await fields.user.click(fields.submitButton)

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('Lead Ana Souza cadastrado com status Novo.')
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument()

    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/leads$/)
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      nome: 'Ana Souza',
      email: 'ana@empresa.com',
      telefone: '(42) 99999-8888', // o texto formatado pela máscara
      origem: 'Site',
    })
  })

  it('dois envios seguidos geram uma só chamada', async () => {
    // A resposta só chega quando o teste mandar: o primeiro envio fica em andamento.
    let respond: (response: Response) => void = () => {}
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          respond = resolve
        }),
    )
    const fields = setup()
    await fillValidLead(fields)
    const form = fields.nome.closest('form')
    if (!form) throw new Error('formulário não encontrado')

    // Dois envios no mesmo instante, sem render entre eles (como dois Enter
    // muito rápidos). O botão desabilitado não ajuda aqui: quem barra o
    // segundo é a guarda do hook.
    act(() => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fields.submitButton).toBeDisabled()

    // Durante o envio, outro envio também é ignorado.
    act(() => {
      fireEvent.submit(form)
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await act(async () => respond(created()))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Novo'))
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
