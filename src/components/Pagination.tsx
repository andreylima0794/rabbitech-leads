import styles from './Pagination.module.css'

interface PaginationProps {
  /** Página selecionada (destacada imediatamente no clique). */
  page: number
  totalPages: number
  /** Desabilita a navegação (ex.: o total de páginas ainda é de outro filtro). */
  disabled?: boolean
  onChange: (page: number) => void
}

/** Até 7 números aparecem todos; acima disso, uma janela em volta da página atual. */
function visiblePages(page: number, totalPages: number): (number | 'gap')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }
  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  return [
    1,
    ...(start > 2 ? (['gap'] as const) : []),
    ...middle,
    ...(end < totalPages - 1 ? (['gap'] as const) : []),
    totalPages,
  ]
}

export function Pagination({ page, totalPages, disabled = false, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <nav className={styles.pagination} aria-label="Paginação">
      <button
        type="button"
        className={styles.step}
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ‹ Anterior
      </button>

      <ol className={styles.pages}>
        {visiblePages(page, totalPages).map((item, index) =>
          item === 'gap' ? (
            <li key={`gap-${index}`} className={styles.gap} aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                className={styles.pageButton}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Página ${item}`}
                disabled={disabled}
                onClick={() => onChange(item)}
              >
                {item}
              </button>
            </li>
          ),
        )}
      </ol>

      <span className={styles.compact}>
        Página {page} de {totalPages}
      </span>

      <button
        type="button"
        className={styles.step}
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Próxima ›
      </button>
    </nav>
  )
}
