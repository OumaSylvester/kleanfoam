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

const DEFAULT_CONFIGS = {
  paybill: '247247',
  acc: '312536',
  whatsapp_number: '+254739870214',
  tel_number: '0739870214',
  google_review_link: 'https://www.google.com/search?q=Kleanfoam+Group+reviews',
}

export function AppProvider({ children }) {
  const [services, setServices] = useState([])
  const [categories, setCategories] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [defaults, setDefaults] = useState(DEFAULT_CONFIGS)
  const [posts, setPosts] = useState([])
  const [blogCategories, setBlogCategories] = useState([])
  const [areas, setAreas] = useState([])
  const [reviews, setReviews] = useState([])
  const [notifications, setNotifications] = useState([])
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
      // Ignore public fetch errors on initial load
    }
  }, [])

  const refreshAreas = useCallback(async () => {
    try {
      const data = await apiRequest(`${URLS.serviceAreas}?page_size=100`)
      setAreas(data.results || data)
    } catch {
      // Ignore public fetch errors
    }
  }, [])

  const refreshDefaults = useCallback(async () => {
    try {
      const data = await apiRequest(URLS.systemConfigDefaults)
      setDefaults((prev) => ({ ...prev, ...data }))
    } catch {
      // Retain safe fallback defaults
    }
  }, [])

  const refreshNotifications = useCallback(async () => {
    if (!getAccessToken()) {
      setNotifications([])
      return
    }
    try {
      const data = await apiRequest(`${URLS.notifications}?page_size=50`)
      setNotifications(data.results || data)
    } catch {
      // Ignore when unauthenticated
    }
  }, [])

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null)
      setNotifications([])
      setAuthReady(true)
      return null
    }
    try {
      const me = await apiRequest(URLS.me)
      setUser(me)
      await refreshNotifications()
      return me
    } catch {
      clearTokens()
      setUser(null)
      setNotifications([])
      return null
    } finally {
      setAuthReady(true)
    }
  }, [refreshNotifications])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      apiRequest(`${URLS.services}?page_size=100`),
      apiRequest(`${URLS.categories}?page_size=100`),
      apiRequest(`${URLS.blogPosts}?page_size=100`),
      apiRequest(`${URLS.blogCategories}?page_size=100`),
      apiRequest(`${URLS.reviews}?page_size=100`),
      apiRequest(URLS.settings),
      apiRequest(`${URLS.serviceAreas}?page_size=100`),
      apiRequest(URLS.systemConfigDefaults),
    ]).then(
      ([
        svcRes,
        catRes,
        postRes,
        bCatRes,
        revRes,
        setRes,
        areaRes,
        defRes,
      ]) => {
        if (!active) return
        if (svcRes.status === 'fulfilled')
          setServices(svcRes.value.results || svcRes.value)
        if (catRes.status === 'fulfilled')
          setCategories(catRes.value.results || catRes.value)
        if (postRes.status === 'fulfilled')
          setPosts(postRes.value.results || postRes.value)
        if (bCatRes.status === 'fulfilled')
          setBlogCategories(bCatRes.value.results || bCatRes.value)
        if (revRes.status === 'fulfilled')
          setReviews(revRes.value.results || revRes.value)
        if (setRes.status === 'fulfilled') setSettings(setRes.value)
        if (areaRes.status === 'fulfilled')
          setAreas(areaRes.value.results || areaRes.value)
        if (defRes.status === 'fulfilled')
          setDefaults((prev) => ({ ...prev, ...defRes.value }))
      }
    )

    if (getAccessToken()) {
      Promise.allSettled([
        apiRequest(URLS.me),
        apiRequest(`${URLS.notifications}?page_size=50`),
      ])
        .then(([meRes, notifRes]) => {
          if (!active) return
          if (meRes.status === 'fulfilled') {
            setUser(meRes.value)
          } else {
            clearTokens()
            setUser(null)
          }
          if (notifRes.status === 'fulfilled') {
            setNotifications(notifRes.value.results || notifRes.value)
          }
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
      await Promise.all([
        refreshCatalog(),
        refreshBlog(),
        refreshReviews(),
        refreshAreas(),
        refreshNotifications(),
      ])
      return me
    },
    [
      refreshAreas,
      refreshBlog,
      refreshCatalog,
      refreshNotifications,
      refreshReviews,
    ]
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
    setNotifications([])
    refreshCatalog()
    refreshBlog()
    refreshReviews()
    refreshAreas()
  }, [refreshAreas, refreshBlog, refreshCatalog, refreshReviews])

  const whatsappNumber =
    defaults.whatsapp_number || settings.whatsapp_number || '+254739870214'
  const telNumber = defaults.tel_number || settings.phone || '0739870214'

  const whatsapp = useMemo(
    () =>
      buildWhatsAppUrl(
        whatsappNumber,
        'Hello Kleanfoam Group, I would like to inquire about your services.'
      ),
    [whatsappNumber]
  )

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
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
      defaults,
      whatsappNumber,
      telNumber,
      posts,
      blogCategories,
      areas,
      reviews,
      notifications,
      unreadCount,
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
      refreshAreas,
      refreshDefaults,
      refreshNotifications,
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
      defaults,
      whatsappNumber,
      telNumber,
      posts,
      blogCategories,
      areas,
      reviews,
      notifications,
      unreadCount,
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
      refreshAreas,
      refreshDefaults,
      refreshNotifications,
      refreshUser,
      login,
      register,
      logout,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
