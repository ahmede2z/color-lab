import { useEffect, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  children: ReactNode
  confirm: string
  cancel: string
  danger?: boolean
  /** Set while the confirmed work runs. The dialog then stays open and cannot be answered again. */
  working?: string
  onConfirm(): void
  onCancel(): void
}

export function Dialog({ title, children, confirm, cancel, danger, working, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="dialog-title" closedby={working ? 'none' : undefined} onCancel={(event) => { event.preventDefault(); onCancel() }}>
      <h2 id="dialog-title">{title}</h2>
      {children}
      <p className="dialog-working" role="status">{working}</p>
      <div className="dialog-actions">
        <button className="button" autoFocus disabled={working !== undefined} onClick={onCancel}>{cancel}</button>
        <button className={danger ? 'button danger' : 'button primary'} disabled={working !== undefined} onClick={onConfirm}>{confirm}</button>
      </div>
    </dialog>
  )
}
