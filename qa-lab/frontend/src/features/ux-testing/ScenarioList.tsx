import type { UxScenario } from '../../services/ux-testing.service'

interface ScenarioListProps {
  scenarios: UxScenario[]
  selectedId: number | null
  onSelect: (id: number) => void
  onDelete: (id: number) => void
}

export function ScenarioList({ scenarios, selectedId, onSelect, onDelete }: ScenarioListProps) {
  if (scenarios.length === 0) {
    return (
      <div style={{
        border: '1px solid #E5E7EB', padding: 24, textAlign: 'center',
        color: '#9CA3AF', fontSize: 12, background: '#fff', height: 'fit-content',
      }}>
        Sin escenarios aun.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {scenarios.map((s) => (
        <div
          key={s.id}
          onClick={() => onSelect(s.id)}
          style={{
            border: selectedId === s.id ? '2px solid #1D4ED8' : '1px solid #E5E7EB',
            background: selectedId === s.id ? '#EFF6FF' : '#fff',
            padding: '10px 12px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.name}
              </div>
              <div style={{ fontSize: 11, color: '#6B7280', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.base_url}
              </div>
              <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>
                {Array.isArray(s.paths) ? s.paths.length : 0} paths
              </div>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(s.id) }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 14, color: '#9CA3AF', padding: '2px 4px', lineHeight: 1,
              }}
              title="Eliminar escenario"
            >
              x
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
