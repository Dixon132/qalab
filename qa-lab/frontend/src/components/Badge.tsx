import type { QaEstadoEjecucion } from '../types/qa.types'

interface BadgeProps {
  estado: QaEstadoEjecucion | string
}

const styleMap: Record<string, { bg: string; color: string; label: string }> = {
  PENDING:   { bg: '#F3F4F6', color: '#374151', label: 'PENDIENTE' },
  RUNNING:   { bg: '#EFF6FF', color: '#1D4ED8', label: 'EN CURSO'  },
  PASSED:    { bg: '#F0FDF4', color: '#15803D', label: 'APROBADO'  },
  FAILED:    { bg: '#FEF2F2', color: '#DC2626', label: 'FALLIDO'   },
  CANCELLED: { bg: '#F9FAFB', color: '#9CA3AF', label: 'CANCELADO' },
}

export function Badge({ estado }: BadgeProps) {
  const s = styleMap[estado] ?? styleMap.PENDING
  const isRunning = estado === 'RUNNING'

  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: '0.05em',
      background: s.bg,
      color: s.color,
      border: `1px solid ${s.color}22`,
      animation: isRunning ? 'pulse 1.5s ease-in-out infinite' : 'none',
    }}>
      {s.label}
    </span>
  )
}
