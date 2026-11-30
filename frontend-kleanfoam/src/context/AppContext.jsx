import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  apiRequest,
  buildWhatsAppUrl,
  clearTokens,
  getAccessToken,
  setTokens,
} from '../utils/api'
import { URLS } from '../utils/urls'
import { AppContext } from './useApp'

const DEFAULT_SETTINGS = {
  company_name: 'Kleanfoam Group',
  descriptor: 'Cleaning · Laundry · Auto Care',
}

export function AppProvider({ children }) {
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [posts, setPosts] = useState([])
  const [areas, setAreas] = useState([])
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(() => !getAccessToken())
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const flash = useCallback((message, isError = false) => {
    setNotice(isError ? '' : message)
    setError(isError ? message : '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const clearAlerts = useCallback(() => {
    setNotice('')
    setError('')
  }, [])

  const refreshCatalog = useCallback(async () => {
    const [svcRes, catRes] = await Promise.allSettled([
      apiRequest(`${URLS.services}?page_size=100`),
      apiRequest(`${URLS.categories}?page_size=100`),
    ])
    if (svcRes.status === 'fulfilled') {
      setServices(svcRes.value.results || svcRes.value)
    }
    if (catRes.status === 'fulfilled') {
      setCategories(catRes.value.results || catRes.value)
    }
  }, [])

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null)
      setAuthReady(true)
      return null
    }
    try {
      const me = await apiRequest(URLS.me)
      setUser(me)
      return me
    } catch {
      clearTokens()
      setUser(null)
      return null
    } finally {
      setAuthReady(true)
    }
  }, [])

  useEffect(() => {
    refreshCatalog()
    apiRequest(URLS.settings).then(setSettings).catch(() => {})
    apiRequest(URLS.blogPosts)
      .then((data) => setPosts(data.results || data))
      .catch(() => {})
    apiRequest(URLS.serviceAreas)
      .then((data) => setAreas(data.results || data))
      .catch(() => {})
    if (getAccessToken()) {
      refreshUser()
    }
  }, [refreshCatalog, refreshUser])

  const login = useCallback(
    async ({ email, password }) => {
      const tokens = await apiRequest(URLS.login, {
        method: 'POST',
        body: JSON.stringify({ username: email, password }),
      })
      setTokens(tokens.access, tokens.refresh)
      const me = tokens.user || (await apiRequest(URLS.me))
      setUser(me)
      await refreshCatalog()
      return me
    },
    [refreshCatalog]
  )

  const register = useCallback(
    async ({ full_name, email, phone, password }) => {
      await apiRequest(URLS.register, {
        method: 'POST',
        body: JSON.stringify({
          full_name,
          email,
          username: email,
          phone,
          password,
        }),
      })
      return login({ email, password })
    },
    [login]
  )

  const logout = useCallback(() => {
    clearTokens()
    setUser(null)
    refreshCatalog()
  }, [refreshCatalog])

  const whatsapp = useMemo(
    () => buildWhatsAppUrl(settings.whatsapp_number),
    [settings.whatsapp_number]
  )

  const groupedServices = useMemo(
    () =>
      categories
        .filter((category) => category.is_active !== false)
        .map((category) => ({
          ...category,
          items: services.filter(
            (service) =>
              service.category === category.id && service.is_active !== false
          ),
        })),
    [categories, services]
  )

  const value = useMemo(
    () => ({
      services,
      categories,
      groupedServices,
      settings,
      posts,
      areas,
      user,
      authReady,
      whatsapp,
      notice,
      error,
      flash,
      clearAlerts,
      refreshCatalog,
      refreshUser,
      setUser,
      login,
      register,
      logout,
    }),
    [
      services,
      categories,
      groupedServices,
      settings,
      posts,
      areas,
      user,
      authReady,
      whatsapp,
      notice,
      error,
      flash,
      clearAlerts,
      refreshCatalog,
      refreshUser,
      login,
      register,
      logout,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
