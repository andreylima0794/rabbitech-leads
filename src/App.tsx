import styles from './App.module.css'
import { LeadsTable } from './components/LeadsTable'
import { ListNotice } from './components/ListNotice'
import { useLeadsQuery } from './hooks/useLeadsQuery'
import { formatLeadCount } from './utils/format'

const LIST_ERROR_TITLE = 'Não foi possível carregar os leads.'
const LIST_ERROR_DESCRIPTION =
  'O servidor não respondeu como esperado. Tente novamente em instantes.'

function App() {
  const { displayed, isLoading, error, retry } = useLeadsQuery()
  const hasError = error !== null
  const showErrorWithoutData = hasError && displayed === null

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
          <p className={styles.total}>
            {displayed ? formatLeadCount(displayed.data.total) : ' '}
          </p>
        </div>

        <div className={styles.toolbar}>
          <span className={styles.loading} role="status" aria-live="polite">
            {isLoading && (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                Carregando…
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
              emptyMessage="Nenhum lead encontrado."
            />
          </>
        )}
      </main>
    </>
  )
}

export default App
