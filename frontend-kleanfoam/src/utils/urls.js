const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

export const MEDIA_BASE_URL = API_BASE_URL.replace(/\/api\/v\d+$/, '')

export function mediaUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${MEDIA_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

export const getURLs = () => ({
  // Auth, customers, configs & notifications
  login: `${API_BASE_URL}/auth/token/`,
  refreshToken: `${API_BASE_URL}/auth/token/refresh/`,
  register: `${API_BASE_URL}/auth/register/`,
  me: `${API_BASE_URL}/auth/me/`,
  passwordReset: `${API_BASE_URL}/auth/password-reset/`,
  passwordResetConfirm: `${API_BASE_URL}/auth/password-reset/confirm/`,
  changePassword: `${API_BASE_URL}/auth/change-password/`,
  customers: `${API_BASE_URL}/auth/customers/`,
  customerDetail: (id) => `${API_BASE_URL}/auth/customers/${id}/`,
  systemConfigs: `${API_BASE_URL}/auth/configs/`,
  systemConfigDetail: (id) => `${API_BASE_URL}/auth/configs/${id}/`,
  systemConfigDefaults: `${API_BASE_URL}/auth/configs/defaults/`,
  notifications: `${API_BASE_URL}/auth/notifications/`,
  notificationMarkRead: (id) =>
    `${API_BASE_URL}/auth/notifications/${id}/mark_read/`,
  notificationMarkAllRead: `${API_BASE_URL}/auth/notifications/mark_all_read/`,

  // Services & categories
  categories: `${API_BASE_URL}/categories/`,
  categoryDetail: (id) => `${API_BASE_URL}/categories/${id}/`,
  createService: `${API_BASE_URL}/services/`,
  services: `${API_BASE_URL}/services/`,
  serviceDetail: (slug) => `${API_BASE_URL}/services/${slug}/`,

  // Bookings & quotes
  bookings: `${API_BASE_URL}/bookings/`,
  bookingDetail: (id) => `${API_BASE_URL}/bookings/${id}/`,
  bookingLookup: (reference) => `${API_BASE_URL}/bookings/lookup/${reference}/`,
  bookingHistory: (id) => `${API_BASE_URL}/bookings/${id}/history/`,
  bookingUpdateStatus: (id) => `${API_BASE_URL}/bookings/${id}/update_status/`,
  bookingSendInvoice: (id) => `${API_BASE_URL}/bookings/${id}/send_invoice/`,
  bookingPromptPayment: (id) =>
    `${API_BASE_URL}/bookings/${id}/prompt_payment/`,
  quotes: `${API_BASE_URL}/quotes/`,
  quoteDetail: (id) => `${API_BASE_URL}/quotes/${id}/`,
  quoteRespond: (id) => `${API_BASE_URL}/quotes/${id}/respond/`,

  // Payments (M-Pesa #1 + Card Payment)
  mpesaStkPush: `${API_BASE_URL}/payments/mpesa/stk-push/`,
  mpesaStatus: (ref) => `${API_BASE_URL}/payments/mpesa/status/${ref}/`,
  paystackInitialize: `${API_BASE_URL}/payments/paystack/initialize/`,
  paystackVerify: (ref) =>
    `${API_BASE_URL}/payments/paystack/verify/?reference=${encodeURIComponent(ref)}`,
  paymentTransactions: `${API_BASE_URL}/payments/transactions/`,

  // Website, service areas, reviews, messages & blog
  settings: `${API_BASE_URL}/settings/`,
  serviceAreas: `${API_BASE_URL}/service-areas/`,
  serviceAreaDetail: (slug) => `${API_BASE_URL}/service-areas/${slug}/`,
  testimonials: `${API_BASE_URL}/testimonials/`,
  reviews: `${API_BASE_URL}/reviews/`,
  reviewDetail: (id) => `${API_BASE_URL}/reviews/${id}/`,
  reviewToggleVisibility: (id) =>
    `${API_BASE_URL}/reviews/${id}/toggle_visibility/`,
  contact: `${API_BASE_URL}/contact/`,
  contactMessages: `${API_BASE_URL}/contact-messages/`,
  contactMessageDetail: (id) => `${API_BASE_URL}/contact-messages/${id}/`,
  contactMessageReply: (id) =>
    `${API_BASE_URL}/contact-messages/${id}/reply/`,
  blogCategories: `${API_BASE_URL}/blog/categories/`,
  blogCategoryDetail: (slug) => `${API_BASE_URL}/blog/categories/${slug}/`,
  blogPosts: `${API_BASE_URL}/blog/posts/`,
  blogPostDetail: (slug) => `${API_BASE_URL}/blog/posts/${slug}/`,
})

export const URLS = getURLs()

export default getURLs
