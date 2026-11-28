import { useEffect, useRef, useState } from 'react'
import styles from './App.module.css'
import { ConfirmDialog } from './components/ConfirmDialog'
import { LeadForm } from './components/LeadForm'
import { LeadsTable } from './components/LeadsTable'
import { ListNotice } from './components/ListNotice'
import { Pagination } from './components/Pagination'
import { SidePanel } from './components/SidePanel'
import { StatusFilter } from './components/StatusFilter'
import { ThemeToggle } from './components/ThemeToggle'
import { SUCCESS_MESSAGE_MS } from './config'
import { useLeadForm } from './hooks/useLeadForm'
import { useLeadsQuery } from './hooks/useLeadsQuery'
import buttons from './styles/buttons.module.css'
import type { StatusFilter as StatusFilterValue } from './types/lead'
import { describeQuery, formatLeadCount } from './utils/format'

const LEAD_FORM_ID = 'lead-form'

const LIST_ERROR_TITLE = 'Não foi possível carregar os leads.'
const LIST_ERROR_DESCRIPTION =
  'O servidor não respondeu como esperado. Tente novamente em instantes.'

function emptyMessageFor(status: StatusFilterValue): string {
  return status === 'Todos' ? 'Nenhum lead encontrado.' : `Nenhum lead com status ${status}.`
}

/** "os leads com status "Convertido" (página 1)" / "todos os leads (página 2)". */
function describeSelection(status: StatusFilterValue, page: number): string {
  const what = status === 'Todos' ? 'todos os leads' : `os leads com status "${status}"`
  return `${what} (página ${page})`
}

function App() {
  const {
    selected,
    displayed,
    isLoading,
    error,
    isRetrying,
    changeStatus,
    changePage,
    retry,
    reloadFirstPage,
  } = useLeadsQuery()

  // ---- Painel de cadastro ----
  const leadForm = useLeadForm()
  const { reset: resetLeadForm, status: leadFormStatus } = leadForm
  const [isPanelOpen, setPanelOpen] = useState(false)
  // O painel devolve o foco a este botão ao fechar (no Safari, o clique do
  // mouse não foca o botão; ver SidePanel).
  const newLeadButtonRef = useRef<HTMLButtonElement>(null)
  const [isDiscardConfirmOpen, setDiscardConfirmOpen] = useState(false)

  // Durante o envio e durante a mensagem de sucesso o painel não fecha (§8.2, Q3b).
  const isPanelLocked = leadFormStatus !== 'idle'

  function closePanel() {
    setPanelOpen(false)
    resetLeadForm() // fechar sem enviar limpa os campos (P14)
  }

  // 201: a mensagem fica SUCCESS_MESSAGE_MS na tela; depois o painel fecha
  // (o foco volta ao "+ Novo lead") e a listagem recarrega na página 1,
  // mantendo o filtro (P5).
  useEffect(() => {
    if (leadFormStatus !== 'success') return
    const timer = setTimeout(() => {
      setPanelOpen(false)
      resetLeadForm()
      reloadFirstPage()
    }, SUCCESS_MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [leadFormStatus, resetLeadForm, reloadFirstPage])

  /** X, Cancelar, Esc ou clique fora: com dados digitados, pede confirmação (P2). */
  function requestClosePanel() {
    if (isPanelLocked) return
    if (leadForm.isDirty) {
      setDiscardConfirmOpen(true)
    } else {
      closePanel()
    }
  }

  function confirmDiscard() {
    setDiscardConfirmOpen(false)
    closePanel()
  }

  // A consulta selecionada falhou (ou um "Tentar de novo" dela está em andamento).
  const hasFailure = error !== null || isRetrying
  const showErrorWithoutData = hasFailure && displayed === null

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
          <span className={styles.brandIdentity}>
            <span className={styles.brandSymbol} aria-hidden="true" />
            <span className={styles.brandName}>RabbITech</span>
          </span>
          <span className={styles.brandTitle}>Gestão de clientes</span>
          <div className={styles.headerActions}>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className={styles.container}>
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.pageTitle}>Leads</h1>
            <p className={styles.total}>{totalText}</p>
          </div>
          <button
            ref={newLeadButtonRef}
            type="button"
            className={`${buttons.button} ${buttons.primary}`}
            onClick={() => setPanelOpen(true)}
          >
            + Novo lead
          </button>
        </div>

        <div className={styles.toolbar}>
          <StatusFilter
            value={selected.status}
            displayedValue={displayed?.status ?? null}
            selectedFailed={hasFailure}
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
            variant="error"
            title={LIST_ERROR_TITLE}
            description={LIST_ERROR_DESCRIPTION}
            onRetry={retry}
            retrying={isRetrying}
          />
        ) : (
          <>
            {hasFailure && displayed && (
              <div className={styles.noticeSpacing}>
                <ListNotice
                  variant="stale"
                  title={
                    isStale
                      ? `Não foi possível carregar ${describeSelection(selected.status, selected.page)}.`
                      : 'Não foi possível atualizar os leads.'
                  }
                  description={
                    isStale ? (
                      <>
                        Os dados abaixo são de{' '}
                        <strong>{describeQuery(displayed.status, displayed.page)}</strong> e podem
                        estar desatualizados.
                      </>
                    ) : (
                      'Os dados abaixo podem estar desatualizados.'
                    )
                  }
                  onRetry={retry}
                  retrying={isRetrying}
                />
              </div>
            )}
            <LeadsTable
              leads={displayed ? displayed.data.items : null}
              isLoading={isLoading}
              emptyMessage={emptyMessageFor(displayed?.status ?? selected.status)}
              staleSource={
                isStale && displayed ? describeQuery(displayed.status, displayed.page) : null
              }
              failed={hasFailure}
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

      <SidePanel
        open={isPanelOpen}
        title="Novo lead"
        onRequestClose={requestClosePanel}
        closeDisabled={isPanelLocked}
        returnFocusRef={newLeadButtonRef}
        footer={
          <>
            <button
              type="button"
              className={`${buttons.button} ${buttons.secondary}`}
              disabled={isPanelLocked}
              onClick={requestClosePanel}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form={LEAD_FORM_ID}
              className={`${buttons.button} ${buttons.primary}`}
              disabled={isPanelLocked}
              aria-busy={leadFormStatus === 'submitting'}
            >
              {leadFormStatus === 'submitting' ? (
                <>
                  <span className={buttons.spinner} aria-hidden="true" />
                  Cadastrando…
                </>
              ) : (
                'Cadastrar'
              )}
            </button>
          </>
        }
      >
        <LeadForm
          id={LEAD_FORM_ID}
          values={leadForm.values}
          errors={leadForm.errors}
          status={leadFormStatus}
          submitError={leadForm.submitError}
          createdLead={leadForm.createdLead}
          onFieldChange={leadForm.setField}
          onSubmit={leadForm.submit}
        />
        {/* Dentro do painel de propósito: ver o comentário em ConfirmDialog. */}
        <ConfirmDialog
          open={isDiscardConfirmOpen}
          title="Descartar as informações digitadas?"
          message="Os dados preenchidos no cadastro serão perdidos."
          onConfirm={confirmDiscard}
          onCancel={() => setDiscardConfirmOpen(false)}
        />
      </SidePanel>
    </>
  )
}

export default App
