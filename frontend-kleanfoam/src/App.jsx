import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'

import './App.css'
import { AdminMessages } from './components/admin/AdminMessages'
import { AdminReviews } from './components/admin/AdminReviews'
import { AdminServiceAreas } from './components/admin/AdminServiceAreas'
import { AdminSettings } from './components/admin/AdminSettings'
import { CustomerList } from './components/auth/customers/customerList'
import { Login } from './components/auth/login'
import { PasswordReset } from './components/auth/passwordReset'
import { Signup } from './components/auth/signup'
import { AdminBlogs, BlogDetail, BlogList } from './components/blog'
import { CustomerDashboard } from './components/booking'
import { BookingForm } from './components/booking/bookingform'
import { AdminBookings } from './components/booking/bookingLists'
import { PayBookingPage } from './components/booking/PayBookingPage'
import { Footer } from './components/common/footer'
import { Header } from './components/common/header'
import { RequireAdmin, RequireAuth } from './components/common/RouteGuards'
import { ServiceDetail, Services } from './components/services'
import { ServicesList } from './components/services/servicesList'
import { Home, NotFound, ServiceAreas } from './components/website'
import { About } from './components/website/about'
import { ContactUs } from './components/website/contactUs'
import { ReviewPage } from './components/website/ReviewPage'
import { AppProvider } from './context/AppContext'
import { useApp } from './context/useApp'

function AppLayout() {
  const { pathname } = useLocation()
  const { notice, error, clearAlerts, whatsapp } = useApp()
  const isAdminRoute = pathname.startsWith('/admin')

  useEffect(() => {
    window.scrollTo(0, 0)
    clearAlerts()
  }, [pathname, clearAlerts])

  return (
    <>
      {!isAdminRoute && <Header />}

      {(notice || error) && (
        <div
          className={error ? 'alert error' : 'alert'}
          role={error ? 'alert' : 'status'}
        >
          <span>{notice || error}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={clearAlerts}
          >
            ×
          </button>
        </div>
      )}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:slug" element={<ServiceDetail />} />
        <Route path="/book" element={<BookingForm />} />
        <Route path="/request-quote" element={<BookingForm quote />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/service-areas" element={<ServiceAreas />} />
        <Route path="/blog" element={<BlogList />} />
        <Route path="/blog/:slug" element={<BlogDetail />} />
        <Route path="/pay/:reference" element={<PayBookingPage />} />
        <Route path="/review" element={<ReviewPage />} />

        <Route path="/account/login" element={<Login />} />
        <Route path="/account/register" element={<Signup />} />
        <Route path="/account/forgot-password" element={<PasswordReset />} />
        <Route path="/account/reset-password" element={<PasswordReset />} />
        <Route
          path="/account/dashboard"
          element={
            <RequireAuth>
              <CustomerDashboard />
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <Navigate to="/admin/bookings" replace />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <RequireAdmin>
              <AdminBookings />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/customers"
          element={
            <RequireAdmin>
              <CustomerList />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/services"
          element={
            <RequireAdmin>
              <ServicesList />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/blogs"
          element={
            <RequireAdmin>
              <AdminBlogs />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/reviews"
          element={
            <RequireAdmin>
              <AdminReviews />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/service-areas"
          element={
            <RequireAdmin>
              <AdminServiceAreas />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/messages"
          element={
            <RequireAdmin>
              <AdminMessages />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <RequireAdmin>
              <AdminSettings />
            </RequireAdmin>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>

      {!isAdminRoute && <Footer />}

      {!isAdminRoute && whatsapp && (
        <a
          className="whatsapp-float"
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat with Kleanfoam on WhatsApp"
        >
          ✆
        </a>
      )}
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppLayout />
      </AppProvider>
    </BrowserRouter>
  )
}

export default App
