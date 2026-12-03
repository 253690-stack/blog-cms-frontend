import { useState } from 'react'

export default function Navbar({ activeView, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false)

  const handleSectionClick = (sectionId) => {
    setMenuOpen(false)
    onNavigate('landing', sectionId)
  }

  const handleViewClick = (view) => {
    setMenuOpen(false)
    onNavigate(view)
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="navbar-logo"
          onClick={() => handleSectionClick('hero')}
          aria-label="Ir al inicio de Brandon.dev"
        >
          <span className="logo-bracket">&lt;</span>
          <span className="logo-text">Brandon.dev</span>
          <span className="logo-bracket">/&gt;</span>
        </button>

        <button
          type="button"
          className="navbar-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Abrir menú de navegación"
          aria-expanded={menuOpen}
        >
          <span className="toggle-line" />
          <span className="toggle-line" />
          <span className="toggle-line" />
        </button>

        <nav className={`navbar-links ${menuOpen ? 'is-open' : ''}`}>
          <button
            type="button"
            className={`nav-link ${activeView === 'landing' ? 'nav-link-subtle' : ''}`}
            onClick={() => handleSectionClick('sobre-mi')}
          >
            Sobre mí
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => handleSectionClick('lenguajes')}
          >
            Lenguajes
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => handleSectionClick('proyectos')}
          >
            Proyectos
          </button>
          <button
            type="button"
            className={`nav-link ${activeView === 'blog' ? 'is-active' : ''}`}
            onClick={() => handleViewClick('blog')}
          >
            Publicaciones
          </button>
        </nav>
      </div>
    </header>
  )
}
