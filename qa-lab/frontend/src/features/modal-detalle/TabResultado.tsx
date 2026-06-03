import type { QaExecution } from '../../types/qa.types'

export function TabResultado({ execution }: { execution: QaExecution }) {
  const detalles = execution.detalles ?? []

  if (detalles.length === 0) return <p style={{ fontSize: 13, color: '#9CA3AF', padding: 8 }}>Sin detalles de ejecución</p>

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
            <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Código</th>
            <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Nombre</th>
            <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Estado</th>
            <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Duración</th>
            <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Mensaje</th>
          </tr>
        </thead>
        <tbody>
          {detalles.map(d => (
            <tr key={d.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
              <td style={{ padding: '6px 10px', fontFamily: 'monospace', color: '#1D4ED8' }}>{d.testCase?.codigo ?? d.testCaseId}</td>
              <td style={{ padding: '6px 10px', color: '#374151' }}>{d.testCase?.nombre ?? '—'}</td>
              <td style={{ padding: '6px 10px' }}>
                <span style={{ color: d.estado === 'PASSED' ? '#15803D' : '#DC2626', fontWeight: 600 }}>
                  {d.estado === 'PASSED' ? 'APROBADO' : d.estado === 'FAILED' ? 'FALLIDO' : d.estado}
                </span>
              </td>
              <td style={{ padding: '6px 10px', color: '#6B7280' }}>{d.duracion_ms != null ? `${d.duracion_ms}ms` : '—'}</td>
              <td style={{ padding: '6px 10px', color: '#374151', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.mensaje ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
