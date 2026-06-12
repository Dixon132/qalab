import { useEffect, useState, createContext, useContext } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import DashboardPage from './pages/DashboardPage'
import HistorialPage from './pages/HistorialPage'
import UxTestingPage from './pages/UxTestingPage'
import ErrorRolPage from './pages/ErrorRolPage'
import LoginPage from './pages/LoginPage'

// ── Auth context — reactive token state ──────────────────────────────────────
interface AuthCtx {
  isLoggedIn: boolean
  login: (token: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthCtx>({
  isLoggedIn: false,
  login: () => {},
  logout: () => {},
})

export function useAuth() { return useContext(AuthContext) }

// ── JWT decode ───────────────────────────────────────────────────────────────
interface JwtRol {
  rol: string
  fecha_inicio: string | null | undefined
  fecha_fin: string | null | undefined
  activo: boolean
}

interface JwtPayload {
  userId: number
  rol: JwtRol
}

function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = atob(padded)
    return JSON.parse(json) as JwtPayload
  } catch {
    return null
  }
}

function RolValidator() {
  const navigate = useNavigate()

  useEffect(() => {
    const token = localStorage.getItem('qa_token')
    if (!token) return

    const payload = decodeJwtPayload(token)
    if (!payload?.rol) return

    const { activo, fecha_inicio, fecha_fin } = payload.rol
    const ahora = new Date()

    if (activo === false) {
      navigate('/error-rol?tipo=inactive', { replace: true })
      return
    }

    if (fecha_inicio != null && ahora < new Date(fecha_inicio)) {
      navigate('/error-rol?tipo=expired', { replace: true })
      return
    }

    if (fecha_fin != null && ahora > new Date(fecha_fin)) {
      navigate('/error-rol?tipo=expired', { replace: true })
      return
    }
  }, [navigate])

  return null
}

// ── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!localStorage.getItem('qa_token'))

  const login = (token: string) => {
    localStorage.setItem('qa_token', token)
    setIsLoggedIn(true)
  }

  const logout = () => {
    localStorage.removeItem('qa_token')
    setIsLoggedIn(false)
  }

  return (
    <AuthContext.Provider value={{ isLoggedIn, login, logout }}>
      <BrowserRouter>
        <RolValidator />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={isLoggedIn ? <MainLayout /> : <Navigate to="/login" replace />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/historial" element={<HistorialPage />} />
            <Route path="/ux-testing" element={<UxTestingPage />} />
          </Route>
          <Route path="/error-rol" element={<ErrorRolPage />} />
          <Route path="*" element={<Navigate to={isLoggedIn ? '/' : '/login'} replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  )
}
