import { BookOpen, Droplets, FileText, History, House, Layers, Library, Palette, Settings, SwatchBook, type LucideIcon } from 'lucide-react'
import type { StringKey } from './strings.ts'

export type Section = {
  path: string
  name: StringKey
  icon: LucideIcon
  group: 'top' | 'work' | 'library' | 'bottom'
  /** Present while the section is still to be built. */
  upcoming?: { about: StringKey; stage: number }
}

export const sections: Section[] = [
  { path: '/', name: 'home', icon: House, group: 'top' },
  { path: '/formulation', name: 'formulation', icon: Palette, group: 'work', upcoming: { about: 'formulationAbout', stage: 2 } },
  { path: '/references', name: 'references', icon: SwatchBook, group: 'work', upcoming: { about: 'referencesAbout', stage: 3 } },
  { path: '/paste', name: 'paste', icon: Droplets, group: 'work', upcoming: { about: 'pasteAbout', stage: 2 } },
  { path: '/fabrics', name: 'fabrics', icon: Layers, group: 'work', upcoming: { about: 'fabricsAbout', stage: 3 } },
  { path: '/recipes', name: 'recipes', icon: BookOpen, group: 'library', upcoming: { about: 'recipesAbout', stage: 2 } },
  { path: '/materials', name: 'materials', icon: Library, group: 'library', upcoming: { about: 'materialsAbout', stage: 2 } },
  { path: '/documents', name: 'documents', icon: FileText, group: 'library', upcoming: { about: 'documentsAbout', stage: 4 } },
  { path: '/history', name: 'history', icon: History, group: 'library', upcoming: { about: 'historyAbout', stage: 3 } },
  { path: '/settings', name: 'settings', icon: Settings, group: 'bottom' },
]
