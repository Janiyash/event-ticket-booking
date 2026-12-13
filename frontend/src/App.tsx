import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { AuthProvider, useAuth } from './context/auth'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Account from './pages/Account'
import NotFound from './pages/NotFound'
import { Legal } from './pages/Legal'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
import { AuthLayout } from './pages/Auth'
import { AdminEvents, EventFormPage } from './pages/Admin'
import { Bookings, Confirmation } from './pages/Bookings'
const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000 } } })
function Private() {
  const { user } = useAuth(),
    l = useLocation()
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: l.pathname + l.search }} />
}
function AdminOnly() {
  const { user } = useAuth()
  return user?.role === 'ADMIN' ? <Outlet /> : <Navigate to={user ? '/' : '/login'} replace />
}
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="login" element={<AuthLayout />} />
                <Route path="register" element={<AuthLayout />} />
                <Route element={<Private />}>
                  <Route path="events" element={<Events />} />
                  <Route path="events/:id/:slug?" element={<EventDetail />} />
                  <Route path="account" element={<Account />} />
                  <Route path="bookings" element={<Bookings />} />
                  <Route path="bookings/:id/confirmed" element={<Confirmation />} />
                </Route>
                <Route element={<AdminOnly />}>
                  <Route path="admin" element={<AdminEvents />} />
                  <Route path="admin/events/new" element={<EventFormPage />} />
                  <Route path="admin/events/:id/edit" element={<EventFormPage />} />
                </Route>
                <Route path="privacy" element={<Legal kind="privacy" />} />
                <Route path="terms" element={<Legal kind="terms" />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>
  )
}
