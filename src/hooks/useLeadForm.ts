import { useCallback, useState } from 'react'
import type { LeadOrigem } from '../types/lead'

/** Valores do formulário. Origem começa vazia: nenhuma pré-selecionada. */
export interface LeadFormValues {
  nome: string
  email: string
  telefone: string
  origem: LeadOrigem | ''
}

export const EMPTY_LEAD_FORM: LeadFormValues = {
  nome: '',
  email: '',
  telefone: '',
  origem: '',
}

/**
 * "Tem dados digitados" (especificação §8.4): algum campo de texto não vazio
 * depois do trim, ou uma origem selecionada.
 */
export function hasTypedData(values: LeadFormValues): boolean {
  return (
    values.nome.trim() !== '' ||
    values.email.trim() !== '' ||
    values.telefone.trim() !== '' ||
    values.origem !== ''
  )
}

/**
 * Estado do formulário de cadastro.
 * Etapa 7: só os valores e "tem dados digitados" (para a confirmação de
 * descarte). Validação e envio entram na Etapa 8.
 */
export function useLeadForm() {
  const [values, setValues] = useState<LeadFormValues>(EMPTY_LEAD_FORM)

  const setField = useCallback(
    <K extends keyof LeadFormValues>(field: K, value: LeadFormValues[K]) => {
      setValues((current) => ({ ...current, [field]: value }))
    },
    [],
  )

  const reset = useCallback(() => setValues(EMPTY_LEAD_FORM), [])

  return { values, setField, reset, isDirty: hasTypedData(values) }
}
