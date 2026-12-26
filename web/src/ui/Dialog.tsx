import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  children: ReactNode
  confirm: string
  cancel: string
  danger?: boolean
  onConfirm(): void
  onCancel(): void
}

export function Dialog({ title, children, confirm, cancel, danger, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); onCancel() }}>
      <h2 id="dialog-title">{title}</h2>
      {children}
      <div className="dialog-actions">
        <button className="button" autoFocus onClick={onCancel}>{cancel}</button>
        <button className={danger ? 'button danger' : 'button primary'} onClick={onConfirm}>{confirm}</button>
      </div>
    </dialog>
  )
}
