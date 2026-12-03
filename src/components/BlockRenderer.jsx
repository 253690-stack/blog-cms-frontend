import { useState } from 'react'
import { DEFAULT_STYLE_CONFIG } from '../services/api.js'

function normalizeBlockType(rawType) {
  const type = (rawType || 'paragraph').toLowerCase()
  if (type === 'h1' || type === 'heading' || type === 'titulo') return 'h1'
  if (type === 'h2' || type === 'subheading' || type === 'subtitulo') return 'h2'
  if (type === 'code' || type === 'codigo') return 'code'
  if (type === 'image' || type === 'imagen' || type === 'img') return 'image'
  return 'paragraph'
}

export function BlockItem({ block, allowCopy = true }) {
  const [copied, setCopied] = useState(false)
  const [failedUrl, setFailedUrl] = useState(null)

  const blockType = normalizeBlockType(block?.block_type)
  const payload = block?.content_payload || {}
  const styleCfg = {
    ...DEFAULT_STYLE_CONFIG,
    ...(block?.style_config || {}),
  }

  const wrapperStyle = {
    paddingTop: styleCfg.paddingTop || '12px',
    paddingBottom: styleCfg.paddingBottom || '12px',
    textAlign: styleCfg.textAlign || 'left',
  }

  const textStyle = {
    fontFamily: styleCfg.fontFamily || 'Inter, sans-serif',
    fontSize: styleCfg.fontSize || '16px',
    color: styleCfg.color || '#e6f1ff',
    textAlign: styleCfg.textAlign || 'left',
    whiteSpace: 'pre-wrap',
  }

  if (blockType === 'h1') {
    const content = payload.text ?? payload.content ?? payload.title ?? 'Título Principal'
    return (
      <div className="rendered-block" style={wrapperStyle}>
        <h1 className="rendered-h1" style={textStyle}>
          {content}
        </h1>
      </div>
    )
  }

  if (blockType === 'h2') {
    const content = payload.text ?? payload.content ?? payload.title ?? 'Subtítulo de sección'
    return (
      <div className="rendered-block" style={wrapperStyle}>
        <h2 className="rendered-h2" style={textStyle}>
          {content}
        </h2>
      </div>
    )
  }

  if (blockType === 'code') {
    const codeText = payload.code ?? payload.text ?? ''
    const language = payload.language || 'code'

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(codeText)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      } catch {
        setCopied(false)
      }
    }

    return (
      <div className="rendered-block" style={wrapperStyle}>
        <div className="rendered-code-card">
          <div className="rendered-code-header">
            <div className="code-dots" aria-hidden="true">
              <span className="dot dot-red" />
              <span className="dot dot-yellow" />
              <span className="dot dot-green" />
            </div>
            <span className="code-lang-badge">{language}</span>
            {allowCopy && (
              <button
                type="button"
                className="code-copy-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  handleCopy()
                }}
              >
                {copied ? 'Copiado ✓' : 'Copiar'}
              </button>
            )}
          </div>
          <pre
            className="rendered-code-pre"
            style={{
              fontFamily: styleCfg.fontFamily || 'Fira Code, monospace',
              fontSize: styleCfg.fontSize || '14px',
              color: styleCfg.color || '#e6f1ff',
              textAlign: styleCfg.textAlign || 'left',
            }}
          >
            <code>{codeText}</code>
          </pre>
        </div>
      </div>
    )
  }

  if (blockType === 'image') {
    const imageUrl = payload.url ?? payload.src ?? ''
    const altText = payload.alt ?? 'Imagen del artículo'
    const caption = payload.caption ?? ''
    const imgError = Boolean(imageUrl) && failedUrl === imageUrl

    const alignClass =
      styleCfg.textAlign === 'center'
        ? 'align-center'
        : styleCfg.textAlign === 'right'
          ? 'align-right'
          : 'align-left'

    return (
      <div className="rendered-block" style={wrapperStyle}>
        <figure className={`rendered-figure ${alignClass}`}>
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={altText}
              className="rendered-image"
              onError={() => setFailedUrl(imageUrl)}
            />
          ) : (
            <div className="rendered-image-placeholder">
              <span>🖼️</span>
              <p>
                {imageUrl
                  ? 'No se pudo cargar la imagen desde la URL proporcionada.'
                  : 'Agrega una URL de imagen válida para visualizarla aquí.'}
              </p>
            </div>
          )}
          {caption && (
            <figcaption
              className="rendered-figcaption"
              style={{
                fontFamily: styleCfg.fontFamily || 'Inter, sans-serif',
                fontSize: styleCfg.fontSize || '14px',
                color: styleCfg.color || '#8892b0',
                textAlign: styleCfg.textAlign || 'left',
              }}
            >
              {caption}
            </figcaption>
          )}
        </figure>
      </div>
    )
  }

  const paragraphText = payload.text ?? payload.content ?? ''
  return (
    <div className="rendered-block" style={wrapperStyle}>
      <p className="rendered-paragraph" style={textStyle}>
        {paragraphText}
      </p>
    </div>
  )
}

export default function BlockRenderer({ blocks = [], allowCopy = true }) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return (
      <div className="blocks-empty-state">
        Este artículo aún no contiene bloques de contenido.
      </div>
    )
  }

  const orderedBlocks = [...blocks].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0),
  )

  return (
    <div className="block-renderer-list">
      {orderedBlocks.map((block, index) => (
        <BlockItem
          key={block.block_id || `block-${index}`}
          block={block}
          allowCopy={allowCopy}
        />
      ))}
    </div>
  )
}
