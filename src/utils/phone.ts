/**
 * Máscara de telefone brasileiro, sem biblioteca (P12, revista na Etapa 8).
 *
 * Funções puras: o campo chama `formatPhone` a cada alteração, e a validação
 * usa `phoneDigits` para contar os dígitos.
 */

/** Telefone com DDD: 10 dígitos (fixo) ou 11 (celular). */
export const PHONE_MAX_DIGITS = 11
export const PHONE_MIN_DIGITS = 10

/** Só os dígitos do texto, no máximo PHONE_MAX_DIGITS. */
export function phoneDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, PHONE_MAX_DIGITS)
}

/**
 * Remove o que não é dígito, limita a 11 dígitos e formata:
 * - até 10 dígitos: (DD) 9999-9999;
 * - 11 dígitos: (DD) 99999-9999.
 *
 * Com o número incompleto, formata o que já existe, para o campo se montar
 * enquanto a pessoa digita: "(4", "(42) 9", "(42) 9999-9".
 * O hífen só entra quando há dígito depois dele, para o Backspace não travar.
 */
export function formatPhone(value: string): string {
  const digits = phoneDigits(value)
  if (digits.length === 0) return ''

  const ddd = digits.slice(0, 2)
  const number = digits.slice(2)
  if (digits.length <= 2) return `(${ddd}`

  // 4 dígitos antes do hífen no fixo (até 10 no total); 5 no celular (11).
  const splitAt = digits.length === PHONE_MAX_DIGITS ? 5 : 4
  if (number.length <= splitAt) return `(${ddd}) ${number}`

  return `(${ddd}) ${number.slice(0, splitAt)}-${number.slice(splitAt)}`
}
