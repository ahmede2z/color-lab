import { Menu } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useI18n } from './i18n.tsx'
import { Logo } from './Logo.tsx'
import { GlobalSearch } from './ui/GlobalSearch.tsx'
import { sections, type Section } from './sections.ts'

export function Layout() {
  const { language, notice, setLanguage, t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)

  const links = (group: Section['group']) => (
    <ul>
      {sections.filter((section) => section.group === group).map(({ path, name, icon: Icon }) => (
        <li key={path}>
          <NavLink to={path} end={path === '/'} onClick={() => setMenuOpen(false)}>
            <Icon size={18} aria-hidden="true" />
            {t(name)}
          </NavLink>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="layout">
      <header className="topbar">
        <button className="menu-button" aria-expanded={menuOpen} aria-controls="main-menu" onClick={() => setMenuOpen(!menuOpen)}>
          <Menu size={20} aria-hidden="true" />
          {t('menu')}
        </button>
        <span className="brand" dir="ltr"><Logo />ColorLab</span>
        <GlobalSearch />
        <button
          className="language-button"
          lang={language === 'ar' ? 'en' : 'ar'}
          onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
        >
          {language === 'ar' ? 'English' : 'العربية'}
        </button>
      </header>
      <nav id="main-menu" className={menuOpen ? 'sidebar open' : 'sidebar'} aria-label={t('mainMenu')}>
        {links('top')}
        <h2>{t('groupWork')}</h2>
        {links('work')}
        <h2>{t('groupLibrary')}</h2>
        {links('library')}
        <div className="sidebar-end">{links('bottom')}</div>
      </nav>
      <main>
        {notice && <p className="notice" role="alert">{t(notice.key, notice.values)}</p>}
        <Outlet />
      </main>
    </div>
  )
}
