import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import AdminPanel from './pages/AdminPanel.jsx'
import BlogPage from './pages/BlogPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import './App.css'

function getInitialViewFromHash() {
  if (typeof window !== 'undefined' && window.location.hash === '#admin') {
    return 'admin'
  }
  return 'landing'
}

export default function App() {
  const [activeView, setActiveView] = useState(getInitialViewFromHash)
  const [pendingSection, setPendingSection] = useState(null)

  const handleNavigate = (view, sectionId = null) => {
    setActiveView(view)

    if (view === 'admin') {
      if (window.location.hash !== '#admin') {
        window.location.hash = '#admin'
      }
      setPendingSection(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (window.location.hash === '#admin') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      )
    }

    if (view === 'landing' && sectionId) {
      setPendingSection(sectionId)
    } else {
      setPendingSection(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setActiveView('admin')
        setPendingSection(null)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setActiveView((prev) => (prev === 'admin' ? 'landing' : prev))
      }
    }

    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (activeView !== 'landing' || !pendingSection) return

    const timer = setTimeout(() => {
      if (pendingSection === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        const el = document.getElementById(pendingSection)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' })
        }
      }
      setPendingSection(null)
    }, 60)

    return () => clearTimeout(timer)
  }, [activeView, pendingSection])

  return (
    <div className="app-shell">
      <Navbar activeView={activeView} onNavigate={handleNavigate} />

      {activeView === 'landing' && <LandingPage onNavigate={handleNavigate} />}
      {activeView === 'blog' && <BlogPage onNavigate={handleNavigate} />}
      {activeView === 'admin' && (
        <AdminPanel onExitAdmin={() => handleNavigate('landing', 'hero')} />
      )}
    </div>
  )
}
