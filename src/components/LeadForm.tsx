import { useEffect, useId, useRef, type FormEvent } from 'react'
import type { LeadFormStatus, SubmitResult } from '../hooks/useLeadForm'
import type { UserFacingError } from '../services/leadsApi'
import type { Lead } from '../types/lead'
import { formatPhone } from '../utils/phone'
import {
  LEAD_ORIGENS,
  type LeadFormErrors,
  type LeadFormField,
  type LeadFormValues,
} from '../utils/validation'
import styles from './LeadForm.module.css'

interface LeadFormProps {
  /** id do <form>, para o botão de envio no rodapé do painel apontar para ele. */
  id: string
  values: LeadFormValues
  /** Erros por campo (vazio até a primeira tentativa de envio). */
  errors: LeadFormErrors
  status: LeadFormStatus
  /** Falha do último envio (400, 500 ou rede), com a mensagem já pronta. */
  submitError: UserFacingError | null
  /** Lead devolvido pelo 201. */
  createdLead: Lead | null
  onFieldChange: <K extends keyof LeadFormValues>(field: K, value: LeadFormValues[K]) => void
  /** Envio e também "Tentar de novo". */
  onSubmit: () => SubmitResult
}

/**
 * Campos do cadastro: nome, e-mail, telefone e origem.
 * O status não aparece: o servidor grava todo lead novo como "Novo".
 *
 * Mostra os erros logo abaixo de cada campo, a falha do envio no topo e,
 * depois do 201, a mensagem de sucesso no lugar dos campos.
 */
export function LeadForm({
  id,
  values,
  errors,
  status,
  submitError,
  createdLead,
  onFieldChange,
  onSubmit,
}: LeadFormProps) {
  const fieldId = useId()
  const fieldRefs = useRef<Partial<Record<LeadFormField, HTMLInputElement | null>>>({})
  const submitErrorRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLDivElement>(null)

  // Quando o envio falha, leva o foco à mensagem: o botão "Cadastrar" estava
  // desabilitado durante o envio, e o foco teria se perdido.
  useEffect(() => {
    if (submitError) submitErrorRef.current?.focus()
  }, [submitError])

  useEffect(() => {
    if (status === 'success') successRef.current?.focus()
  }, [status])

  function submitAndFocus() {
    const result = onSubmit()
    if (!result.started && result.invalidField) {
      fieldRefs.current[result.invalidField]?.focus()
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitAndFocus()
  }

  if (status === 'success' && createdLead) {
    return (
      <div ref={successRef} className={styles.success} role="status" tabIndex={-1}>
        <span className={styles.successIcon} aria-hidden="true">
          ✓
        </span>
        <p>
          Lead <strong>{createdLead.nome}</strong> cadastrado com status{' '}
          <strong>{createdLead.status}</strong>.
        </p>
      </div>
    )
  }

  /** Props de acessibilidade e do erro para cada campo de texto. */
  function describe(field: LeadFormField) {
    const error = errors[field]
    return {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${fieldId}-${field}-error` : undefined,
    }
  }

  function fieldError(field: LeadFormField) {
    const error = errors[field]
    if (!error) return null
    return (
      <p id={`${fieldId}-${field}-error`} className={styles.error}>
        <span className={styles.errorIcon} aria-hidden="true">
          !
        </span>
        {error}
      </p>
    )
  }

  return (
    <form id={id} className={styles.form} noValidate onSubmit={handleSubmit}>
      {submitError && (
        <div ref={submitErrorRef} className={styles.submitError} role="alert" tabIndex={-1}>
          <p>{submitError.message}</p>
          {submitError.canRetry && (
            <button
              type="button"
              className={styles.retry}
              disabled={status === 'submitting'}
              onClick={submitAndFocus}
            >
              Tentar de novo
            </button>
          )}
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor={`${fieldId}-nome`} className={styles.label}>
          Nome
        </label>
        <input
          ref={(element) => {
            fieldRefs.current.nome = element
          }}
          id={`${fieldId}-nome`}
          className={styles.input}
          type="text"
          autoComplete="name"
          data-autofocus
          value={values.nome}
          onChange={(event) => onFieldChange('nome', event.target.value)}
          {...describe('nome')}
        />
        {fieldError('nome')}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${fieldId}-email`} className={styles.label}>
          E-mail
        </label>
        <input
          ref={(element) => {
            fieldRefs.current.email = element
          }}
          id={`${fieldId}-email`}
          className={styles.input}
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => onFieldChange('email', event.target.value)}
          {...describe('email')}
        />
        {fieldError('email')}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${fieldId}-telefone`} className={styles.label}>
          Telefone
        </label>
        <input
          ref={(element) => {
            fieldRefs.current.telefone = element
          }}
          id={`${fieldId}-telefone`}
          className={styles.input}
          type="tel"
          inputMode="numeric"
          // "tel-national": o preenchimento automático sem o +55, que a
          // máscara leria como DDD 55.
          autoComplete="tel-national"
          value={values.telefone}
          // Máscara a cada alteração. Limitação: ao editar no meio do número,
          // o cursor vai para o fim (o valor é reescrito pelo React).
          onChange={(event) => onFieldChange('telefone', formatPhone(event.target.value))}
          {...describe('telefone')}
        />
        {fieldError('telefone')}
      </div>

      {/* aria-invalid não vale para um grupo (fieldset); a descrição do erro, sim. */}
      <fieldset
        className={styles.fieldset}
        aria-describedby={errors.origem ? `${fieldId}-origem-error` : undefined}
      >
        <legend className={styles.label}>Origem</legend>
        <div className={styles.radios}>
          {LEAD_ORIGENS.map((origem, index) => (
            <label key={origem} className={styles.radio}>
              <input
                // Sem origem marcada, o foco do erro vai para a primeira opção.
                ref={
                  index === 0
                    ? (element) => {
                        fieldRefs.current.origem = element
                      }
                    : undefined
                }
                type="radio"
                name={`${fieldId}-origem`}
                value={origem}
                checked={values.origem === origem}
                onChange={() => onFieldChange('origem', origem)}
              />
              {origem}
            </label>
          ))}
        </div>
        {fieldError('origem')}
      </fieldset>
    </form>
  )
}
