/**
 * Testes do tema claro/escuro (especificação §21).
 *
 * O jsdom não tem matchMedia: cada teste instala um substituto mínimo que
 * diz se o sistema está no escuro e permite simular a troca de preferência.
 * O script inline do index.html é executado a partir do texto do arquivo;
 * isso prova a lógica dele, mas não a ordem de carregamento no navegador
 * real (a ausência de "piscada" fica no teste manual).
 */
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../../index.html?raw'
import { DARK_SCHEME_QUERY, THEME_STORAGE_KEY } from '../utils/theme'
import { ThemeToggle } from './ThemeToggle'

type ChangeListener = (event: MediaQueryListEvent) => void

/** Substituto de matchMedia: `setSystemDark` simula a troca no sistema. */
function stubSystemTheme(initiallyDark: boolean) {
  let matches = initiallyDark
  const listeners = new Set<ChangeListener>()
  const query = {
    media: DARK_SCHEME_QUERY,
    get matches() {
      return matches
    },
    addEventListener: (_type: string, listener: ChangeListener) => listeners.add(listener),
    removeEventListener: (_type: string, listener: ChangeListener) => listeners.delete(listener),
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => query),
  )
  return {
    setSystemDark(dark: boolean) {
      matches = dark
      for (const listener of listeners) listener({ matches: dark } as MediaQueryListEvent)
    },
  }
}

function breakStorage() {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('storage indisponível')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('storage indisponível')
  })
}

const root = document.documentElement

function resetDocumentTheme() {
  window.localStorage.clear()
  root.removeAttribute('data-theme')
  root.style.colorScheme = ''
}

beforeEach(resetDocumentTheme)
afterEach(resetDocumentTheme)

function getToggle() {
  return screen.getByRole('button', { name: 'Tema escuro' })
}

describe('ThemeToggle', () => {
  it('sem escolha salva, segue o sistema, inclusive quando ele muda', () => {
    const system = stubSystemTheme(true)
    render(<ThemeToggle />)

    expect(getToggle()).toHaveAttribute('aria-pressed', 'true')
    expect(root).toHaveAttribute('data-theme', 'dark')

    act(() => system.setSystemDark(false))
    expect(getToggle()).toHaveAttribute('aria-pressed', 'false')
    expect(root).toHaveAttribute('data-theme', 'light')
    expect(root.style.colorScheme).toBe('light')
  })

  it('alterna o atributo, o color-scheme e salva a escolha', async () => {
    stubSystemTheme(false)
    const user = userEvent.setup()
    render(<ThemeToggle />)
    expect(root).toHaveAttribute('data-theme', 'light')

    await user.click(getToggle())
    expect(getToggle()).toHaveAttribute('aria-pressed', 'true')
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(root.style.colorScheme).toBe('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    await user.click(getToggle())
    expect(root).toHaveAttribute('data-theme', 'light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('restaura a escolha salva, acima do sistema, e deixa de seguir o sistema', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')
    const system = stubSystemTheme(true)
    render(<ThemeToggle />)

    expect(getToggle()).toHaveAttribute('aria-pressed', 'false')
    expect(root).toHaveAttribute('data-theme', 'light')

    act(() => system.setSystemDark(false))
    act(() => system.setSystemDark(true))
    expect(root).toHaveAttribute('data-theme', 'light')
  })

  it('com o storage indisponível, segue o sistema e alterna sem erro', async () => {
    breakStorage()
    stubSystemTheme(true)
    const user = userEvent.setup()
    render(<ThemeToggle />)
    expect(root).toHaveAttribute('data-theme', 'dark')

    await user.click(getToggle())
    expect(getToggle()).toHaveAttribute('aria-pressed', 'false')
    expect(root).toHaveAttribute('data-theme', 'light')
  })

  it('sem matchMedia, começa no claro', () => {
    render(<ThemeToggle />)
    expect(root).toHaveAttribute('data-theme', 'light')
  })
})

describe('script inline do index.html', () => {
  const match = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)
  const runInlineScript = () => {
    if (!match) throw new Error('script inline não encontrado no index.html')
    new Function(match[1])()
  }

  it('usa a mesma chave do storage que o ThemeToggle', () => {
    expect(match?.[1]).toContain(`'${THEME_STORAGE_KEY}'`)
  })

  it('aplica a escolha salva acima do sistema', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    stubSystemTheme(false)
    runInlineScript()
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(root.style.colorScheme).toBe('dark')
  })

  it('sem escolha salva, aplica o tema do sistema', () => {
    stubSystemTheme(true)
    runInlineScript()
    expect(root).toHaveAttribute('data-theme', 'dark')
  })

  it('com o storage indisponível, aplica o tema do sistema sem erro', () => {
    breakStorage()
    stubSystemTheme(true)
    expect(runInlineScript).not.toThrow()
    expect(root).toHaveAttribute('data-theme', 'dark')
  })
})
