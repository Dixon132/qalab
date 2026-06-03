import { FilaEjecucion } from './FilaEjecucion'
import type { QaExecution } from '../../types/qa.types'

interface TablaEjecucionesProps {
  executions: QaExecution[]
  onSelect: (execution: QaExecution) => void
}

const TH = ({ children }: { children: React.ReactNode }) => (
  <th style={{
    padding: '9px 12px', textAlign: 'left',
    fontWeight: 600, fontSize: 12,
    color: '#374151', background: '#F9FAFB',
    borderBottom: '2px solid #E5E7EB',
    whiteSpace: 'nowrap',
  }}>
    {children}
  </th>
)

export function TablaEjecuciones({ executions, onSelect }: TablaEjecucionesProps) {
  return (
    <div style={{ overflowX: 'auto', border: '1px solid #E5E7EB' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr>
            <TH>#</TH>
            <TH>Estado</TH>
            <TH>Inicio</TH>
            <TH>Duración</TH>
            <TH>Suites ejecutadas</TH>
            <TH>Resultados</TH>
            <TH>Usuario</TH>
          </tr>
        </thead>
        <tbody>
          {executions.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
                No hay ejecuciones registradas aún
              </td>
            </tr>
          ) : (
            executions.map(exec => (
              <FilaEjecucion key={exec.id} execution={exec} onClick={onSelect} />
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
