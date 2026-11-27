/**
 * Validação do cadastro (especificação §8.1).
 *
 * Funções puras: recebem os valores e devolvem as mensagens por campo. A
 * validação daqui só orienta o preenchimento; a API é a validadora final
 * (um 400 dela é exibido como veio).
 */

import type { LeadOrigem } from '../types/lead'
import { PHONE_MIN_DIGITS, phoneDigits } from './phone'

/** Valores do formulário. Origem começa vazia: nenhuma pré-selecionada. */
export interface LeadFormValues {
  nome: string
  email: string
  telefone: string
  origem: LeadOrigem | ''
}

export type LeadFormField = keyof LeadFormValues

export type LeadFormErrors = Partial<Record<LeadFormField, string>>

/** Ordem dos campos na tela: define qual é o "primeiro campo inválido". */
export const LEAD_FORM_FIELDS: readonly LeadFormField[] = ['nome', 'email', 'telefone', 'origem']

export const LEAD_ORIGENS: readonly LeadOrigem[] = ['Site', 'Indicação', 'Evento']

export const VALIDATION_MESSAGES = {
  nomeRequired: 'Informe o nome.',
  emailRequired: 'Informe o e-mail.',
  emailInvalid: 'Informe um e-mail válido, como nome@empresa.com.',
  telefoneRequired: 'Informe o telefone.',
  telefoneInvalid: 'Informe um telefone válido, como (42) 99999-9999.',
  origemRequired: 'Selecione a origem.',
} as const

/**
 * Regra permissiva de e-mail, com checagens explícitas (sem regex):
 * - sem nenhum espaço;
 * - exatamente um "@";
 * - algum texto antes do "@";
 * - domínio (depois do "@") com ao menos um ponto.
 *
 * Recebe o valor já sem espaços nas pontas.
 */
export function isPlausibleEmail(email: string): boolean {
  if (/\s/.test(email)) return false

  const parts = email.split('@')
  if (parts.length !== 2) return false

  const [local, domain] = parts
  return local.length > 0 && domain.includes('.')
}

function isLeadOrigem(value: string): value is LeadOrigem {
  return LEAD_ORIGENS.some((origem) => origem === value)
}

/** Mensagens de erro por campo. Objeto vazio = formulário válido. */
export function validateLead(values: LeadFormValues): LeadFormErrors {
  const errors: LeadFormErrors = {}
  const nome = values.nome.trim()
  const email = values.email.trim()
  const telefone = values.telefone.trim()

  if (nome === '') errors.nome = VALIDATION_MESSAGES.nomeRequired

  if (email === '') errors.email = VALIDATION_MESSAGES.emailRequired
  else if (!isPlausibleEmail(email)) errors.email = VALIDATION_MESSAGES.emailInvalid

  // Telefone (P12, revista): o campo já chega formatado pela máscara; aqui só
  // contam os dígitos — 10 (fixo) ou 11 (celular), com DDD. Mais de 11 não
  // chega aqui: phoneDigits já corta no 11º.
  if (telefone === '') errors.telefone = VALIDATION_MESSAGES.telefoneRequired
  else if (phoneDigits(telefone).length < PHONE_MIN_DIGITS)
    errors.telefone = VALIDATION_MESSAGES.telefoneInvalid

  if (!isLeadOrigem(values.origem)) errors.origem = VALIDATION_MESSAGES.origemRequired

  return errors
}

/** Primeiro campo inválido, na ordem da tela, ou null. */
export function firstInvalidField(errors: LeadFormErrors): LeadFormField | null {
  return LEAD_FORM_FIELDS.find((field) => errors[field] !== undefined) ?? null
}
