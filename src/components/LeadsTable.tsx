import type { Lead, LeadStatus } from '../types/lead'
import { formatDateTime } from '../utils/format'
import styles from './LeadsTable.module.css'

interface LeadsTableProps {
  /** Linhas a exibir; null = ainda não há dados (primeiro carregamento). */
  leads: Lead[] | null
  /** Há uma consulta em andamento (as linhas atuais são mantidas). */
  isLoading: boolean
  /** Texto do estado vazio (consulta bem-sucedida sem resultados). */
  emptyMessage: string
  /**
   * Quando as linhas são de outra consulta (filtro/página diferentes do
   * selecionado), descreve de onde elas vêm — ex.: "Todos — página 2".
   * A tabela é marcada visualmente e a legenda fica visível.
   */
  staleSource?: string | null
  /** A última consulta falhou: as linhas podem estar desatualizadas (tom de aviso). */
  failed?: boolean
}

const COLUMNS = ['Nome', 'E-mail', 'Telefone', 'Origem', 'Status', 'Criado em'] as const

const SKELETON_ROWS = 10

const STATUS_CLASS: Record<LeadStatus, string> = {
  Novo: styles.statusNovo,
  'Em contato': styles.statusEmContato,
  Convertido: styles.statusConvertido,
}

export function LeadsTable({
  leads,
  isLoading,
  emptyMessage,
  staleSource,
  failed = false,
}: LeadsTableProps) {
  const isInitialLoading = leads === null
  const isStale = Boolean(staleSource) && !isInitialLoading

  const wrapperClass = [
    styles.wrapper,
    isLoading && !isInitialLoading ? styles.refreshing : '',
    isStale ? styles.stale : '',
    failed && !isInitialLoading ? styles.failed : '',
  ].join(' ')

  return (
    <div className={wrapperClass} aria-busy={isLoading}>
      <table className={styles.table}>
        {isStale ? (
          <caption className={styles.staleCaption}>
            Exibindo: <strong>{staleSource}</strong>
          </caption>
        ) : (
          <caption className={styles.visuallyHidden}>Lista de leads</caption>
        )}
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isInitialLoading &&
            Array.from({ length: SKELETON_ROWS }, (_, row) => (
              <tr key={row} aria-hidden="true">
                {COLUMNS.map((column) => (
                  <td key={column}>
                    <span className={styles.skeleton} />
                  </td>
                ))}
              </tr>
            ))}

          {leads?.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length} className={styles.empty}>
                {emptyMessage}
              </td>
            </tr>
          )}

          {leads?.map((lead) => (
            <tr key={lead.id}>
              <td className={styles.name}>{lead.nome}</td>
              <td>{lead.email}</td>
              <td className={styles.numeric}>{lead.telefone}</td>
              <td>{lead.origem}</td>
              <td>
                <span className={`${styles.status} ${STATUS_CLASS[lead.status] ?? ''}`}>
                  {lead.status}
                </span>
              </td>
              <td className={styles.numeric}>
                <time dateTime={lead.criadoEm}>{formatDateTime(lead.criadoEm)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
