import { useCallback, useEffect, useState } from 'react'
import { FILTER_DEBOUNCE_MS } from '../config'
import { listLeads } from '../services/leadsApi'
import type { LeadsPage, StatusFilter } from '../types/lead'

/** Parâmetros da consulta atualmente selecionada na tela. */
export interface LeadsQuery {
  status: StatusFilter
  page: number
  /** Incrementado pelo "Tentar de novo" para repetir a mesma consulta. */
  reloadKey: number
  /**
   * Se a requisição desta consulta deve esperar FILTER_DEBOUNCE_MS antes de sair.
   * Só a troca de filtro liga isto; página e "Tentar de novo" saem na hora.
   * Não faz parte da chave: muda QUANDO a requisição sai, não O QUE ela busca.
   */
  debounce: boolean
}

/** Dados efetivamente exibidos: o último sucesso aceito, junto com os parâmetros de origem. */
export interface DisplayedLeads {
  status: StatusFilter
  page: number
  data: LeadsPage
}

/** Resultado (sucesso ou erro) da última consulta aceita — guardado com a chave e os parâmetros dela. */
type SettledQuery = { key: string; status: StatusFilter; page: number } & (
  | { ok: true }
  | { ok: false; error: unknown }
)

/** Identifica uma consulta: mesmo filtro + mesma página + mesma tentativa. */
function queryKey({ status, page, reloadKey }: LeadsQuery): string {
  return `${status}|${page}|${reloadKey}`
}

const INITIAL_QUERY: LeadsQuery = { status: 'Todos', page: 1, reloadKey: 0, debounce: false }

export interface UseLeadsQueryResult {
  /** Filtro e página selecionados. */
  selected: Pick<LeadsQuery, 'status' | 'page'>
  /** Último sucesso aceito; permanece na tela durante novas consultas e após falhas. */
  displayed: DisplayedLeads | null
  /** A consulta selecionada ainda não tem resultado aceito. */
  isLoading: boolean
  /** Erro da consulta selecionada (null se ela não falhou). */
  error: unknown
  /** Um "Tentar de novo" da consulta que falhou está em andamento. */
  isRetrying: boolean
  /** Troca o filtro e volta para a página 1 (com debounce). */
  changeStatus: (status: StatusFilter) => void
  /** Vai para outra página do filtro atual (sem debounce). */
  changePage: (page: number) => void
  /** Repete a consulta selecionada, com os mesmos filtro e página (sem debounce). */
  retry: () => void
  /** Depois de um cadastro: página 1, mesmo filtro, nova consulta (sem debounce). */
  reloadFirstPage: () => void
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

    // Debounce: só adia o INÍCIO da requisição. Um novo clique no filtro muda
    // `query`, a limpeza cancela este timer (a requisição nem sai) e um novo
    // timer começa — a contagem reinicia a cada clique.
    const timer = setTimeout(
      () => {
        listLeads(query).then(
          (data) => {
            if (ignore) return
            setDisplayed({ status: query.status, page: query.page, data })
            setSettled({ key, status: query.status, page: query.page, ok: true })
          },
          (error: unknown) => {
            if (ignore) return
            // Na falha, `displayed` NÃO é alterado: os dados anteriores continuam na tela.
            setSettled({ key, status: query.status, page: query.page, ok: false, error })
          },
        )
      },
      query.debounce ? FILTER_DEBOUNCE_MS : 0,
    )

    return () => {
      ignore = true // invalida a consulta anterior IMEDIATAMENTE, no clique
      clearTimeout(timer)
    }
  }, [query])

  const changeStatus = useCallback((status: StatusFilter) => {
    // Filtro e página 1 na MESMA atualização: nunca existe uma consulta com o
    // status novo e a página antiga.
    setQuery((current) =>
      current.status === status
        ? current
        : { status, page: 1, reloadKey: current.reloadKey, debounce: true },
    )
  }, [])

  const changePage = useCallback((page: number) => {
    setQuery((current) =>
      current.page === page ? current : { ...current, page, debounce: false },
    )
  }, [])

  const retry = useCallback(() => {
    setQuery((current) => ({ ...current, reloadKey: current.reloadKey + 1, debounce: false }))
  }, [])

  const reloadFirstPage = useCallback(() => {
    // Incrementa reloadKey mesmo já estando na página 1: a consulta precisa
    // sair de novo para trazer o lead recém-criado. O filtro é mantido (P5).
    setQuery((current) => ({
      ...current,
      page: 1,
      reloadKey: current.reloadKey + 1,
      debounce: false,
    }))
  }, [])

  // Estado derivado da chave da consulta SELECIONADA — não existe setLoading
  // manual. Como `query` muda no clique (antes do debounce terminar), o
  // carregando aparece na hora.
  const currentKey = queryKey(query)
  const isLoading = settled?.key !== currentKey
  const error = settled && settled.key === currentKey && !settled.ok ? settled.error : null
  // "Tentar de novo" em andamento: a última consulta aceita falhou e a atual é
  // a mesma (filtro + página), só com outra tentativa.
  const isRetrying =
    isLoading &&
    settled !== null &&
    !settled.ok &&
    settled.status === query.status &&
    settled.page === query.page

  return {
    selected: { status: query.status, page: query.page },
    displayed,
    isLoading,
    error,
    isRetrying,
    changeStatus,
    changePage,
    retry,
    reloadFirstPage,
  }
}
