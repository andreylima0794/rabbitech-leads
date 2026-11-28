/**
 * Tema claro/escuro (especificação §21).
 *
 * O tema vive no atributo `data-theme` do <html> (com `color-scheme` junto).
 * O script inline do `index.html` aplica o tema antes da renderização, para
 * não piscar; este módulo cuida das trocas depois disso. Sem escolha salva,
 * vale a preferência do sistema.
 *
 * Todo acesso ao localStorage e ao matchMedia fica em try/catch: se falharem,
 * a página continua funcionando, só sem lembrar a escolha.
 */

export type Theme = 'light' | 'dark'

/** A mesma chave é usada no script inline do `index.html`. */
export const THEME_STORAGE_KEY = 'rabbitech-theme'

export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark'
}

/** A escolha salva, ou null se não houver (ou se o storage falhar). */
export function readStoredTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : null
  } catch {
    return null
  }
}

/** Salva a escolha. Se o storage falhar, a troca vale só nesta visita. */
export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Sem storage: segue sem lembrar a escolha.
  }
}

/** A consulta de preferência do sistema, ou null se não estiver disponível. */
export function darkSchemeQuery(): MediaQueryList | null {
  try {
    return typeof window.matchMedia === 'function' ? window.matchMedia(DARK_SCHEME_QUERY) : null
  } catch {
    return null
  }
}

export function systemTheme(): Theme {
  return darkSchemeQuery()?.matches ? 'dark' : 'light'
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme
}
