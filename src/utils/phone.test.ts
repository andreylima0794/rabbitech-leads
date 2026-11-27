import { describe, expect, it } from 'vitest'
import { formatPhone } from './phone'

describe('formatPhone', () => {
  it('devolve vazio para texto vazio ou sem nenhum dígito', () => {
    expect(formatPhone('')).toBe('')
    expect(formatPhone('abc ()-')).toBe('')
  })

  it('formata 10 dígitos como (DD) 9999-9999', () => {
    expect(formatPhone('4232221111')).toBe('(42) 3222-1111')
  })

  it('formata 11 dígitos como (DD) 99999-9999', () => {
    expect(formatPhone('42999998888')).toBe('(42) 99999-8888')
  })

  it('ignora letras e símbolos de um texto colado', () => {
    expect(formatPhone('+tel: 42 a9999.9888-8!')).toBe('(42) 99999-8888')
    expect(formatPhone('(42) 3222-1111')).toBe('(42) 3222-1111')
  })

  it('descarta o que passa de 11 dígitos', () => {
    expect(formatPhone('429999988887777')).toBe('(42) 99999-8888')
  })

  it('formata parcialmente enquanto a pessoa digita', () => {
    expect(formatPhone('4')).toBe('(4')
    expect(formatPhone('42')).toBe('(42')
    expect(formatPhone('429')).toBe('(42) 9')
    expect(formatPhone('429999')).toBe('(42) 9999')
    expect(formatPhone('4299999')).toBe('(42) 9999-9')
  })
})
