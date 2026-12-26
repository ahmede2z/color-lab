import { useLayoutEffect, useRef, useState } from 'react'

/**
 * A value kept in the page address but shown at once. The address follows a moment later, and on a slow
 * computer that moment is long enough for typed letters to be lost if the screen waited for it.
 */
export function useAddressValue(address: string) {
  const [shown, setShown] = useState(address)
  const sent = useRef<string[]>([])

  // Layout effects run before another key can arrive. Ordinary ones can run after it, and would forget its letter.
  useLayoutEffect(() => {
    const at = sent.current.indexOf(address)
    // Our own change arriving late is already on screen. Anything else, such as the Back button, is new.
    if (at >= 0) sent.current.splice(0, at + 1)
    else {
      sent.current = []
      setShown(address)
    }
  }, [address])
  useLayoutEffect(() => { if (shown === address) sent.current = [] }, [shown, address])

  /** Call this together with the change of address. */
  const send = (value: string) => {
    sent.current.push(value)
    setShown(value)
  }
  return { shown, send, setShown }
}
