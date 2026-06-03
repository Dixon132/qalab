import { Badge } from '../../components/Badge'
import { LoadingSpinner } from '../../components/LoadingSpinner'
import type { QaExecution } from '../../types/qa.types'

interface ProgresoEjecucionProps {
  execution: QaExecution | null
  onCancel?: () => void
}

export function ProgresoEjecucion({ execution, onCancel }: ProgresoEjecucionProps) {
  if (!execution) return null

  const isRunning = execution.estado === 'RUNNING' || execution.estado === 'PENDING'
  const detalles = execution.detalles ?? []
  const passed = detalles.filter(d => d.estado === 'PASSED').length
  const failed = detalles.filter(d => d.estado === 'FAILED').length
  const total = detalles.length

  return (
    <div className="progreso-ejecucion" style={{ border: '1px solid #E5E7EB', padding: 16, marginTop: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        {isRunning && <LoadingSpinner size={18} />}
        <span style={{ fontWeight: 600, fontSize: 14 }}>Ejecución #{execution.id}</span>
        <Badge estado={execution.estado} />
        {isRunning && onCancel && (
          <button className="btn" onClick={onCancel} style={{ marginLeft: 'auto', fontSize: 12, padding: '4px 10px', background: '#F3F4F6', border: '1px solid #E5E7EB', cursor: 'pointer' }}>
            Cancelar
          </button>
        )}
      </div>

      {total > 0 && (
        <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 8 }}>
          {passed} pasados · {failed} fallidos · {total} total
        </div>
      )}

      {execution.observaciones && (
        <p style={{ fontSize: 12, color: '#374151', fontStyle: 'italic' }}>{execution.observaciones}</p>
      )}
    </div>
  )
}
