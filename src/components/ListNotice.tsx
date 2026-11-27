import styles from './ListNotice.module.css'

interface ListNoticeProps {
  title: string
  description?: string
  onRetry: () => void
}

/**
 * Aviso de falha da listagem com "Tentar de novo".
 * Nesta etapa cobre o erro sem dados; a variante de "dados desatualizados"
 * (§7.4 da especificação) entra na Etapa 5.
 */
export function ListNotice({ title, description, onRetry }: ListNoticeProps) {
  return (
    <div className={styles.notice} role="alert">
      <div>
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <button type="button" className={styles.retry} onClick={onRetry}>
        Tentar de novo
      </button>
    </div>
  )
}
