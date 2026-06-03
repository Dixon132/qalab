import { Badge } from '../../components/Badge'
import type { QaExecution } from '../../types/qa.types'

interface FilaEjecucionProps {
  execution: QaExecution
  onClick: (execution: QaExecution) => void
}

// Colors for suite type chips
const SUITE_COLORS: Record<string, { bg: string; color: string }> = {
  Unitarias:   { bg: '#EFF6FF', color: '#1D4ED8' },
  Integración: { bg: '#F0FDF4', color: '#15803D' },
  Sistema:     { bg: '#FEF9C3', color: '#854D0E' },
  Smoke:       { bg: '#F3E8FF', color: '#7E22CE' },
  Rendimiento: { bg: '#FFF7ED', color: '#C2410C' },
  Carga:       { bg: '#FFF1F2', color: '#BE123C' },
  Estrés:      { bg: '#FDF2F8', color: '#A21CAF' },
}

function SuiteChip({ name }: { name: string }) {
  const s = SUITE_COLORS[name] ?? { bg: '#F3F4F6', color: '#374151' }
  return (
    <span style={{
      display: 'inline-block',
      padding: '1px 7px',
      fontSize: 10,
      fontWeight: 600,
      background: s.bg,
      color: s.color,
      border: `1px solid ${s.color}33`,
      marginRight: 3,
      marginBottom: 2,
      whiteSpace: 'nowrap',
    }}>
      {name}
    </span>
  )
}

function parseSuites(observaciones: string | undefined): { funcionales: string[]; noFuncionales: string[] } {
  if (!observaciones) return { funcionales: [], noFuncionales: [] }
  const funcMatch = observaciones.match(/Funcionales:\s*([^|]+)/)
  const noFuncMatch = observaciones.match(/No funcionales:\s*([^|]+)/)
  const split = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean)
  return {
    funcionales:   funcMatch   ? split(funcMatch[1])   : [],
    noFuncionales: noFuncMatch ? split(noFuncMatch[1]) : [],
  }
}

export function FilaEjecucion({ execution, onClick }: FilaEjecucionProps) {
  const detalles = execution.detalles ?? []
  const passed = detalles.filter(d => d.estado === 'PASSED').length
  const failed = detalles.filter(d => d.estado === 'FAILED').length
  const { funcionales, noFuncionales } = parseSuites(execution.observaciones)
  const hasSuites = funcionales.length > 0 || noFuncionales.length > 0

  return (
    <tr
      style={{ borderBottom: '1px solid #F3F4F6', cursor: 'pointer', verticalAlign: 'top' }}
      onClick={() => onClick(execution)}
    >
      <td style={{ padding: '10px 12px', fontWeight: 600, color: '#1D4ED8', whiteSpace: 'nowrap' }}>
        #{execution.id}
      </td>

      <td style={{ padding: '10px 12px' }}>
        <Badge estado={execution.estado} />
      </td>

      <td style={{ padding: '10px 12px', fontSize: 12, color: '#374151', whiteSpace: 'nowrap' }}>
        {new Date(execution.fecha_inicio).toLocaleString('es-BO')}
      </td>

      <td style={{ padding: '10px 12px', fontSize: 12, color: '#374151', whiteSpace: 'nowrap' }}>
        {execution.duracion_ms != null ? `${(execution.duracion_ms / 1000).toFixed(1)}s` : '—'}
      </td>

      {/* Suite chips */}
      <td style={{ padding: '8px 12px', minWidth: 180 }}>
        {hasSuites ? (
          <div>
            {funcionales.length > 0 && (
              <div style={{ marginBottom: noFuncionales.length > 0 ? 4 : 0 }}>
                {funcionales.map(s => <SuiteChip key={s} name={s} />)}
              </div>
            )}
            {noFuncionales.length > 0 && (
              <div>
                {noFuncionales.map(s => <SuiteChip key={s} name={s} />)}
              </div>
            )}
          </div>
        ) : (
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>—</span>
        )}
      </td>

      {/* Results */}
      <td style={{ padding: '10px 12px', fontSize: 12, whiteSpace: 'nowrap' }}>
        <span style={{ color: '#15803D', fontWeight: 600 }}>{passed}</span>
        <span style={{ color: '#9CA3AF' }}> apr / </span>
        <span style={{ color: failed > 0 ? '#DC2626' : '#9CA3AF', fontWeight: failed > 0 ? 600 : 400 }}>{failed}</span>
        <span style={{ color: '#9CA3AF' }}> fall</span>
      </td>

      <td style={{ padding: '10px 12px', fontSize: 12, color: '#6B7280' }}>
        {execution.usuario}
      </td>
    </tr>
  )
}
