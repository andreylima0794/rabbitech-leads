/**
 * Constantes de configuração da aplicação, centralizadas para ficarem fáceis
 * de encontrar e ajustar.
 */

/** URL base da RabbITech API. Pode ser sobrescrita por VITE_API_URL no .env. */
export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3001'

/** Itens por página na listagem (limit enviado à API). */
export const PAGE_SIZE = 10

/**
 * Espera após a última troca de filtro antes de consultar a API.
 * Vale só para o filtro; a paginação consulta imediatamente.
 * Faixa combinada: 300 a 400 ms.
 */
export const FILTER_DEBOUNCE_MS = 300

/** Tempo em que a mensagem de sucesso fica visível no painel antes de fechá-lo (1 a 1,5 s). */
export const SUCCESS_MESSAGE_MS = 1200
