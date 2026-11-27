import { useCallback, useEffect, useState } from 'react'
import { listLeads } from '../services/leadsApi'
import type { LeadsPage, StatusFilter } from '../types/lead'

/** Parâmetros da consulta atualmente selecionada na tela. */
export interface LeadsQuery {
  status: StatusFilter
  page: number
  /** Incrementado pelo "Tentar de novo" para repetir a mesma consulta. */
  reloadKey: number
}

/** Dados efetivamente exibidos: o último sucesso aceito, junto com os parâmetros de origem. */
export interface DisplayedLeads {
  status: StatusFilter
  page: number
  data: LeadsPage
}

/** Resultado (sucesso ou erro) da última consulta aceita — guardado com a chave dela. */
type SettledQuery = { key: string; ok: true } | { key: string; ok: false; error: unknown }

/** Identifica uma consulta: mesmo filtro + mesma página + mesma tentativa. */
function queryKey({ status, page, reloadKey }: LeadsQuery): string {
  return `${status}|${page}|${reloadKey}`
}

const INITIAL_QUERY: LeadsQuery = { status: 'Todos', page: 1, reloadKey: 0 }

export interface UseLeadsQueryResult {
  /** Filtro e página selecionados. */
  selected: Pick<LeadsQuery, 'status' | 'page'>
  /** Último sucesso aceito; permanece na tela durante novas consultas e após falhas. */
  displayed: DisplayedLeads | null
  /** A consulta selecionada ainda não tem resultado aceito. */
  isLoading: boolean
  /** Erro da consulta selecionada (null se ela não falhou). */
  error: unknown
  /** Repete a consulta selecionada, com os mesmos filtro e página. */
  retry: () => void
}

export function useLeadsQuery(): UseLeadsQueryResult {
  const [query, setQuery] = useState<LeadsQuery>(INITIAL_QUERY)
  const [settled, setSettled] = useState<SettledQuery | null>(null)
  const [displayed, setDisplayed] = useState<DisplayedLeads | null>(null)

  useEffect(() => {
    // Flag de ignorar: pertence a ESTA execução do efeito. Quando `query` muda
    // (ou o componente desmonta), a limpeza abaixo a marca como true, e a
    // resposta desta requisição — chegue quando chegar — não toca no estado.
    let ignore = false
    const key = queryKey(query)

    listLeads(query).then(
      (data) => {
        if (ignore) return
        setDisplayed({ status: query.status, page: query.page, data })
        setSettled({ key, ok: true })
      },
      (error: unknown) => {
        if (ignore) return
        // Na falha, `displayed` NÃO é alterado: os dados anteriores continuam na tela.
        setSettled({ key, ok: false, error })
      },
    )

    return () => {
      ignore = true
    }
  }, [query])

  const retry = useCallback(() => {
    setQuery((current) => ({ ...current, reloadKey: current.reloadKey + 1 }))
  }, [])

  // Estado derivado da chave — não existe setLoading manual. A consulta
  // selecionada está carregando enquanto o último resultado aceito não é dela.
  const currentKey = queryKey(query)
  const isLoading = settled?.key !== currentKey
  const error = settled && settled.key === currentKey && !settled.ok ? settled.error : null

  return {
    selected: { status: query.status, page: query.page },
    displayed,
    isLoading,
    error,
    retry,
  }
}
