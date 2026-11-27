import { describe, expect, it } from 'vitest'
import {
  VALIDATION_MESSAGES,
  firstInvalidField,
  isPlausibleEmail,
  validateLead,
  type LeadFormValues,
} from './validation'

const VALID: LeadFormValues = {
  nome: 'Ana Souza',
  email: 'ana@empresa.com',
  telefone: '(42) 99999-8888',
  origem: 'Site',
}

describe('isPlausibleEmail', () => {
  it.each(['ana@empresa.com', 'a@b.c', 'ana.souza+leads@empresa.com.br'])('aceita %s', (email) => {
    expect(isPlausibleEmail(email)).toBe(true)
  })

  it.each([
    ['sem @', 'ana.empresa.com'],
    ['dois @', 'ana@@empresa.com'],
    ['@ em dois lugares', 'ana@empresa@com.br'],
    ['sem texto antes do @', '@empresa.com'],
    ['domínio sem ponto', 'ana@empresa'],
    ['com espaço', 'ana souza@empresa.com'],
  ])('recusa e-mail %s', (_caso, email) => {
    expect(isPlausibleEmail(email)).toBe(false)
  })
})

describe('validateLead', () => {
  it('não acusa nada num lead válido (fixo de 10 dígitos também vale)', () => {
    expect(validateLead(VALID)).toEqual({})
    expect(validateLead({ ...VALID, telefone: '(42) 3222-1111' })).toEqual({})
  })

  it('trata campos vazios ou só com espaços como não preenchidos', () => {
    expect(validateLead({ nome: '   ', email: ' ', telefone: '', origem: '' })).toEqual({
      nome: VALIDATION_MESSAGES.nomeRequired,
      email: VALIDATION_MESSAGES.emailRequired,
      telefone: VALIDATION_MESSAGES.telefoneRequired,
      origem: VALIDATION_MESSAGES.origemRequired,
    })
  })

  it('acusa e-mail fora da regra e telefone com menos de 10 dígitos', () => {
    expect(validateLead({ ...VALID, email: 'ana@empresa' }).email).toBe(
      VALIDATION_MESSAGES.emailInvalid,
    )
    expect(validateLead({ ...VALID, telefone: '(42) 9999-999' }).telefone).toBe(
      VALIDATION_MESSAGES.telefoneInvalid,
    )
  })

  it('aponta o primeiro campo inválido na ordem da tela', () => {
    expect(firstInvalidField(validateLead({ ...VALID, email: '', origem: '' }))).toBe('email')
    expect(firstInvalidField({})).toBeNull()
  })
})
