import { useCallback, useEffect, useState } from 'react'

export type Loaded<T> = { data: T | null; error: unknown; reload(): void }

/** Loads data when the screen opens and again whenever `key` changes. */
export function useLoad<T>(load: () => Promise<T>, key = ''): Loaded<T> {
  const [state, setState] = useState<{ data: T | null; error: unknown }>({ data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    load().then(
      (data) => { if (current) setState({ data, error: null }) },
      (error: unknown) => { if (current) setState({ data: null, error }) },
    )
    return () => { current = false }
    // `load` is a new function on every render; `key` says when its result would differ.
  }, [key, attempt])

  return { ...state, reload: useCallback(() => setAttempt((count) => count + 1), []) }
}
