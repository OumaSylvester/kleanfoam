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
  descriptor:
    'Laundry · Residential & Office Cleaning · Car Wash & Detailing',
  tagline: 'A Higher Standard of Care',
}

export function AppProvider({ children }) {
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [posts, setPosts] = useState([])
  const [blogCategories, setBlogCategories] = useState([])
  const [areas, setAreas] = useState([])
  const [reviews, setReviews] = useState([])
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

  const refreshBlog = useCallback(async () => {
    const [postRes, catRes] = await Promise.allSettled([
      apiRequest(`${URLS.blogPosts}?page_size=100`),
      apiRequest(`${URLS.blogCategories}?page_size=100`),
    ])
    if (postRes.status === 'fulfilled') {
      setPosts(postRes.value.results || postRes.value)
    }
    if (catRes.status === 'fulfilled') {
      setBlogCategories(catRes.value.results || catRes.value)
    }
  }, [])

  const refreshReviews = useCallback(async () => {
    try {
      const data = await apiRequest(`${URLS.reviews}?page_size=100`)
      setReviews(data.results || data)
    } catch {
      // Public reviews failure should not block page load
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
    let active = true
    Promise.allSettled([
      apiRequest(`${URLS.services}?page_size=100`),
      apiRequest(`${URLS.categories}?page_size=100`),
      apiRequest(`${URLS.blogPosts}?page_size=100`),
      apiRequest(`${URLS.blogCategories}?page_size=100`),
      apiRequest(`${URLS.reviews}?page_size=100`),
      apiRequest(URLS.settings),
      apiRequest(URLS.serviceAreas),
    ]).then(([svcRes, catRes, postRes, bCatRes, revRes, setRes, areaRes]) => {
      if (!active) return
      if (svcRes.status === 'fulfilled') setServices(svcRes.value.results || svcRes.value)
      if (catRes.status === 'fulfilled') setCategories(catRes.value.results || catRes.value)
      if (postRes.status === 'fulfilled') setPosts(postRes.value.results || postRes.value)
      if (bCatRes.status === 'fulfilled') setBlogCategories(bCatRes.value.results || bCatRes.value)
      if (revRes.status === 'fulfilled') setReviews(revRes.value.results || revRes.value)
      if (setRes.status === 'fulfilled') setSettings(setRes.value)
      if (areaRes.status === 'fulfilled') setAreas(areaRes.value.results || areaRes.value)
    })

    if (getAccessToken()) {
      apiRequest(URLS.me)
        .then((me) => {
          if (active) setUser(me)
        })
        .catch(() => {
          clearTokens()
          if (active) setUser(null)
        })
        .finally(() => {
          if (active) setAuthReady(true)
        })
    }

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(
    async ({ email, password }) => {
      const tokens = await apiRequest(URLS.login, {
        method: 'POST',
        body: JSON.stringify({ username: email, password }),
      })
      setTokens(tokens.access, tokens.refresh)
      const me = tokens.user || (await apiRequest(URLS.me))
      setUser(me)
      setAuthReady(true)
      await Promise.all([refreshCatalog(), refreshBlog(), refreshReviews()])
      return me
    },
    [refreshBlog, refreshCatalog, refreshReviews]
  )

  const register = useCallback(
    async ({ full_name, email, phone, address, password }) => {
      await apiRequest(URLS.register, {
        method: 'POST',
        body: JSON.stringify({
          full_name,
          email,
          username: email,
          phone,
          address: address || '',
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
    refreshBlog()
    refreshReviews()
  }, [refreshBlog, refreshCatalog, refreshReviews])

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
      blogCategories,
      areas,
      reviews,
      user,
      authReady,
      whatsapp,
      notice,
      error,
      flash,
      clearAlerts,
      refreshCatalog,
      refreshBlog,
      refreshReviews,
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
      blogCategories,
      areas,
      reviews,
      user,
      authReady,
      whatsapp,
      notice,
      error,
      flash,
      clearAlerts,
      refreshCatalog,
      refreshBlog,
      refreshReviews,
      refreshUser,
      login,
      register,
      logout,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
