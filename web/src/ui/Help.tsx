import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { help, type HelpKey } from '../help.ts'

/** A small question mark that explains a term in Arabic on hover, focus or tap. */
export function Help({ of }: { of: HelpKey }) {
  const [place, setPlace] = useState<CSSProperties | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const { ar, en, text } = help[of]

  function open() {
    const { left, right, top, bottom } = button.current!.getBoundingClientRect()
    const width = Math.min(320, document.documentElement.clientWidth - 24)
    const start = Math.min(Math.max((left + right) / 2 - width / 2, 12), document.documentElement.clientWidth - width - 12)
    // Open towards the larger space, so the text is never cut off by the edge of the window.
    const below = innerHeight - bottom > top
    setPlace({ width, left: start, ...(below ? { top: bottom + 8 } : { bottom: innerHeight - top + 8 }) })
  }
  const close = () => setPlace(null)

  const isOpen = place !== null
  useEffect(() => {
    if (!isOpen) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    addEventListener('keydown', onKey)
    // Reaching this by keyboard can scroll the page, so follow the button and close only once it is out of view.
    const follow = () => {
      const { top, bottom } = button.current!.getBoundingClientRect()
      if (bottom < 0 || top > innerHeight) close()
      else open()
    }
    addEventListener('scroll', follow, true)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('scroll', follow, true)
    }
  }, [isOpen])

  return (
    <span className="help">
      <button
        ref={button} type="button" lang="ar" aria-label={`شرح ${ar}`} aria-describedby={isOpen ? id : undefined}
        onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close} onClick={open}
      >?</button>
      {place && (
        <span id={id} role="tooltip" lang="ar" dir="rtl" style={place}>
          <strong>{ar} <bdi lang="en">({en})</bdi></strong>
          {text}
        </span>
      )}
    </span>
  )
}
