import { Badge } from '../../components/Badge'
import type { QaExecution, QaMetrics } from '../../types/qa.types'

export function TabResumen({ execution }: { execution: QaExecution }) {
  const detalles = execution.detalles ?? []
  const passed = detalles.filter(d => d.estado === 'PASSED').length
  const failed = detalles.filter(d => d.estado === 'FAILED').length
  const total  = detalles.length

  // metricas can come as array or object
  const m = Array.isArray(execution.metricas)
    ? (execution.metricas as QaMetrics[])[0]
    : execution.metricas

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Estado</span><div style={{ marginTop: 4 }}><Badge estado={execution.estado} /></div></div>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Usuario</span><div style={{ marginTop: 4, fontSize: 13 }}>{execution.usuario}</div></div>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Inicio</span><div style={{ marginTop: 4, fontSize: 13 }}>{new Date(execution.fecha_inicio).toLocaleString('es-BO')}</div></div>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Duración</span><div style={{ marginTop: 4, fontSize: 13 }}>{execution.duracion_ms != null ? `${(execution.duracion_ms / 1000).toFixed(2)}s` : '—'}</div></div>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Casos pasados</span><div style={{ marginTop: 4, fontSize: 18, fontWeight: 700, color: '#15803D' }}>{passed}</div></div>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Casos fallidos</span><div style={{ marginTop: 4, fontSize: 18, fontWeight: 700, color: '#DC2626' }}>{failed}</div></div>
      <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Total casos</span><div style={{ marginTop: 4, fontSize: 18, fontWeight: 700, color: '#374151' }}>{total}</div></div>
      {m && (
        <div><span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Tiempo promedio</span><div style={{ marginTop: 4, fontSize: 13 }}>{m.avg_response_time != null ? `${m.avg_response_time.toFixed(1)}ms` : '—'}</div></div>
      )}
      {execution.observaciones && (
        <div style={{ gridColumn: '1/-1' }}>
          <span style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase' }}>Observaciones</span>
          <div style={{ marginTop: 4, fontSize: 13, fontStyle: 'italic', color: '#374151' }}>{execution.observaciones}</div>
        </div>
      )}
    </div>
  )
}
