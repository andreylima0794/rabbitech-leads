import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'
import buttons from '../styles/buttons.module.css'
import { trapTabKey } from '../utils/focusTrap'
import styles from './SidePanel.module.css'

interface SidePanelProps {
  open: boolean
  title: string
  /**
   * Pedido de fechamento (X, Esc ou clique fora). Quem usa o painel decide
   * se fecha de fato — ex.: pedir confirmação quando há dados digitados.
   */
  onRequestClose: () => void
  children: ReactNode
  /** Rodapé fixo (ações). */
  footer?: ReactNode
  /**
   * Desabilita o botão X (ex.: durante o envio). Esc e clique fora continuam
   * chegando a onRequestClose; quem usa o painel decide ignorá-los.
   */
  closeDisabled?: boolean
  /**
   * Elemento que recebe o foco quando o painel fecha (em geral, o botão que o
   * abriu). Sem ele, o foco volta ao que estava focado ao abrir — o que falha
   * no Safari, onde o clique do mouse não foca o botão e o foco ficava no
   * <body> (§13.9).
   */
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * Painel lateral modal, sobre a página, baseado no <dialog> nativo.
 *
 * O `showModal()` dá de graça: a página ao fundo fica inerte (sem clique nem
 * foco) e o ::backdrop, onde aplicamos o desfoque. Este componente completa:
 * foco inicial (elemento com `data-autofocus`), Tab contido, Esc e clique
 * fora passando por `onRequestClose`, e devolução do foco ao fechar
 * (`returnFocusRef`, ou o elemento que estava focado antes de abrir).
 */
export function SidePanel({
  open,
  title,
  onRequestClose,
  children,
  footer,
  closeDisabled = false,
  returnFocusRef,
}: SidePanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const previouslyFocused = useRef<HTMLElement | null>(null)
  const pointerDownOnBackdrop = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      const active = document.activeElement
      previouslyFocused.current = active instanceof HTMLElement ? active : null
      dialog.showModal()
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
      const focusTarget = returnFocusRef?.current ?? previouslyFocused.current
      focusTarget?.focus()
    }
  }, [open, returnFocusRef])

  return (
    <dialog
      ref={dialogRef}
      className={styles.panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          // Tratado aqui (e não só no evento `cancel`) para o Esc sempre passar
          // por onRequestClose — o Chrome deixa de permitir cancelar o `cancel`
          // quando o Esc é repetido sem outra interação.
          event.preventDefault()
          onRequestClose()
          return
        }
        if (dialogRef.current) trapTabKey(event, dialogRef.current)
      }}
      onCancel={(event) => {
        // Outras formas de "cancelar" o diálogo também viram pedido de fechamento.
        event.preventDefault()
        onRequestClose()
      }}
      onPointerDown={(event) => {
        pointerDownOnBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        // Clique no ::backdrop chega com target = o próprio <dialog> (o
        // conteúdo ocupa todo o painel). Exige que o clique tenha começado
        // fora também, para um arrastar de seleção de texto não fechar o painel.
        const clickedBackdrop = event.target === event.currentTarget
        if (clickedBackdrop && pointerDownOnBackdrop.current) onRequestClose()
        pointerDownOnBackdrop.current = false
      }}
    >
      <div className={styles.content}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            type="button"
            className={`${buttons.button} ${buttons.icon}`}
            aria-label="Fechar"
            disabled={closeDisabled}
            onClick={onRequestClose}
          >
            ×
          </button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </dialog>
  )
}
