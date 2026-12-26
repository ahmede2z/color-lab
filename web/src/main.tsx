import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'

// The starter opens /?launch=1. Removing it means a page reload does not replay the welcome.
const address = new URL(location.href)
const launching = address.searchParams.has('launch')
if (launching) {
  address.searchParams.delete('launch')
  history.replaceState(null, '', address)
}

// Load the fonts first so text does not change shape during the welcome.
const fonts = Promise.all([
  document.fonts.load('600 1rem "IBM Plex Sans"'),
  document.fonts.load('400 1rem "IBM Plex Sans"'),
  document.fonts.load('400 1rem "IBM Plex Sans Arabic"', 'ع'),
]).catch(() => {})
await Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 800))])

createRoot(document.getElementById('root')!).render(
  <StrictMode><App launching={launching} /></StrictMode>,
)
