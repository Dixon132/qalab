import { useSearchParams, useNavigate } from 'react-router-dom'

type RolError = 'expired' | 'inactive' | 'undefined'

const messages: Record<RolError, { title: string; description: string }> = {
  expired: {
    title: 'Rol expirado',
    description: 'Tu período de mandato ha concluido. Contacta al administrador del sistema.',
  },
  inactive: {
    title: 'Rol inactivo',
    description: 'Tu rol ha sido desactivado. Contacta al administrador del sistema.',
  },
  undefined: {
    title: 'Sin rol asignado',
    description: 'Tu cuenta no tiene un rol activo asignado.',
  },
}

export default function ErrorRolPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const errorType = (params.get('tipo') as RolError) ?? 'undefined'
  const msg = messages[errorType] ?? messages.undefined

  return (
    <div className="error-rol-page">
      <div className="error-rol-card">
        <div className="error-rol-icon">⚠</div>
        <h1 className="error-rol-title">{msg.title}</h1>
        <p className="error-rol-description">{msg.description}</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Volver al inicio
        </button>
      </div>
    </div>
  )
}
