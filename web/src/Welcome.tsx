import { useEffect } from 'react'
import { Logo } from './Logo.tsx'

const WELCOME_MS = 4000

/** The approved opening. Its wording is fixed and stays the same in both languages. */
export function Welcome({ onDone }: { onDone(): void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, WELCOME_MS)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className="welcome" lang="en" dir="ltr" style={{ animationDuration: `${WELCOME_MS}ms` }}>
      <div className="welcome-light" />
      <div className="welcome-content">
        <div className="welcome-logo"><Logo size={104} /></div>
        <p className="welcome-brand">ColorLab</p>
        <div className="welcome-greeting">
          <p>Welcome to ColorLab</p>
          <strong>Eng Abdelrahman Sayed</strong>
        </div>
      </div>
    </div>
  )
}
