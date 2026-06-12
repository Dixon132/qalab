import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'

export default function MainLayout() {
  const navigate = useNavigate()
  const { logout } = useAuth()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">QA-LAB CDPLP</div>
        <nav className="sidebar-nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/historial"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Historial
          </NavLink>
          <NavLink
            to="/ux-testing"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            UX Testing
          </NavLink>
        </nav>
        <button
          onClick={handleLogout}
          style={{
            margin: '16px', padding: '8px 12px', fontSize: 12,
            background: 'none', border: '1px solid #374151', color: '#9CA3AF',
            cursor: 'pointer', width: 'calc(100% - 32px)',
          }}
        >
          Cerrar sesión
        </button>
      </aside>
      <div className="main-wrapper">
        <header className="topbar">
          <span className="topbar-title">QA-LAB — Laboratorio de Calidad CDPLP</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
