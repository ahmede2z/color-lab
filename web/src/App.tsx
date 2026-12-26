import { useCallback, useState } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useParams } from 'react-router'
import { I18nProvider, useI18n } from './i18n.tsx'
import { Layout } from './Layout.tsx'
import { Home } from './pages/Home.tsx'
import { MaterialPage } from './pages/Material.tsx'
import { Materials } from './pages/Materials.tsx'
import { RecipePage } from './pages/Recipe.tsx'
import { RecipeLibrary, RecipeSection } from './pages/Recipes.tsx'
import { Settings } from './pages/Settings.tsx'
import { SupplierPage, Suppliers } from './pages/Suppliers.tsx'
import { Upcoming } from './pages/Upcoming.tsx'
import { sections } from './sections.ts'
import { Welcome } from './Welcome.tsx'

/** Gives every record its own fresh screen, so nothing typed for one can appear in another. */
function PerRecord({ page: Page }: { page: typeof MaterialPage }) {
  const { id = null } = useParams()
  return <Page key={id} id={id} />
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/formulation', element: <RecipeSection key="color" kind="color" /> },
      { path: '/formulation/new', element: <RecipePage key="color" id={null} kind="color" /> },
      { path: '/paste', element: <RecipeSection key="paste" kind="paste" /> },
      { path: '/paste/new', element: <RecipePage key="paste" id={null} kind="paste" /> },
      { path: '/recipes', element: <RecipeLibrary /> },
      { path: '/recipes/:id', element: <PerRecord page={RecipePage} /> },
      { path: '/materials', element: <Materials /> },
      { path: '/materials/new', element: <MaterialPage id={null} /> },
      { path: '/materials/suppliers', element: <Suppliers /> },
      { path: '/materials/suppliers/new', element: <SupplierPage id={null} /> },
      { path: '/materials/suppliers/:id', element: <PerRecord page={SupplierPage} /> },
      { path: '/materials/:id', element: <PerRecord page={MaterialPage} /> },
      { path: '/settings', element: <Settings /> },
      ...sections.filter((section) => section.stage).map((section) => (
        { path: section.path, element: <Upcoming section={section} /> }
      )),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

function Screens() {
  return useI18n().ready ? <RouterProvider router={router} /> : null
}

export function App({ launching }: { launching: boolean }) {
  const [welcoming, setWelcoming] = useState(launching)
  const endWelcome = useCallback(() => setWelcoming(false), [])
  return (
    <I18nProvider>
      {welcoming && <Welcome onDone={endWelcome} />}
      <div inert={welcoming}><Screens /></div>
    </I18nProvider>
  )
}
