import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Brand from './Brand.jsx'
import Icon from './Icon.jsx'
import { useAuth, firstName } from '../lib/auth.jsx'

const nav = [
  { to: '/app', label: 'Home', icon: 'home', end: true },
  { to: '/app/jobs', label: 'Jobs for you', icon: 'search' },
  { to: '/app/documents', label: 'My documents', icon: 'file' },
  { to: '/app/tracker', label: 'Tracker', icon: 'table' },
  { to: '/app/progress', label: 'Progress', icon: 'chart' },
  { to: '/app/settings', label: 'Personalize', icon: 'palette' },
  { to: '/app/extension', label: 'Browser extension', icon: 'external' },
]

export default function AppLayout() {
  const { user, signOut, demo } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Brand to="/app" />
        </div>
        <nav className="side-nav" onClick={() => setOpen(false)}>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="side-link">
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{firstName(user).slice(0, 1).toUpperCase()}</div>
          <div className="sidebar-user-text">
            <strong>{user?.user_metadata?.full_name || firstName(user)}</strong>
            <span>{user?.email}</span>
          </div>
          <button className="icon-btn" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setOpen(!open)} aria-label="Menu">
            <Icon name="menu" />
          </button>
          <span className="mobile-only"><Brand to="/app" /></span>
          {demo && <span className="pill pill-warn">Demo mode · data stays in this browser</span>}
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </div>
  )
}
