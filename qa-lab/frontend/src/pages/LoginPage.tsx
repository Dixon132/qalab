import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import apiClient from '../services/api.client'
import { useAuth } from '../App'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [correo, setCorreo] = useState('admin@qalab.local')
  const [contrasena, setContrasena] = useState('Admin123!')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Intentar login
      const res = await apiClient.post<{ token: string }>('/api/usuarios/auth/login', {
        correo,
        contrasena,
      })
      login(res.data.token)
      navigate('/', { replace: true })
    } catch {
      // Si falla, crear cuenta automáticamente
      try {
        const res = await apiClient.post<{ token: string }>('/api/usuarios/auth/signup', {
          nombre: 'Admin',
          apellido: 'QA',
          correo,
          contrasena,
          telefono: '70000000',
          direccion: 'La Paz',
        })
        login(res.data.token)
        navigate('/', { replace: true })
      } catch (signupErr: unknown) {
        const msg = (signupErr as { response?: { data?: { error?: string } } })?.response?.data?.error
        setError(msg ?? 'Error al autenticar')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#F3F4F6',
      fontFamily: 'system-ui, sans-serif',
    }}>
      <div style={{
        background: '#fff',
        width: 380,
        padding: '40px 36px',
        border: '1px solid #E5E7EB',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      }}>

        {/* Logo / título */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 48, height: 48, background: '#1D4ED8',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 12,
          }}>
            <span style={{ color: '#fff', fontSize: 22, fontWeight: 700 }}>Q</span>
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>
            QA-LAB CDPLP
          </h1>
          <p style={{ fontSize: 13, color: '#6B7280', marginTop: 4 }}>
            Laboratorio de Calidad
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>Correo</label>
          <input
            type="email"
            value={correo}
            onChange={e => { setCorreo(e.target.value); setError('') }}
            required
            autoFocus
            style={inputStyle}
          />

          <label style={labelStyle}>Contraseña</label>
          <input
            type="password"
            value={contrasena}
            onChange={e => { setContrasena(e.target.value); setError('') }}
            required
            style={inputStyle}
          />

          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FECACA',
              padding: '8px 12px', fontSize: 12, color: '#DC2626', marginBottom: 16,
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '11px 0',
              background: loading ? '#93C5FD' : '#1D4ED8',
              color: '#fff',
              border: 'none',
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              letterSpacing: '0.02em',
            }}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p style={{ fontSize: 11, color: '#9CA3AF', textAlign: 'center', marginTop: 20 }}>
          Plataforma de pruebas de calidad — CDPLP
        </p>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: '#374151',
  marginBottom: 4,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 10px',
  marginBottom: 16,
  border: '1px solid #D1D5DB',
  fontSize: 14,
  color: '#111827',
  background: '#fff',
  boxSizing: 'border-box',
  outline: 'none',
}
