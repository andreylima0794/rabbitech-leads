import { useEffect, useState } from 'react'
import {
  applyTheme,
  darkSchemeQuery,
  readStoredTheme,
  saveTheme,
  systemTheme,
  type Theme,
} from '../utils/theme'
import styles from './ThemeToggle.module.css'

/**
 * Botão de alternância do tema escuro (especificação §21).
 *
 * `aria-pressed` diz o estado: pressionado = tema escuro ativo. Sem escolha
 * salva, o tema acompanha a preferência do sistema, inclusive se ela mudar
 * com a página aberta.
 */
export function ThemeToggle() {
  const [hasChoice, setHasChoice] = useState(() => readStoredTheme() !== null)
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme() ?? systemTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (hasChoice) return
    const query = darkSchemeQuery()
    if (!query) return
    const follow = (event: MediaQueryListEvent) => setTheme(event.matches ? 'dark' : 'light')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [hasChoice])

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    setHasChoice(true)
    saveTheme(next)
  }

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      className={styles.button}
      aria-label="Tema escuro"
      aria-pressed={isDark}
      onClick={toggle}
    >
      {isDark ? <MoonIcon /> : <SunIcon />}
    </button>
  )
}

function SunIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  )
}
