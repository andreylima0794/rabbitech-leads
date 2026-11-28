/**
 * Teclado na confirmação de descarte (especificação §22).
 *
 * O jsdom não implementa showModal()/close() do <dialog>: como no teste do
 * foco do painel (App.test.tsx), um substituto mínimo, só neste arquivo,
 * abre e fecha pelo atributo `open`.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})

afterEach(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

/** Um botão que abre a confirmação; "Sim" e "Não" a fecham. */
function Harness({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <ConfirmDialog
        open={open}
        title="Descartar o cadastro?"
        message="As informações digitadas serão perdidas."
        onConfirm={() => {
          onConfirm()
          setOpen(false)
        }}
        onCancel={() => {
          onCancel()
          setOpen(false)
        }}
      />
    </>
  )
}

async function setup() {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  const user = userEvent.setup()
  render(<Harness onConfirm={onConfirm} onCancel={onCancel} />)
  const opener = screen.getByRole('button', { name: 'Abrir' })
  await user.click(opener)
  return {
    user,
    onConfirm,
    onCancel,
    opener,
    no: screen.getByRole('button', { name: 'Não' }),
    yes: screen.getByRole('button', { name: 'Sim' }),
  }
}

describe('ConfirmDialog — teclado', () => {
  it('as setas movem o foco entre "Não" e "Sim", sem dar a volta nas pontas', async () => {
    const { user, no, yes } = await setup()
    expect(no).toHaveFocus() // foco inicial na opção segura

    await user.keyboard('{ArrowLeft}') // ponta esquerda: nada muda
    expect(no).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(yes).toHaveFocus()

    await user.keyboard('{ArrowRight}') // ponta direita: nada muda
    expect(yes).toHaveFocus()

    await user.keyboard('{ArrowLeft}')
    expect(no).toHaveFocus()
  })

  it('Enter ativa o botão focado: "Sim" depois de →', async () => {
    const { user, onConfirm, onCancel, opener } = await setup()

    await user.keyboard('{ArrowRight}{Enter}')

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()
    expect(opener).toHaveFocus() // o foco volta a quem abriu
  })

  it('Enter no foco inicial ativa "Não"', async () => {
    const { user, onConfirm, onCancel } = await setup()

    await user.keyboard('{Enter}')

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('Esc continua equivalendo a "Não", mesmo com o foco em "Sim"', async () => {
    const { user, onConfirm, onCancel, opener } = await setup()

    await user.keyboard('{ArrowRight}{Escape}')

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
    expect(opener).toHaveFocus()
  })
})
