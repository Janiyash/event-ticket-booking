import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Ticket } from 'lucide-react'
import { useAuth } from '../context/auth'
const nl = ({ isActive }: { isActive: boolean }) =>
  `px-2 py-2 text-sm sm:px-3 sm:text-base rounded-[var(--radius-ctl)] font-semibold ${isActive ? 'text-cobalt' : 'text-ink hover:text-cobalt'}`
export function Layout() {
  const { user, logout } = useAuth(),
    loc = useLocation(),
    // /login and /register share one page key, so the sliding auth stage is not remounted
    pageKey = /^\/(login|register)\/?$/.test(loc.pathname) ? 'auth' : loc.pathname
  return (
    <div className="min-h-dvh flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-paper/80 backdrop-blur-md sticky top-0 z-40">
        <nav aria-label="Main" className="mx-auto max-w-6xl px-3 sm:px-4 h-16 flex items-center gap-0.5 sm:gap-2">
          <Link to="/" className="flex items-center gap-2 mr-auto display text-2xl sm:text-3xl">
            <Ticket aria-hidden className="text-cobalt" />
            <span className={user ? 'hidden min-[480px]:inline' : ''}>Stubhouse</span>
          </Link>
          <NavLink to="/events" className={nl}>
            Events
          </NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={nl}>
              Admin
            </NavLink>
          )}
          {user && (
            <NavLink to="/bookings" className={nl}>
              My bookings
            </NavLink>
          )}
          {user ? (
            <button className="btn btn-ghost px-3 text-sm sm:px-4 sm:text-base" onClick={logout}>
              Log out
            </button>
          ) : (
            <>
              <NavLink to="/login" className={nl}>
                Log in
              </NavLink>
              <Link to="/register" className="btn btn-primary px-3 text-sm sm:px-4 sm:text-base">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </header>
      <main id="main" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={pageKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <footer className="border-t border-line mt-24">
        <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 sm:grid-cols-[1fr_auto_auto] text-sm text-ink-2">
          <div>
            <span className="display text-3xl text-ink">Stubhouse</span>
            <p className="mt-2 max-w-[36ch]">
              Find an event, pick your tickets, and cancel any time before it starts.
            </p>
          </div>
          <nav aria-label="Explore" className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Explore</span>
            <Link className="hover:text-cobalt" to="/events">
              All events
            </Link>
            <Link className="hover:text-cobalt" to="/events?category=Music">
              Music
            </Link>
            <Link className="hover:text-cobalt" to="/events?category=Sport">
              Sport
            </Link>
          </nav>
          <nav aria-label="Account" className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Account</span>
            {user ? (
              <>
                <Link className="hover:text-cobalt" to="/bookings">
                  My bookings
                </Link>
                {user.role === 'ADMIN' && (
                  <Link className="hover:text-cobalt" to="/admin">
                    Admin
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link className="hover:text-cobalt" to="/login">
                  Log in
                </Link>
                <Link className="hover:text-cobalt" to="/register">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </footer>
    </div>
  )
}
