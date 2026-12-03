const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const ADMIN_TOKEN = 'Bearer token_admin_123'

export const DEFAULT_STYLE_CONFIG = {
  fontFamily: 'Inter, sans-serif',
  fontSize: '16px',
  paddingTop: '12px',
  paddingBottom: '12px',
  textAlign: 'left',
  color: '#e6f1ff',
}

function buildHeaders(includeAuth = false, hasBody = false) {
  const headers = {}
  if (hasBody) {
    headers['Content-Type'] = 'application/json'
  }
  if (includeAuth) {
    headers['Authorization'] = ADMIN_TOKEN
  }
  return headers
}

async function parseResponse(response) {
  if (response.status === 204) {
    return null
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    const detail =
      data && typeof data === 'object'
        ? data.detail
          ? typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail)
          : data.message || JSON.stringify(data)
        : text || `HTTP ${response.status}`
    throw new Error(`Error ${response.status}: ${detail}`)
  }

  return data
}

export function getDocumentId(doc) {
  if (!doc || typeof doc !== 'object') return null
  return doc.id ?? doc._id ?? doc.document_id ?? null
}

function normalizeDocument(doc) {
  if (!doc || typeof doc !== 'object') return doc
  return {
    ...doc,
    id: getDocumentId(doc),
    canvas_blocks: Array.isArray(doc.canvas_blocks)
      ? [...doc.canvas_blocks].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
      : [],
  }
}

export async function getDocuments(status = null) {
  const url = new URL(`${API_BASE_URL}/api/v1/documents`)
  if (status) {
    url.searchParams.set('status', status)
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: buildHeaders(false, false),
  })
  const data = await parseResponse(response)
  const list = Array.isArray(data) ? data : data?.documents || data?.items || []
  return list.map(normalizeDocument)
}

export async function createDocument(payload) {
  const response = await fetch(`${API_BASE_URL}/api/v1/documents`, {
    method: 'POST',
    headers: buildHeaders(true, true),
    body: JSON.stringify(payload),
  })
  const data = await parseResponse(response)
  return normalizeDocument(data)
}

export async function updateDocument(documentId, payload) {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/documents/${encodeURIComponent(documentId)}`,
    {
      method: 'PUT',
      headers: buildHeaders(true, true),
      body: JSON.stringify(payload),
    },
  )
  const data = await parseResponse(response)
  return normalizeDocument(data)
}

export async function deleteDocument(documentId) {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/documents/${encodeURIComponent(documentId)}`,
    {
      method: 'DELETE',
      headers: buildHeaders(true, false),
    },
  )
  return parseResponse(response)
}

export async function getSsgStatus() {
  const response = await fetch(`${API_BASE_URL}/api/v1/ssg/status`, {
    method: 'GET',
    headers: buildHeaders(false, false),
  })
  return parseResponse(response)
}

export async function triggerSsgBuild(motivo = 'Disparo manual desde Consola') {
  const url = new URL(`${API_BASE_URL}/api/v1/ssg/build`)
  if (motivo) {
    url.searchParams.set('motivo', motivo)
  }

  const response = await fetch(url.toString(), {
    method: 'POST',
    headers: buildHeaders(true, false),
  })
  return parseResponse(response)
}
