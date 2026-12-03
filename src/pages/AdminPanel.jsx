import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BlockItem } from '../components/BlockRenderer.jsx'
import {
  createDocument,
  DEFAULT_STYLE_CONFIG,
  deleteDocument,
  getDocumentId,
  getDocuments,
  getSsgStatus,
  triggerSsgBuild,
  updateDocument,
} from '../services/api.js'

const BLOCK_PRESETS = [
  {
    type: 'h1',
    label: '+ Título Principal (H1)',
    shortLabel: 'H1',
    defaultPayload: { text: 'Título Principal del Artículo' },
    defaultStyle: {
      ...DEFAULT_STYLE_CONFIG,
      fontFamily: 'Inter, sans-serif',
      fontSize: '34px',
      paddingTop: '16px',
      paddingBottom: '12px',
      textAlign: 'left',
      color: '#e6f1ff',
    },
  },
  {
    type: 'h2',
    label: '+ Subtítulo (H2)',
    shortLabel: 'H2',
    defaultPayload: { text: 'Subtítulo de Sección' },
    defaultStyle: {
      ...DEFAULT_STYLE_CONFIG,
      fontFamily: 'Inter, sans-serif',
      fontSize: '24px',
      paddingTop: '16px',
      paddingBottom: '8px',
      textAlign: 'left',
      color: '#38bdf8',
    },
  },
  {
    type: 'paragraph',
    label: '+ Párrafo de Texto',
    shortLabel: 'Párrafo',
    defaultPayload: {
      text: 'Escribe aquí el desarrollo técnico de tu artículo. Puedes ajustar su tipografía, alineación, tamaño y color en el inspector lateral.',
    },
    defaultStyle: {
      ...DEFAULT_STYLE_CONFIG,
      fontFamily: 'Inter, sans-serif',
      fontSize: '16px',
      paddingTop: '10px',
      paddingBottom: '10px',
      textAlign: 'left',
      color: '#8892b0',
    },
  },
  {
    type: 'code',
    label: '+ Bloque de Código',
    shortLabel: 'Código',
    defaultPayload: {
      language: 'python',
      code: 'from fastapi import FastAPI\n\napp = FastAPI(title="Blog CMS API")\n\n@app.get("/health")\ndef health():\n    return {"status": "ok"}',
    },
    defaultStyle: {
      ...DEFAULT_STYLE_CONFIG,
      fontFamily: 'Fira Code, monospace',
      fontSize: '14px',
      paddingTop: '12px',
      paddingBottom: '12px',
      textAlign: 'left',
      color: '#e6f1ff',
    },
  },
  {
    type: 'image',
    label: '+ Imagen (URL)',
    shortLabel: 'Imagen',
    defaultPayload: {
      url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=80',
      alt: 'Código en pantalla',
      caption: 'Arquitectura y desarrollo de software.',
    },
    defaultStyle: {
      ...DEFAULT_STYLE_CONFIG,
      fontFamily: 'Inter, sans-serif',
      fontSize: '14px',
      paddingTop: '14px',
      paddingBottom: '14px',
      textAlign: 'center',
      color: '#8892b0',
    },
  },
]

const FONT_OPTIONS = [
  { label: 'Inter (Sans)', value: 'Inter, sans-serif' },
  { label: 'Merriweather (Serif)', value: 'Merriweather, serif' },
  { label: 'Fira Code (Monospace)', value: 'Fira Code, monospace' },
]

const COLOR_OPTIONS = [
  { label: 'Blanco', value: '#e6f1ff' },
  { label: 'Cian', value: '#38bdf8' },
  { label: 'Gris', value: '#8892b0' },
]

const ALIGN_OPTIONS = [
  { label: 'Izquierda', value: 'left' },
  { label: 'Centro', value: 'center' },
  { label: 'Derecha', value: 'right' },
]

const CODE_LANGUAGES = ['python', 'javascript', 'jsx', 'cpp', 'c', 'java', 'sql', 'bash', 'json']

function AutoResizeTextarea({ value, onChange, className, placeholder, rows = 2 }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      rows={rows}
      className={className}
      value={value}
      placeholder={placeholder}
      onChange={onChange}
    />
  )
}

function createBlockId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function slugify(value) {
  return (value || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function parsePx(value, fallback) {
  if (typeof value === 'number' && !Number.isNaN(value)) return value
  const parsed = parseInt(String(value || ''), 10)
  return Number.isNaN(parsed) ? fallback : parsed
}

function normalizeBlockType(rawType) {
  const type = (rawType || 'paragraph').toLowerCase()
  if (type === 'h1' || type === 'heading' || type === 'titulo') return 'h1'
  if (type === 'h2' || type === 'subheading' || type === 'subtitulo') return 'h2'
  if (type === 'code' || type === 'codigo') return 'code'
  if (type === 'image' || type === 'imagen' || type === 'img') return 'image'
  return 'paragraph'
}

function getBlockLabel(rawType) {
  const normalized = normalizeBlockType(rawType)
  return BLOCK_PRESETS.find((p) => p.type === normalized)?.shortLabel || 'Bloque'
}

function formatLatestSyncSummary(statusData, lastSyncResponse) {
  const count = Array.isArray(statusData)
    ? statusData.length
    : statusData && typeof statusData === 'object' && typeof statusData.total === 'number'
      ? statusData.total
      : lastSyncResponse
        ? 1
        : 0

  if (lastSyncResponse && typeof lastSyncResponse === 'object') {
    const timeText =
      lastSyncResponse.timestamp ||
      lastSyncResponse.created_at ||
      lastSyncResponse.fecha ||
      lastSyncResponse.built_at ||
      ''
    return {
      online: true,
      badge: `En línea (${count} actualizaciones)`,
      timestamp: timeText,
    }
  }

  if (Array.isArray(statusData)) {
    const latest = statusData.length > 0 ? statusData[statusData.length - 1] : null
    const timeText =
      latest && typeof latest === 'object'
        ? latest.timestamp || latest.created_at || latest.fecha || ''
        : ''
    return {
      online: true,
      badge: `En línea (${statusData.length} actualizaciones)`,
      timestamp: timeText,
    }
  }

  if (statusData && typeof statusData === 'object') {
    return {
      online: true,
      badge: `En línea (${count} actualizaciones)`,
      timestamp: statusData.timestamp || statusData.created_at || '',
    }
  }

  return {
    online: false,
    badge: 'Sin conexión',
    timestamp: '',
  }
}

export default function AdminPanel({ onExitAdmin }) {
  const [documents, setDocuments] = useState([])
  const [docsLoading, setDocsLoading] = useState(true)

  const [currentDocId, setCurrentDocId] = useState(null)
  const [currentDocStatus, setCurrentDocStatus] = useState('NUEVO')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [blocks, setBlocks] = useState([])
  const [selectedBlockId, setSelectedBlockId] = useState(null)

  const [showInspector, setShowInspector] = useState(true)
  const [dragIndex, setDragIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const [isEditingInput, setIsEditingInput] = useState(false)

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const [ssgStatusData, setSsgStatusData] = useState(null)
  const [ssgError, setSsgError] = useState('')
  const [ssgBuilding, setSsgBuilding] = useState(false)
  const [lastSsgBuild, setLastSsgBuild] = useState(null)

  const showToast = (type, message) => {
    setFeedback({ type, message })
  }

  const loadAllDocuments = useCallback(async () => {
    setDocsLoading(true)
    try {
      const list = await getDocuments()
      setDocuments(list)
    } catch (err) {
      showToast('error', `No se pudieron cargar los documentos: ${err.message}`)
    } finally {
      setDocsLoading(false)
    }
  }, [])

  const loadSsgStatus = useCallback(async () => {
    setSsgError('')
    try {
      const data = await getSsgStatus()
      setSsgStatusData(data)
    } catch (err) {
      setSsgError(err.message || 'Servidor sin respuesta')
    }
  }, [])

  useEffect(() => {
    let active = true

    getDocuments()
      .then((list) => {
        if (!active) return
        setDocuments(list)
      })
      .catch((err) => {
        if (!active) return
        setFeedback({
          type: 'error',
          message: `No se pudieron cargar los documentos: ${err.message}`,
        })
      })
      .finally(() => {
        if (active) setDocsLoading(false)
      })

    getSsgStatus()
      .then((data) => {
        if (!active) return
        setSsgStatusData(data)
        setSsgError('')
      })
      .catch((err) => {
        if (!active) return
        setSsgError(err.message || 'Servidor sin respuesta')
      })

    return () => {
      active = false
    }
  }, [])

  const drafts = useMemo(
    () => documents.filter((d) => (d.status || '').toUpperCase() !== 'PUBLICADO'),
    [documents],
  )

  const published = useMemo(
    () => documents.filter((d) => (d.status || '').toUpperCase() === 'PUBLICADO'),
    [documents],
  )

  const selectedBlock = useMemo(
    () => blocks.find((b) => b.block_id === selectedBlockId) || null,
    [blocks, selectedBlockId],
  )

  const syncSummary = useMemo(() => {
    if (ssgError && !lastSsgBuild) {
      return {
        online: false,
        badge: 'Sin conexión',
        timestamp: '',
      }
    }
    return formatLatestSyncSummary(ssgStatusData, lastSsgBuild)
  }, [ssgStatusData, ssgError, lastSsgBuild])

  const resetEditor = () => {
    setCurrentDocId(null)
    setCurrentDocStatus('NUEVO')
    setTitle('')
    setSlug('')
    setSlugTouched(false)
    setBlocks([])
    setSelectedBlockId(null)
  }

  const handleResetDraftCanvas = () => {
    const confirmed = window.confirm(
      '¿Seguro que deseas restablecer el borrador del lienzo? Se limpiarán el título, slug y bloques actuales sin eliminar ningún artículo de la base de datos.',
    )
    if (!confirmed) return
    resetEditor()
    showToast('success', 'Lienzo restablecido para comenzar un nuevo artículo.')
  }

  const handleLoadDocument = (doc) => {
    const docId = getDocumentId(doc)
    const normalizedBlocks = (doc.canvas_blocks || []).map((b, idx) => ({
      block_id: b.block_id || createBlockId(),
      block_type: b.block_type || 'paragraph',
      order_index: typeof b.order_index === 'number' ? b.order_index : idx,
      content_payload: { ...(b.content_payload || {}) },
      style_config: {
        ...DEFAULT_STYLE_CONFIG,
        ...(b.style_config || {}),
      },
    }))

    setCurrentDocId(docId)
    setCurrentDocStatus((doc.status || 'BORRADOR').toUpperCase())
    setTitle(doc.title || '')
    setSlug(doc.slug || '')
    setSlugTouched(true)
    setBlocks(normalizedBlocks)
    setSelectedBlockId(normalizedBlocks[0]?.block_id || null)
    setFeedback(null)
  }

  const handleTitleChange = (nextTitle) => {
    setTitle(nextTitle)
    if (!slugTouched) {
      setSlug(slugify(nextTitle))
    }
  }

  const handleAddBlock = (preset) => {
    const newBlock = {
      block_id: createBlockId(),
      block_type: preset.type,
      order_index: blocks.length,
      content_payload: { ...preset.defaultPayload },
      style_config: { ...preset.defaultStyle },
    }
    setBlocks((prev) => [...prev, newBlock])
    setSelectedBlockId(newBlock.block_id)
  }

  const handleUpdateBlockPayload = (blockId, field, value) => {
    setBlocks((prev) =>
      prev.map((blk) =>
        blk.block_id === blockId
          ? {
              ...blk,
              content_payload: {
                ...blk.content_payload,
                [field]: value,
              },
            }
          : blk,
      ),
    )
  }

  const handleUpdateBlockStyle = (blockId, styleField, value) => {
    setBlocks((prev) =>
      prev.map((blk) =>
        blk.block_id === blockId
          ? {
              ...blk,
              style_config: {
                ...DEFAULT_STYLE_CONFIG,
                ...blk.style_config,
                [styleField]: value,
              },
            }
          : blk,
      ),
    )
  }

  const handleResetBlockStyle = (blockId) => {
    setBlocks((prev) =>
      prev.map((blk) => {
        if (blk.block_id !== blockId) return blk
        const preset = BLOCK_PRESETS.find(
          (p) => p.type === normalizeBlockType(blk.block_type),
        )
        return {
          ...blk,
          style_config: { ...(preset?.defaultStyle || DEFAULT_STYLE_CONFIG) },
        }
      }),
    )
  }

  const handleMoveBlock = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= blocks.length) return
    const next = [...blocks]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    setBlocks(next.map((blk, idx) => ({ ...blk, order_index: idx })))
  }

  const handleDragStart = (e, index) => {
    if (isEditingInput) {
      e.preventDefault()
      return
    }
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }

  const handleDragOver = (e, index) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverIndex !== index) {
      setDragOverIndex(index)
    }
  }

  const handleDrop = (e, targetIndex) => {
    e.preventDefault()
    const sourceIndex =
      dragIndex !== null ? dragIndex : Number(e.dataTransfer.getData('text/plain'))
    setDragIndex(null)
    setDragOverIndex(null)

    if (
      Number.isNaN(sourceIndex) ||
      sourceIndex < 0 ||
      sourceIndex >= blocks.length ||
      sourceIndex === targetIndex
    ) {
      return
    }

    const next = [...blocks]
    const [moved] = next.splice(sourceIndex, 1)
    next.splice(targetIndex, 0, moved)
    setBlocks(next.map((blk, idx) => ({ ...blk, order_index: idx })))
  }

  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const handleDeleteBlock = (blockId) => {
    setBlocks((prev) => {
      const filtered = prev
        .filter((blk) => blk.block_id !== blockId)
        .map((blk, idx) => ({ ...blk, order_index: idx }))
      if (selectedBlockId === blockId) {
        setSelectedBlockId(filtered[0]?.block_id || null)
      }
      return filtered
    })
  }

  const handleSaveDocument = async (targetStatus) => {
    const cleanTitle = title.trim()
    const cleanSlug = (slug.trim() || slugify(cleanTitle)).trim()

    if (!cleanTitle) {
      showToast('error', 'Ingresa un título para el artículo antes de guardar.')
      return
    }
    if (!cleanSlug) {
      showToast('error', 'Ingresa un slug válido para el artículo.')
      return
    }

    setSlug(cleanSlug)
    setSaving(true)
    setFeedback(null)

    const payload = {
      title: cleanTitle,
      slug: cleanSlug,
      status: targetStatus,
      canvas_blocks: blocks.map((blk, idx) => ({
        block_id: blk.block_id || createBlockId(),
        block_type: blk.block_type,
        order_index: idx,
        content_payload: blk.content_payload || {},
        style_config: {
          ...DEFAULT_STYLE_CONFIG,
          ...(blk.style_config || {}),
        },
      })),
    }

    try {
      const saved = currentDocId
        ? await updateDocument(currentDocId, payload)
        : await createDocument(payload)

      const savedId = getDocumentId(saved) || currentDocId
      setCurrentDocId(savedId)
      setCurrentDocStatus(targetStatus)
      setSlugTouched(true)

      await loadAllDocuments()
      showToast(
        'success',
        targetStatus === 'PUBLICADO'
          ? 'Artículo publicado correctamente y disponible en Publicaciones.'
          : 'Borrador guardado correctamente.',
      )
    } catch (err) {
      showToast('error', `Error al guardar: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteDocumentById = async (docId, docTitle = '') => {
    if (!docId) return
    const confirmed = window.confirm(
      '¿Seguro que deseas eliminar permanentemente este artículo?',
    )
    if (!confirmed) return

    setDeleting(true)
    setFeedback(null)
    try {
      await deleteDocument(docId)
      if (currentDocId === docId) {
        resetEditor()
      }
      await loadAllDocuments()
      showToast(
        'success',
        `Artículo ${docTitle ? `"${docTitle}"` : ''} eliminado permanentemente.`,
      )
    } catch (err) {
      showToast('error', `No se pudo eliminar: ${err.message}`)
    } finally {
      setDeleting(false)
    }
  }

  const handleTriggerSsgBuild = async () => {
    setSsgBuilding(true)
    setSsgError('')
    try {
      const motivo = title.trim()
        ? `Sincronización desde Editor: ${title.trim()}`
        : 'Sincronización manual desde Consola'
      const res = await triggerSsgBuild(motivo)
      setLastSsgBuild({
        ...(typeof res === 'object' && res !== null ? res : { message: String(res || '') }),
        motivo: res?.motivo || motivo,
        timestamp: res?.timestamp || res?.created_at || new Date().toLocaleTimeString(),
      })
      await loadSsgStatus()
      showToast('success', 'Sitio público sincronizado correctamente.')
    } catch (err) {
      setSsgError(err.message || 'Error al sincronizar el sitio público')
      showToast('error', `Error al sincronizar: ${err.message}`)
    } finally {
      setSsgBuilding(false)
    }
  }

  const selectedStyle = selectedBlock
    ? { ...DEFAULT_STYLE_CONFIG, ...(selectedBlock.style_config || {}) }
    : DEFAULT_STYLE_CONFIG

  return (
    <main className="admin-studio-shell">
      <section className="ssg-pipeline-bar" aria-label="Sincronización Web">
        <div className="ssg-status-info">
          <span
            className={`ssg-dot ${syncSummary.online ? 'is-online' : 'is-offline'}`}
            aria-hidden="true"
          />
          <div className="ssg-copy">
            <div className="ssg-title-row">
              <span className="ssg-title">Sincronización Web (API #2)</span>
              <span className="ssg-badge">{syncSummary.badge}</span>
              {syncSummary.timestamp && (
                <span className="ssg-timestamp">Última: {syncSummary.timestamp}</span>
              )}
            </div>
            <p className="ssg-detail">
              Notifica al servidor público para reflejar los cambios publicados
            </p>
          </div>
        </div>

        <div className="ssg-actions">
          {onExitAdmin && (
            <button
              type="button"
              className="btn-secondary-nav btn-xs"
              onClick={onExitAdmin}
            >
              ← Vista Pública
            </button>
          )}
          <button
            type="button"
            className="btn-secondary-nav btn-xs"
            onClick={loadSsgStatus}
            disabled={ssgBuilding}
          >
            Comprobar Conexión
          </button>
          <button
            type="button"
            className="btn-cyan-outline btn-xs"
            onClick={handleTriggerSsgBuild}
            disabled={ssgBuilding}
          >
            {ssgBuilding ? 'Sincronizando...' : 'Sincronizar Sitio Público'}
          </button>
        </div>
      </section>

      {feedback && (
        <div
          className={`admin-toast ${feedback.type === 'error' ? 'toast-error' : 'toast-success'}`}
          role="status"
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar notificación"
          >
            ✕
          </button>
        </div>
      )}

      <div
        className={`admin-three-columns ${showInspector ? '' : 'inspector-collapsed'}`}
      >
        {/* COLUMNA IZQUIERDA: Paleta de Bloques y Archivos */}
        <aside className="admin-panel-col admin-left-col">
          <div className="panel-section">
            <div className="panel-section-header">
              <h2>Paleta de Bloques</h2>
              <button
                type="button"
                className="btn-new-doc"
                onClick={resetEditor}
                title="Crear nuevo documento en blanco"
              >
                + Nuevo
              </button>
            </div>
            <p className="panel-hint">Haz clic para agregar al lienzo central:</p>

            <div className="block-palette-list">
              {BLOCK_PRESETS.map((preset) => (
                <button
                  key={preset.type}
                  type="button"
                  className="palette-btn"
                  onClick={() => handleAddBlock(preset)}
                >
                  <span>{preset.label}</span>
                  <span className="palette-tag">{preset.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="panel-section panel-files-section">
            <div className="panel-section-header">
              <h2>Archivos del CMS</h2>
              <button
                type="button"
                className="btn-icon-subtle"
                onClick={loadAllDocuments}
                disabled={docsLoading}
                title="Recargar lista desde FastAPI"
              >
                ↻
              </button>
            </div>

            {docsLoading ? (
              <p className="panel-hint">Cargando documentos...</p>
            ) : (
              <div className="files-groups">
                <div className="file-group">
                  <h3 className="file-group-title">
                    Borradores <span>({drafts.length})</span>
                  </h3>
                  {drafts.length === 0 ? (
                    <p className="file-empty">Sin borradores</p>
                  ) : (
                    <ul className="file-list">
                      {drafts.map((doc) => {
                        const docId = getDocumentId(doc)
                        const isActive = currentDocId === docId
                        return (
                          <li
                            key={docId || doc.slug}
                            className={`file-item ${isActive ? 'is-selected' : ''}`}
                            onClick={() => handleLoadDocument(doc)}
                          >
                            <div className="file-item-info">
                              <span className="file-item-title">{doc.title}</span>
                              <span className="file-item-slug">/{doc.slug}</span>
                            </div>
                            <button
                              type="button"
                              className="btn-danger-sm"
                              disabled={deleting}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteDocumentById(docId, doc.title)
                              }}
                            >
                              Eliminar
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>

                <div className="file-group">
                  <h3 className="file-group-title">
                    Publicados <span>({published.length})</span>
                  </h3>
                  {published.length === 0 ? (
                    <p className="file-empty">Sin artículos publicados</p>
                  ) : (
                    <ul className="file-list">
                      {published.map((doc) => {
                        const docId = getDocumentId(doc)
                        const isActive = currentDocId === docId
                        return (
                          <li
                            key={docId || doc.slug}
                            className={`file-item ${isActive ? 'is-selected' : ''}`}
                            onClick={() => handleLoadDocument(doc)}
                          >
                            <div className="file-item-info">
                              <span className="file-item-title">{doc.title}</span>
                              <span className="file-item-slug">/{doc.slug}</span>
                            </div>
                            <button
                              type="button"
                              className="btn-danger-sm"
                              disabled={deleting}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteDocumentById(docId, doc.title)
                              }}
                            >
                              Eliminar
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* COLUMNA CENTRAL: Live Canvas */}
        <section className="admin-panel-col admin-center-col">
          <div className="canvas-toolbar">
            <div className="canvas-doc-badge">
              <span
                className={`status-badge ${
                  currentDocStatus === 'PUBLICADO'
                    ? 'status-published'
                    : currentDocStatus === 'BORRADOR'
                      ? 'status-draft'
                      : 'status-new'
                }`}
              >
                {currentDocStatus}
              </span>
              <span className="canvas-block-count">{blocks.length} bloques</span>
            </div>

            <div className="canvas-toolbar-actions">
              <button
                type="button"
                className="btn-draft"
                disabled={saving}
                onClick={() => handleSaveDocument('BORRADOR')}
              >
                {saving ? 'Guardando...' : 'Guardar Borrador'}
              </button>
              <button
                type="button"
                className="btn-publish"
                disabled={saving}
                onClick={() => handleSaveDocument('PUBLICADO')}
              >
                {saving ? 'Publicando...' : 'Publicar Ahora'}
              </button>
              <button
                type="button"
                className="btn-reset-draft"
                onClick={handleResetDraftCanvas}
              >
                Restablecer borrador
              </button>
              <button
                type="button"
                className={`btn-toggle-inspector ${showInspector ? 'is-open' : ''}`}
                onClick={() => setShowInspector((prev) => !prev)}
              >
                {showInspector ? '🎨 Ocultar Estilos' : '🎨 Personalizar Estilos'}
              </button>
            </div>
          </div>

          <div className="canvas-metadata-bar">
            <div className="meta-field">
              <label htmlFor="doc-title-input">Título del Artículo</label>
              <input
                id="doc-title-input"
                type="text"
                className="meta-input meta-input-title"
                placeholder="Ej. Arquitectura limpia con FastAPI y React"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>

            <div className="meta-field meta-field-slug">
              <div className="slug-label-row">
                <label htmlFor="doc-slug-input">Slug automático</label>
                {slugTouched && (
                  <button
                    type="button"
                    className="btn-slug-auto"
                    onClick={() => {
                      setSlugTouched(false)
                      setSlug(slugify(title))
                    }}
                  >
                    Auto
                  </button>
                )}
              </div>
              <input
                id="doc-slug-input"
                type="text"
                className="meta-input meta-input-slug"
                placeholder="arquitectura-limpia-fastapi-react"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(slugify(e.target.value))
                }}
              />
            </div>
          </div>

          <div className="live-canvas-surface">
            <div className="live-canvas-paper">
              {title && <h1 className="canvas-preview-post-title">{title}</h1>}

              {blocks.length === 0 ? (
                <div className="canvas-empty-dropzone">
                  <p className="empty-title">Lienzo en blanco</p>
                  <p className="empty-subtitle">
                    Usa la paleta de la izquierda para agregar bloques de título, párrafos,
                    código o imágenes y verás aquí la vista previa exacta en tiempo real.
                  </p>
                </div>
              ) : (
                blocks.map((block, index) => {
                  const isSelected = block.block_id === selectedBlockId
                  const type = normalizeBlockType(block.block_type)
                  const payload = block.content_payload || {}
                  const isDragging = dragIndex === index
                  const isDragOver = dragOverIndex === index && dragIndex !== index

                  return (
                    <div
                      key={block.block_id}
                      draggable={!isEditingInput}
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDrop={(e) => handleDrop(e, index)}
                      onDragEnd={handleDragEnd}
                      className={`canvas-block-wrapper ${isSelected ? 'is-selected' : ''} ${
                        isDragging ? 'is-dragging' : ''
                      } ${isDragOver ? 'is-drag-over' : ''}`}
                      onClick={() => setSelectedBlockId(block.block_id)}
                    >
                      <div className="canvas-block-controls">
                        <span
                          className="canvas-block-tag"
                          title="Arrastra desde el indicador para reordenar"
                        >
                          <span className="drag-grip" aria-hidden="true">
                            ⋮⋮
                          </span>
                          #{index + 1} · {getBlockLabel(type)}
                        </span>
                        <div className="canvas-block-btns">
                          <button
                            type="button"
                            className="btn-block-ctrl"
                            disabled={index === 0}
                            title="Subir bloque"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMoveBlock(index, -1)
                            }}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="btn-block-ctrl"
                            disabled={index === blocks.length - 1}
                            title="Bajar bloque"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMoveBlock(index, 1)
                            }}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="btn-block-ctrl btn-block-delete"
                            title="Eliminar bloque"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteBlock(block.block_id)
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      <BlockItem block={block} allowCopy={false} />

                      {isSelected && (
                        <div
                          className="canvas-inline-editor"
                          onClick={(e) => e.stopPropagation()}
                          onMouseEnter={() => setIsEditingInput(true)}
                          onMouseLeave={() => setIsEditingInput(false)}
                          onFocus={() => setIsEditingInput(true)}
                          onBlur={() => setIsEditingInput(false)}
                        >
                          {(type === 'h1' || type === 'h2') && (
                            <AutoResizeTextarea
                              rows={type === 'h1' ? 2 : 2}
                              className="inline-textarea inline-heading-textarea"
                              value={payload.text ?? ''}
                              placeholder="Escribe el texto (usa Enter para saltos de línea)..."
                              onChange={(e) =>
                                handleUpdateBlockPayload(block.block_id, 'text', e.target.value)
                              }
                            />
                          )}

                          {type === 'paragraph' && (
                            <AutoResizeTextarea
                              rows={3}
                              className="inline-textarea"
                              value={payload.text ?? ''}
                              placeholder="Escribe el contenido del párrafo..."
                              onChange={(e) =>
                                handleUpdateBlockPayload(block.block_id, 'text', e.target.value)
                              }
                            />
                          )}

                          {type === 'code' && (
                            <div className="inline-code-fields">
                              <div className="inline-field-row">
                                <label>Lenguaje:</label>
                                <select
                                  className="inline-select"
                                  value={payload.language || 'python'}
                                  onChange={(e) =>
                                    handleUpdateBlockPayload(
                                      block.block_id,
                                      'language',
                                      e.target.value,
                                    )
                                  }
                                >
                                  {CODE_LANGUAGES.map((lang) => (
                                    <option key={lang} value={lang}>
                                      {lang}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <textarea
                                rows={5}
                                className="inline-textarea inline-code-textarea"
                                value={payload.code ?? ''}
                                placeholder="Pega o escribe tu código aquí..."
                                onChange={(e) =>
                                  handleUpdateBlockPayload(block.block_id, 'code', e.target.value)
                                }
                              />
                            </div>
                          )}

                          {type === 'image' && (
                            <div className="inline-image-fields">
                              <input
                                type="url"
                                className="inline-input"
                                value={payload.url ?? ''}
                                placeholder="URL de la imagen (https://...)"
                                onChange={(e) =>
                                  handleUpdateBlockPayload(block.block_id, 'url', e.target.value)
                                }
                              />
                              <div className="inline-two-cols">
                                <input
                                  type="text"
                                  className="inline-input"
                                  value={payload.alt ?? ''}
                                  placeholder="Texto alternativo (alt)"
                                  onChange={(e) =>
                                    handleUpdateBlockPayload(block.block_id, 'alt', e.target.value)
                                  }
                                />
                                <input
                                  type="text"
                                  className="inline-input"
                                  value={payload.caption ?? ''}
                                  placeholder="Pie de foto (opcional)"
                                  onChange={(e) =>
                                    handleUpdateBlockPayload(
                                      block.block_id,
                                      'caption',
                                      e.target.value,
                                    )
                                  }
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </section>

        {/* COLUMNA DERECHA: Inspector de Estilos Desplegable */}
        {showInspector && (
          <aside className="admin-panel-col admin-right-col">
            <div className="panel-section-header">
              <h2>Inspector de Estilos</h2>
              {selectedBlock && (
                <span className="inspector-badge">
                  {getBlockLabel(selectedBlock.block_type)}
                </span>
              )}
            </div>

            {!selectedBlock ? (
              <div className="inspector-empty">
                <p>Selecciona un bloque en el lienzo central para personalizar su estilo.</p>
                <span className="panel-hint">
                  Los cambios en tiempo real se reflejarán tanto aquí como en las publicaciones.
                </span>
              </div>
            ) : (
              <div className="inspector-controls">
                <div className="control-group">
                  <label htmlFor="style-font-family">Tipografía</label>
                  <select
                    id="style-font-family"
                    className="inspector-select"
                    value={selectedStyle.fontFamily}
                    onChange={(e) =>
                      handleUpdateBlockStyle(selectedBlock.block_id, 'fontFamily', e.target.value)
                    }
                  >
                    {FONT_OPTIONS.map((font) => (
                      <option key={font.value} value={font.value}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="style-font-size">Tamaño de letra</label>
                    <span className="control-value-pill">
                      {parsePx(selectedStyle.fontSize, 16)}px
                    </span>
                  </div>
                  <input
                    id="style-font-size"
                    type="range"
                    min={14}
                    max={42}
                    step={1}
                    className="inspector-range"
                    value={parsePx(selectedStyle.fontSize, 16)}
                    onChange={(e) =>
                      handleUpdateBlockStyle(
                        selectedBlock.block_id,
                        'fontSize',
                        `${e.target.value}px`,
                      )
                    }
                  />
                  <div className="range-limits">
                    <span>14px</span>
                    <span>42px</span>
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="style-padding-top">Espaciado superior</label>
                    <span className="control-value-pill">
                      {parsePx(selectedStyle.paddingTop, 12)}px
                    </span>
                  </div>
                  <div className="slider-number-row">
                    <input
                      id="style-padding-top"
                      type="range"
                      min={0}
                      max={64}
                      step={2}
                      className="inspector-range"
                      value={parsePx(selectedStyle.paddingTop, 12)}
                      onChange={(e) =>
                        handleUpdateBlockStyle(
                          selectedBlock.block_id,
                          'paddingTop',
                          `${e.target.value}px`,
                        )
                      }
                    />
                    <input
                      type="number"
                      min={0}
                      max={64}
                      className="inspector-number"
                      aria-label="Espaciado superior en píxeles"
                      value={parsePx(selectedStyle.paddingTop, 12)}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(64, Number(e.target.value) || 0))
                        handleUpdateBlockStyle(selectedBlock.block_id, 'paddingTop', `${val}px`)
                      }}
                    />
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <label htmlFor="style-padding-bottom">Espaciado inferior</label>
                    <span className="control-value-pill">
                      {parsePx(selectedStyle.paddingBottom, 12)}px
                    </span>
                  </div>
                  <div className="slider-number-row">
                    <input
                      id="style-padding-bottom"
                      type="range"
                      min={0}
                      max={64}
                      step={2}
                      className="inspector-range"
                      value={parsePx(selectedStyle.paddingBottom, 12)}
                      onChange={(e) =>
                        handleUpdateBlockStyle(
                          selectedBlock.block_id,
                          'paddingBottom',
                          `${e.target.value}px`,
                        )
                      }
                    />
                    <input
                      type="number"
                      min={0}
                      max={64}
                      className="inspector-number"
                      aria-label="Espaciado inferior en píxeles"
                      value={parsePx(selectedStyle.paddingBottom, 12)}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(64, Number(e.target.value) || 0))
                        handleUpdateBlockStyle(
                          selectedBlock.block_id,
                          'paddingBottom',
                          `${val}px`,
                        )
                      }}
                    />
                  </div>
                </div>

                <div className="control-group">
                  <label>Alineación</label>
                  <div className="align-btn-group">
                    {ALIGN_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={`align-btn ${
                          selectedStyle.textAlign === option.value ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          handleUpdateBlockStyle(
                            selectedBlock.block_id,
                            'textAlign',
                            option.value,
                          )
                        }
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group">
                  <label>Color de texto</label>
                  <div className="color-swatches-row">
                    {COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`color-swatch-btn ${
                          selectedStyle.color === opt.value ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          handleUpdateBlockStyle(selectedBlock.block_id, 'color', opt.value)
                        }
                      >
                        <span
                          className="swatch-circle"
                          style={{ backgroundColor: opt.value }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-reset-style"
                  onClick={() => handleResetBlockStyle(selectedBlock.block_id)}
                >
                  Restablecer estilo del bloque
                </button>
              </div>
            )}
          </aside>
        )}
      </div>
    </main>
  )
}
