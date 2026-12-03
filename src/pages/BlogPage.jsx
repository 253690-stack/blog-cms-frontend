import { useCallback, useEffect, useMemo, useState } from 'react'
import BlockRenderer from '../components/BlockRenderer.jsx'
import { getDocumentId, getDocuments } from '../services/api.js'

function getArticlePreview(doc) {
  const blocks = Array.isArray(doc?.canvas_blocks) ? doc.canvas_blocks : []
  const textBlock = blocks.find((b) => {
    const type = (b.block_type || '').toLowerCase()
    return type === 'paragraph' || type === 'text' || type === 'p' || type === 'h2'
  })
  const raw =
    textBlock?.content_payload?.text ??
    textBlock?.content_payload?.content ??
    blocks[0]?.content_payload?.text ??
    ''
  if (!raw) return 'Artículo técnico publicado desde el CMS visual.'
  return raw.length > 150 ? `${raw.slice(0, 150)}...` : raw
}

export default function BlogPage({ onNavigate }) {
  const [articles, setArticles] = useState([])
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const loadPublishedArticles = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getDocuments('PUBLICADO')
      setArticles(data)
      setSelectedArticle((prev) => {
        if (!prev) return null
        const prevId = getDocumentId(prev)
        return data.find((item) => getDocumentId(item) === prevId) || null
      })
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los artículos publicados.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getDocuments('PUBLICADO')
      .then((data) => {
        if (!active) return
        setArticles(data)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'No se pudieron cargar los artículos publicados.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredArticles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return articles
    return articles.filter(
      (doc) =>
        (doc.title || '').toLowerCase().includes(q) ||
        (doc.slug || '').toLowerCase().includes(q),
    )
  }, [articles, searchTerm])

  if (selectedArticle) {
    return (
      <main className="blog-container">
        <div className="blog-reader-topbar">
          <button
            type="button"
            className="btn-cyan-outline btn-sm"
            onClick={() => setSelectedArticle(null)}
          >
            ← Volver al Blog
          </button>
          <span className="blog-slug-pill">/{selectedArticle.slug}</span>
        </div>

        <article className="blog-reader-paper">
          <header className="blog-reader-header">
            <div className="blog-meta-row">
              <span className="status-badge status-published">
                {selectedArticle.status || 'PUBLICADO'}
              </span>
              <span className="meta-muted">
                {(selectedArticle.canvas_blocks || []).length} bloques
              </span>
            </div>
            <h1 className="blog-reader-title">{selectedArticle.title}</h1>
          </header>

          <div className="blog-reader-content">
            <BlockRenderer blocks={selectedArticle.canvas_blocks || []} allowCopy />
          </div>
        </article>
      </main>
    )
  }

  return (
    <main className="blog-container">
      <header className="blog-header">
        <div>
          <h1 className="blog-page-title">Publicaciones</h1>
          <p className="blog-page-subtitle">
            Artículos sobre ingeniería de software, sistemas y arquitectura web.
          </p>
        </div>

        <div className="blog-header-actions">
          <input
            type="search"
            className="blog-search-input"
            placeholder="Buscar por título o slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Buscar artículos publicados"
          />
          <button
            type="button"
            className="btn-secondary-nav"
            onClick={loadPublishedArticles}
            disabled={loading}
          >
            {loading ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </header>

      {error && (
        <div className="alert-banner alert-error" role="alert">
          <div>
            <strong>Error de conexión con FastAPI:</strong> {error}
          </div>
          <button type="button" className="btn-retry" onClick={loadPublishedArticles}>
            Reintentar
          </button>
        </div>
      )}

      {loading ? (
        <div className="blog-state-box">
          <div className="spinner" aria-hidden="true" />
          <p>Cargando artículos publicados desde http://127.0.0.1:8000...</p>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="blog-state-box">
          <h2>No hay artículos publicados todavía</h2>
          <p>
            {searchTerm
              ? 'No hay coincidencias con tu búsqueda actual.'
              : 'Pronto encontrarás nuevos artículos técnicos en esta sección.'}
          </p>
          <button
            type="button"
            className="btn-cyan-outline"
            onClick={() => onNavigate('landing', 'hero')}
          >
            Volver al Portafolio
          </button>
        </div>
      ) : (
        <section className="blog-cards-grid">
          {filteredArticles.map((doc) => {
            const docId = getDocumentId(doc)
            return (
              <article
                key={docId || doc.slug}
                className="blog-card"
                onClick={() => setSelectedArticle(doc)}
              >
                <div className="blog-card-meta">
                  <span className="status-badge status-published">
                    {doc.status || 'PUBLICADO'}
                  </span>
                  <span className="blog-slug-pill">/{doc.slug}</span>
                </div>
                <h2 className="blog-card-title">{doc.title}</h2>
                <p className="blog-card-excerpt">{getArticlePreview(doc)}</p>
                <div className="blog-card-footer">
                  <span className="meta-muted">
                    {(doc.canvas_blocks || []).length} bloques
                  </span>
                  <button
                    type="button"
                    className="project-action-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedArticle(doc)
                    }}
                  >
                    Leer artículo →
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}
