/**
 * Tipos do domínio e do contrato da RabbITech API (docs/api/README.md).
 */

export type LeadStatus = 'Novo' | 'Em contato' | 'Convertido'

export type LeadOrigem = 'Site' | 'Indicação' | 'Evento'

export interface Lead {
  id: string
  nome: string
  email: string
  telefone: string
  origem: LeadOrigem
  status: LeadStatus
  /** Data ISO 8601 em UTC, ex.: "2025-06-15T11:42:00Z". */
  criadoEm: string
}

/** Corpo do POST /leads. O status é omitido: o servidor assume "Novo". */
export type NewLead = Pick<Lead, 'nome' | 'email' | 'telefone' | 'origem'>

/** Filtro da tela. "Todos" significa omitir o parâmetro `status` na consulta. */
export type StatusFilter = LeadStatus | 'Todos'

/** Conteúdo de `data` no GET /leads. */
export interface LeadsPage {
  items: Lead[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/** Envelope de sucesso: `{ data: T }`. */
export interface ApiSuccess<T> {
  data: T
}

export const API_ERROR_CODES = [
  'INVALID_INPUT',
  'INVALID_JSON',
  'PAYLOAD_TOO_LARGE',
  'NOT_FOUND',
  'INTERNAL_ERROR',
] as const

export type ApiErrorCode = (typeof API_ERROR_CODES)[number]

/** Envelope de erro, em qualquer status: `{ error: { code, message } }`. */
export interface ApiErrorBody {
  error: {
    code: ApiErrorCode
    message: string
  }
}
