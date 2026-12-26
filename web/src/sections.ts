import { BookOpen, Droplets, FileText, History, House, Layers, Library, Palette, Settings, SwatchBook, type LucideIcon } from 'lucide-react'
import type { StringKey } from './strings.ts'

export type Section = {
  path: string
  name: StringKey
  icon: LucideIcon
  group: 'top' | 'work' | 'library' | 'bottom'
  about?: StringKey
  /** Present while the section is still to be built. */
  stage?: number
}

export const sections: Section[] = [
  { path: '/', name: 'home', icon: House, group: 'top' },
  { path: '/formulation', name: 'formulation', icon: Palette, group: 'work', about: 'formulationAbout' },
  { path: '/references', name: 'references', icon: SwatchBook, group: 'work', about: 'referencesAbout', stage: 3 },
  { path: '/paste', name: 'paste', icon: Droplets, group: 'work', about: 'pasteAbout' },
  { path: '/fabrics', name: 'fabrics', icon: Layers, group: 'work', about: 'fabricsAbout', stage: 3 },
  { path: '/recipes', name: 'recipes', icon: BookOpen, group: 'library', about: 'recipesAbout' },
  { path: '/materials', name: 'materials', icon: Library, group: 'library', about: 'materialsAbout' },
  { path: '/documents', name: 'documents', icon: FileText, group: 'library', about: 'documentsAbout', stage: 4 },
  { path: '/history', name: 'history', icon: History, group: 'library', about: 'historyAbout', stage: 3 },
  { path: '/settings', name: 'settings', icon: Settings, group: 'bottom' },
]
