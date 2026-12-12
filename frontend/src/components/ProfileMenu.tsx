import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LogOut, Settings, Ticket } from 'lucide-react'
import { useAuth } from '../context/auth'
import { Avatar } from './Avatar'

const item = 'flex items-center gap-2 w-full px-4 py-2 text-left font-semibold hover:bg-paper'

/** Avatar button with a small dropdown: who is signed in, settings and log out. */
export function ProfileMenu() {
  const { user, logout } = useAuth(),
    loc = useLocation(),
    // tied to the current address, so any navigation closes the menu
    [openAt, setOpenAt] = useState<string | null>(null),
    open = openAt === loc.key,
    root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node))
        setOpenAt(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', close)
    }
  }, [open])

  if (!user) return null
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        className="rounded-full cursor-pointer"
        onClick={() => setOpenAt(open ? null : loc.key)}
      >
        <Avatar name={user.name} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-xl border border-line bg-surface py-2 shadow-lg">
          <div className="border-b border-line px-4 pb-3 mb-2">
            <p className="font-semibold truncate">{user.name}</p>
            <p className="text-sm text-ink-2 truncate">{user.email}</p>
          </div>
          <Link to="/account" className={item}>
            <Settings aria-hidden size={16} /> Account settings
          </Link>
          <Link to="/bookings" className={item}>
            <Ticket aria-hidden size={16} /> Your tickets
          </Link>
          <button type="button" className={`${item} text-brick cursor-pointer`} onClick={logout}>
            <LogOut aria-hidden size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  )
}
