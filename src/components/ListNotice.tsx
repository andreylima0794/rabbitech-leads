import type { ReactNode } from 'react'
import styles from './ListNotice.module.css'

interface ListNoticeProps {
  /**
   * - "error": falha sem dados para mostrar (bloco no lugar da tabela);
   * - "stale": falha com dados antigos na tela (faixa acima da tabela).
   */
  variant: 'error' | 'stale'
  title: ReactNode
  description?: ReactNode
  onRetry: () => void
  /** Um "Tentar de novo" está em andamento. */
  retrying?: boolean
}

/**
 * Aviso de falha da listagem com "Tentar de novo".
 *
 * Usa role="alert" para o leitor de tela anunciar a falha quando o aviso
 * aparece. Durante a nova tentativa o aviso continua na tela e o botão usa
 * aria-disabled (e não `disabled`), para o foco do teclado não se perder.
 */
export function ListNotice({ variant, title, description, onRetry, retrying = false }: ListNoticeProps) {
  return (
    <div className={`${styles.notice} ${styles[variant]}`} role="alert">
      <span className={styles.icon} aria-hidden="true">
        {variant === 'stale' ? '⚠' : '✕'}
      </span>
      <div className={styles.body}>
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <button
        type="button"
        className={styles.retry}
        aria-disabled={retrying}
        onClick={() => {
          if (!retrying) onRetry()
        }}
      >
        {retrying ? 'Tentando…' : 'Tentar de novo'}
      </button>
    </div>
  )
}
