import { API_BASE_URL, URLS } from './urls'

const ACCESS_KEY = 'kf_access'
const REFRESH_KEY = 'kf_refresh'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY)
}

export function setTokens(access, refresh) {
  if (access) localStorage.setItem(ACCESS_KEY, access)
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

function resolveUrl(endpointOrPath) {
  if (
    endpointOrPath.startsWith('http://') ||
    endpointOrPath.startsWith('https://')
  ) {
    return endpointOrPath
  }
  const normalized = endpointOrPath.startsWith('/')
    ? endpointOrPath
    : `/${endpointOrPath}`
  return `${API_BASE_URL}${normalized}`
}

function extractErrorMessage(data) {
  if (!data || typeof data !== 'object') {
    return 'Something went wrong. Please try again.'
  }
  if (typeof data.detail === 'string' && data.detail) {
    return data.detail
  }
  const messages = Object.entries(data).flatMap(([field, value]) => {
    const items = Array.isArray(value) ? value : [value]
    return items.map((item) =>
      field === 'non_field_errors' ? String(item) : `${field}: ${item}`
    )
  })
  return messages.join(' ') || 'Something went wrong. Please try again.'
}

export async function apiRequest(endpointOrPath, options = {}) {
  const targetUrl = resolveUrl(endpointOrPath)
  const isFormData = options.body instanceof FormData

  const send = (token) =>
    fetch(targetUrl, {
      ...options,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })

  let token = getAccessToken()
  let response = await send(token)

  if (
    response.status === 401 &&
    localStorage.getItem(REFRESH_KEY) &&
    !targetUrl.includes('/auth/token')
  ) {
    const refreshed = await fetch(URLS.refreshToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: localStorage.getItem(REFRESH_KEY) }),
    }).catch(() => null)

    if (refreshed?.ok) {
      const tokens = await refreshed.json()
      token = tokens.access
      setTokens(token, tokens.refresh)
      response = await send(token)
    } else {
      clearTokens()
    }
  }

  const data =
    response.status === 204 ? null : await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(extractErrorMessage(data))
  }

  return data
}

export function formatKES(amount) {
  if (amount === null || amount === undefined || amount === '') return ''
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function buildWhatsAppUrl(whatsappNumber, message = '') {
  if (!whatsappNumber) return ''
  let digits = String(whatsappNumber).replace(/\D/g, '')
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `254${digits.slice(1)}`
  }
  if (!digits) return ''
  if (message) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
  }
  return `https://wa.me/${digits}`
}
