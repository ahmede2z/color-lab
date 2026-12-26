import { useCallback, useState, type ComponentType } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useParams } from 'react-router'
import { I18nProvider, useI18n } from './i18n.tsx'
import { Layout } from './Layout.tsx'
import { Compare } from './pages/Compare.tsx'
import { DocumentPage } from './pages/Document.tsx'
import { Documents } from './pages/Documents.tsx'
import { FabricPage, Fabrics } from './pages/Fabrics.tsx'
import { History } from './pages/History.tsx'
import { Home } from './pages/Home.tsx'
import { MaterialPage } from './pages/Material.tsx'
import { Materials } from './pages/Materials.tsx'
import { PreparationSheet } from './pages/PreparationSheet.tsx'
import { RecipePage } from './pages/Recipe.tsx'
import { RecipeLibrary, RecipeSection } from './pages/Recipes.tsx'
import { ReferencePage, References } from './pages/References.tsx'
import { Search } from './pages/Search.tsx'
import { Settings } from './pages/Settings.tsx'
import { SupplierPage, Suppliers } from './pages/Suppliers.tsx'
import { VersionPage } from './pages/Version.tsx'
import { Welcome } from './Welcome.tsx'

/** Gives every record its own fresh screen, so nothing typed for one can appear in another. */
function PerRecord({ page: Page }: { page: ComponentType<{ id: string }> }) {
  const { id = '' } = useParams()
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
      { path: '/recipes/:id/versions/:revision', element: <VersionPage /> },
      { path: '/recipes/:id/versions/:revision/prepare', element: <PreparationSheet /> },
      { path: '/search', element: <Search /> },
      { path: '/references', element: <References /> },
      { path: '/references/new', element: <ReferencePage id={null} /> },
      { path: '/references/:id', element: <PerRecord page={ReferencePage} /> },
      { path: '/fabrics', element: <Fabrics /> },
      { path: '/fabrics/new', element: <FabricPage id={null} /> },
      { path: '/fabrics/:id', element: <PerRecord page={FabricPage} /> },
      { path: '/documents', element: <Documents /> },
      { path: '/documents/:id', element: <PerRecord page={DocumentPage} /> },
      { path: '/history', element: <History /> },
      { path: '/compare', element: <Compare /> },
      { path: '/settings', element: <Settings /> },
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
