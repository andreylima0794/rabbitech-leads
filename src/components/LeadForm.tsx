import { useId, type FormEvent } from 'react'
import type { LeadFormValues } from '../hooks/useLeadForm'
import type { LeadOrigem } from '../types/lead'
import styles from './LeadForm.module.css'

const ORIGENS: readonly LeadOrigem[] = ['Site', 'Indicação', 'Evento']

interface LeadFormProps {
  /** id do <form>, para o botão de envio no rodapé do painel apontar para ele. */
  id: string
  values: LeadFormValues
  onFieldChange: <K extends keyof LeadFormValues>(field: K, value: LeadFormValues[K]) => void
  onSubmit: () => void
}

/**
 * Campos do cadastro: nome, e-mail, telefone e origem.
 * O status não aparece: o servidor grava todo lead novo como "Novo".
 *
 * Etapa 7: só os campos (controlados). Validação, erros por campo e envio
 * entram na Etapa 8.
 */
export function LeadForm({ id, values, onFieldChange, onSubmit }: LeadFormProps) {
  const fieldId = useId()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form id={id} className={styles.form} noValidate onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor={`${fieldId}-nome`} className={styles.label}>
          Nome
        </label>
        <input
          id={`${fieldId}-nome`}
          className={styles.input}
          type="text"
          autoComplete="name"
          data-autofocus
          value={values.nome}
          onChange={(event) => onFieldChange('nome', event.target.value)}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={`${fieldId}-email`} className={styles.label}>
          E-mail
        </label>
        <input
          id={`${fieldId}-email`}
          className={styles.input}
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => onFieldChange('email', event.target.value)}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor={`${fieldId}-telefone`} className={styles.label}>
          Telefone
        </label>
        <input
          id={`${fieldId}-telefone`}
          className={styles.input}
          type="tel"
          autoComplete="tel"
          value={values.telefone}
          onChange={(event) => onFieldChange('telefone', event.target.value)}
        />
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>Origem</legend>
        <div className={styles.radios}>
          {ORIGENS.map((origem) => (
            <label key={origem} className={styles.radio}>
              <input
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
      </fieldset>
    </form>
  )
}
