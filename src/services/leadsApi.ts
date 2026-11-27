/**
 * Camada de serviço: o único ponto da aplicação que conhece URLs, `fetch` e
 * os envelopes da RabbITech API.
 *
 * Regras:
 * - `fetch` só rejeita em falha de rede; respostas 4xx/5xx chegam "resolvidas".
 *   Por isso toda resposta passa por `response.ok` antes de ser usada.
 * - Erro HTTP vira `ApiError` (com a mensagem original do servidor, se houver).
 * - Falha de rede (API desligada, CORS, conexão) vira `NetworkError`.
 * - O JSON é lido como `unknown` e validado por type guards — sem `any`.
 */

import { API_BASE_URL, PAGE_SIZE } from '../config'
import {
  API_ERROR_CODES,
  type ApiErrorBody,
  type ApiErrorCode,
  type ApiSuccess,
  type Lead,
  type LeadsPage,
  type NewLead,
  type StatusFilter,
} from '../types/lead'

// ---------------------------------------------------------------------------
// Erros
// ---------------------------------------------------------------------------

/** A API respondeu com status de erro (ou com um corpo fora do contrato). */
export class ApiError extends Error {
  readonly status: number
  /** Código do envelope `{ error }`, ou null se o corpo veio fora do contrato. */
  readonly code: ApiErrorCode | null
  /** Mensagem original do servidor, ou null se ela não veio. */
  readonly serverMessage: string | null

  constructor(status: number, body: ApiErrorBody['error'] | null, detail?: string) {
    super(body?.message ?? detail ?? `A API respondeu com status ${status}.`)
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code ?? null
    this.serverMessage = body?.message ?? null
  }
}

/** A requisição não chegou a ter resposta (API fora do ar, rede, CORS). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Falha de rede ao chamar a API.', { cause })
    this.name = 'NetworkError'
  }
}

// ---------------------------------------------------------------------------
// Type guards do contrato
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return API_ERROR_CODES.some((code) => code === value)
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    isRecord(value) &&
    isRecord(value.error) &&
    isApiErrorCode(value.error.code) &&
    typeof value.error.message === 'string'
  )
}

function isApiSuccess<T>(
  value: unknown,
  isData: (data: unknown) => data is T,
): value is ApiSuccess<T> {
  return isRecord(value) && isData(value.data)
}

/** Checagem mínima: o suficiente para a tela não quebrar com dado fora do contrato. */
function isLead(value: unknown): value is Lead {
  return isRecord(value) && typeof value.id === 'string'
}

function isLeadsPage(value: unknown): value is LeadsPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isLead) &&
    typeof value.page === 'number' &&
    typeof value.limit === 'number' &&
    typeof value.total === 'number' &&
    typeof value.totalPages === 'number'
  )
}

// ---------------------------------------------------------------------------
// Requisição base
// ---------------------------------------------------------------------------

/** Lê o corpo como JSON; devolve null se não houver corpo ou se ele não for JSON. */
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

async function request<T>(
  path: string,
  init: RequestInit | undefined,
  isData: (data: unknown) => data is T,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch (cause) {
    throw new NetworkError(cause)
  }

  const body = await readJson(response)

  if (!response.ok) {
    throw new ApiError(response.status, isApiErrorBody(body) ? body.error : null)
  }

  if (!isApiSuccess(body, isData)) {
    throw new ApiError(response.status, null, 'Resposta da API fora do contrato.')
  }

  return body.data
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export interface ListLeadsParams {
  status: StatusFilter
  page: number
}

/**
 * GET /leads — paginação e filtro feitos no servidor.
 * "Todos" omite o parâmetro `status` (a API lista todos).
 */
export function listLeads({ status, page }: ListLeadsParams): Promise<LeadsPage> {
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
  if (status !== 'Todos') {
    params.set('status', status)
  }
  return request(`/leads?${params.toString()}`, undefined, isLeadsPage)
}

/** POST /leads — responde 201 com o lead criado (status "Novo"). */
export function createLead(newLead: NewLead): Promise<Lead> {
  return request(
    '/leads',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newLead),
    },
    isLead,
  )
}

// ---------------------------------------------------------------------------
// Mensagens para o usuário no cadastro (docs/especificacao.md §8.3)
// ---------------------------------------------------------------------------

export const CREATE_LEAD_SERVER_ERROR_MESSAGE =
  'Não foi possível concluir o cadastro agora. Seus dados continuam preenchidos — tente novamente.'

export const CREATE_LEAD_NETWORK_ERROR_MESSAGE =
  'Não foi possível se comunicar com o servidor no momento. Seus dados continuam preenchidos — tente novamente em instantes.'

export interface UserFacingError {
  message: string
  /** Se a tela deve oferecer "Tentar de novo". */
  canRetry: boolean
}

/**
 * Traduz um erro do cadastro na mensagem exibida ao usuário:
 * - 400 com mensagem do servidor → a mensagem original, sem "Tentar de novo"
 *   (o usuário precisa corrigir algo antes de reenviar);
 * - 5xx → mensagem fixa, com "Tentar de novo";
 * - falha de rede → mensagem fixa, com "Tentar de novo";
 * - outro status com mensagem do servidor → a mensagem original, com "Tentar de novo";
 * - qualquer outro caso → mensagem fixa genérica, com "Tentar de novo".
 */
export function describeCreateLeadError(error: unknown): UserFacingError {
  if (error instanceof NetworkError) {
    return { message: CREATE_LEAD_NETWORK_ERROR_MESSAGE, canRetry: true }
  }
  if (error instanceof ApiError) {
    if (error.status >= 500) {
      return { message: CREATE_LEAD_SERVER_ERROR_MESSAGE, canRetry: true }
    }
    if (error.serverMessage) {
      return { message: error.serverMessage, canRetry: error.status !== 400 }
    }
  }
  return { message: CREATE_LEAD_SERVER_ERROR_MESSAGE, canRetry: true }
}
