import { useCallback, useRef, useState } from 'react'
import { createLead, describeCreateLeadError, type UserFacingError } from '../services/leadsApi'
import type { Lead, NewLead } from '../types/lead'
import {
  firstInvalidField,
  validateLead,
  type LeadFormField,
  type LeadFormValues,
} from '../utils/validation'

export type { LeadFormValues } from '../utils/validation'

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
 * - idle: preenchendo (ou depois de uma falha, com a mensagem na tela);
 * - submitting: POST em andamento;
 * - success: 201 recebido; a mensagem de sucesso está na tela.
 */
export type LeadFormStatus = 'idle' | 'submitting' | 'success'

/** Resultado da parte síncrona do envio. */
export type SubmitResult =
  | { started: true }
  /** Barrado pela validação: o campo que deve receber o foco. */
  | { started: false; invalidField: LeadFormField }
  /** Ignorado: já havia um envio em andamento ou o cadastro já foi concluído. */
  | { started: false; invalidField: null }

/**
 * Estado do formulário de cadastro.
 *
 * Validação (§8.1): só aparece depois da primeira tentativa de envio; a
 * partir daí os erros são recalculados a cada render (em tempo real).
 * Envio (§8.2): a guarda impede envios duplicados. Falhas (§8.3) nunca
 * apagam os valores digitados.
 */
export function useLeadForm() {
  const [values, setValues] = useState<LeadFormValues>(EMPTY_LEAD_FORM)
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [status, setStatus] = useState<LeadFormStatus>('idle')
  const [submitError, setSubmitError] = useState<UserFacingError | null>(null)
  const [createdLead, setCreatedLead] = useState<Lead | null>(null)

  // Guarda síncrona: dois Enter seguidos chegam antes de o estado `status`
  // ser atualizado no render seguinte; a ref já barra o segundo.
  const busyRef = useRef(false)

  // Em tempo real depois do primeiro envio: derivado, não guardado em estado.
  const errors = submitAttempted ? validateLead(values) : {}

  const setField = useCallback(
    <K extends keyof LeadFormValues>(field: K, value: LeadFormValues[K]) => {
      setValues((current) => ({ ...current, [field]: value }))
    },
    [],
  )

  const reset = useCallback(() => {
    busyRef.current = false
    setValues(EMPTY_LEAD_FORM)
    setSubmitAttempted(false)
    setStatus('idle')
    setSubmitError(null)
    setCreatedLead(null)
  }, [])

  /**
   * Valida e, se estiver tudo certo, envia. Também é o "Tentar de novo":
   * reenvia os valores que estão no formulário.
   */
  function submit(): SubmitResult {
    if (busyRef.current) return { started: false, invalidField: null }

    setSubmitAttempted(true)
    const invalidField = firstInvalidField(validateLead(values))
    if (invalidField) return { started: false, invalidField }

    // Validado acima: a origem não está vazia.
    if (values.origem === '') return { started: false, invalidField: 'origem' }
    const newLead: NewLead = {
      nome: values.nome.trim(),
      email: values.email.trim(),
      telefone: values.telefone.trim(),
      origem: values.origem,
    }

    busyRef.current = true
    setStatus('submitting')
    setSubmitError(null)

    createLead(newLead).then(
      (lead) => {
        // Continua "ocupado" até o reset: nada de novo envio durante o sucesso.
        setCreatedLead(lead)
        setStatus('success')
      },
      (error: unknown) => {
        busyRef.current = false
        setSubmitError(describeCreateLeadError(error))
        setStatus('idle') // os valores não são tocados
      },
    )

    return { started: true }
  }

  return {
    values,
    errors,
    status,
    submitError,
    createdLead,
    isDirty: hasTypedData(values),
    setField,
    submit,
    reset,
  }
}
