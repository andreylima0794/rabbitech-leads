import styles from './App.module.css'
import { LeadsTable } from './components/LeadsTable'
import { ListNotice } from './components/ListNotice'
import { Pagination } from './components/Pagination'
import { StatusFilter } from './components/StatusFilter'
import { useLeadsQuery } from './hooks/useLeadsQuery'
import type { StatusFilter as StatusFilterValue } from './types/lead'
import { describeQuery, formatLeadCount } from './utils/format'

const LIST_ERROR_TITLE = 'Não foi possível carregar os leads.'
const LIST_ERROR_DESCRIPTION =
  'O servidor não respondeu como esperado. Tente novamente em instantes.'

function emptyMessageFor(status: StatusFilterValue): string {
  return status === 'Todos' ? 'Nenhum lead encontrado.' : `Nenhum lead com status ${status}.`
}

function App() {
  const { selected, displayed, isLoading, error, changeStatus, changePage, retry } =
    useLeadsQuery()

  const hasError = error !== null
  const showErrorWithoutData = hasError && displayed === null

  // Os dados da tabela são de outra consulta (carregando ou falha)?
  const isStale =
    displayed !== null &&
    (displayed.status !== selected.status || displayed.page !== selected.page)
  const statusMatches = displayed !== null && displayed.status === selected.status

  const totalText = displayed
    ? `${formatLeadCount(displayed.data.total)}${statusMatches ? '' : ` (${displayed.status})`}`
    : ' '

  const rangeText = (() => {
    if (!displayed || displayed.data.items.length === 0) return null
    const { page, limit, total, items } = displayed.data
    const first = (page - 1) * limit + 1
    const last = first + items.length - 1
    const source = isStale ? ` (${describeQuery(displayed.status, displayed.page)})` : ''
    return `Mostrando ${first}–${last} de ${total}${source}`
  })()

  return (
    <>
      <header className={styles.brandBar}>
        <div className={styles.container}>
          <span className={styles.brandTitle}>Gestão de clientes</span>
        </div>
      </header>

      <main className={styles.container}>
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>Leads</h1>
          <p className={styles.total}>{totalText}</p>
        </div>

        <div className={styles.toolbar}>
          <StatusFilter
            value={selected.status}
            displayedValue={displayed?.status ?? null}
            onChange={changeStatus}
          />
          <span className={styles.loading} role="status" aria-live="polite">
            {isLoading && (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                {isStale
                  ? `Carregando ${describeQuery(selected.status, selected.page)}…`
                  : 'Carregando…'}
              </>
            )}
          </span>
        </div>

        {showErrorWithoutData ? (
          <ListNotice
            title={LIST_ERROR_TITLE}
            description={LIST_ERROR_DESCRIPTION}
            onRetry={retry}
          />
        ) : (
          <>
            {hasError && (
              <div className={styles.noticeSpacing}>
                <ListNotice title={LIST_ERROR_TITLE} onRetry={retry} />
              </div>
            )}
            <LeadsTable
              leads={displayed ? displayed.data.items : null}
              isLoading={isLoading}
              emptyMessage={emptyMessageFor(displayed?.status ?? selected.status)}
              staleSource={
                isStale && displayed ? describeQuery(displayed.status, displayed.page) : null
              }
            />
            {displayed && (
              <div className={styles.footer}>
                <span className={styles.range}>{rangeText}</span>
                <Pagination
                  page={selected.page}
                  totalPages={displayed.data.totalPages}
                  // Com outro filtro selecionado, o total de páginas exibido
                  // não vale para ele: a navegação espera a resposta.
                  disabled={!statusMatches}
                  onChange={changePage}
                />
              </div>
            )}
          </>
        )}
      </main>
    </>
  )
}

export default App
