import { useEffect, useId, useRef } from 'react'
import buttons from '../styles/buttons.module.css'
import { trapTabKey } from '../utils/focusTrap'
import styles from './ConfirmDialog.module.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  /** "Sim" — executa a ação. */
  onConfirm: () => void
  /** "Não", ou Esc — volta sem fazer nada. */
  onCancel: () => void
}

/**
 * Confirmação Sim/Não em um segundo <dialog> modal, por cima do painel.
 *
 * - O foco inicial vai para "Não" (a opção segura).
 * - Esc equivale a "Não".
 * - ← e → movem o foco entre "Não" e "Sim", sem dar a volta nas pontas;
 *   o Enter ativa o botão focado (nativo).
 * - Clique fora não faz nada: a pessoa precisa escolher explicitamente.
 * - Ao fechar, o foco volta ao elemento que estava focado antes de abrir.
 *
 * Deve ser renderizada DENTRO do SidePanel: os efeitos do filho rodam antes
 * dos do pai, então no "Sim" a confirmação fecha primeiro e só depois o
 * painel fecha e devolve o foco ao botão que o abriu. Como irmãos, o painel
 * tentava focar o botão enquanto a confirmação ainda deixava a página inerte,
 * e o foco ia parar no <body> (visto no teste no navegador).
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Sim',
  cancelLabel = 'Não',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const previouslyFocused = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const messageId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      const active = document.activeElement
      previouslyFocused.current = active instanceof HTMLElement ? active : null
      dialog.showModal()
      cancelButtonRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
      previouslyFocused.current?.focus()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onKeyDown={(event) => {
        // A confirmação fica dentro do painel: sem isto, o Esc e o Tab
        // chegariam também ao painel (o Esc pediria o fechamento de novo).
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          onCancel()
          return
        }
        // Setas: "Não" fica à esquerda e "Sim" à direita; nas pontas, nada muda.
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          const target = event.key === 'ArrowRight' ? confirmButtonRef : cancelButtonRef
          target.current?.focus()
          return
        }
        if (dialogRef.current) trapTabKey(event, dialogRef.current)
      }}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <p id={messageId} className={styles.message}>
        {message}
      </p>
      <div className={styles.actions}>
        <button
          ref={cancelButtonRef}
          type="button"
          className={`${buttons.button} ${buttons.secondary}`}
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
        <button
          ref={confirmButtonRef}
          type="button"
          className={`${buttons.button} ${buttons.primary}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
