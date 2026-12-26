import { useCallback, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { I18nProvider, useI18n } from './i18n.tsx'
import { Layout } from './Layout.tsx'
import { Home } from './pages/Home.tsx'
import { Settings } from './pages/Settings.tsx'
import { Upcoming } from './pages/Upcoming.tsx'
import { sections } from './sections.ts'
import { Welcome } from './Welcome.tsx'

function Screens() {
  const { ready } = useI18n()
  if (!ready) return null
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<Settings />} />
        {sections.map(({ path, name, upcoming }) =>
          upcoming && <Route key={path} path={path} element={<Upcoming name={name} upcoming={upcoming} />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App({ launching }: { launching: boolean }) {
  const [welcoming, setWelcoming] = useState(launching)
  const endWelcome = useCallback(() => setWelcoming(false), [])
  return (
    <I18nProvider>
      {welcoming && <Welcome onDone={endWelcome} />}
      <div inert={welcoming}>
        <BrowserRouter><Screens /></BrowserRouter>
      </div>
    </I18nProvider>
  )
}
