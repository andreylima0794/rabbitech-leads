import type { KeyboardEvent } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * Mantém o Tab dentro de `container`: do último elemento focável volta ao
 * primeiro, e Shift+Tab do primeiro vai para o último.
 *
 * O `showModal()` já torna o resto da página inerte; isto completa a
 * contenção para o foco não sair para a barra do navegador.
 *
 * Rádios de um mesmo grupo contam como um único ponto de parada do Tab: só
 * entra na lista o marcado (ou o primeiro, se nenhum estiver marcado).
 */
export function trapTabKey(event: KeyboardEvent<HTMLElement>, container: HTMLElement): void {
  if (event.key !== 'Tab') return

  const seenRadioGroups = new Set<string>()
  const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => {
      if (element instanceof HTMLInputElement && element.type === 'radio' && element.name) {
        const group = container.querySelectorAll<HTMLInputElement>(
          `input[type="radio"][name="${element.name}"]`,
        )
        const checked = Array.from(group).find((radio) => radio.checked)
        const stop = checked ?? group[0]
        if (element !== stop || seenRadioGroups.has(element.name)) return false
        seenRadioGroups.add(element.name)
      }
      return true
    },
  )
  if (focusable.length === 0) return

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement

  if (event.shiftKey && (active === first || !container.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}
