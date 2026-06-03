import type { QaTestSuite } from '../../types/qa.types'

interface SuiteCardProps {
  suite: QaTestSuite
  selected: boolean
  onSelect: (id: number, checked: boolean) => void
  config?: { nUsuarios?: number }
  onConfigChange?: (id: number, nUsuarios: number) => void
  disabled?: boolean
}

const LOAD_OPTIONS = [10, 25, 50]
const STRESS_OPTIONS = [10, 25, 50, 100, 200]

export function SuiteCard({ suite, selected, onSelect, config, onConfigChange, disabled }: SuiteCardProps) {
  const isLoad = suite.nombre === 'Carga'
  const isStress = suite.nombre === 'Estrés'
  const options = isLoad ? LOAD_OPTIONS : isStress ? STRESS_OPTIONS : []

  return (
    <div className="suite-card" style={{ border: '1px solid #E5E7EB', padding: 12, marginBottom: 8 }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={selected}
          onChange={e => onSelect(suite.id, e.target.checked)}
          disabled={disabled}
          style={{ accentColor: '#1D4ED8' }}
        />
        <span style={{ fontWeight: 600, fontSize: 13 }}>{suite.nombre}</span>
        {suite.descripcion && (
          <span style={{ fontSize: 11, color: '#6B7280' }}>{suite.descripcion}</span>
        )}
      </label>

      {selected && options.length > 0 && onConfigChange && (
        <div style={{ marginTop: 8, paddingLeft: 24 }}>
          <label style={{ fontSize: 12, color: '#374151' }}>
            Usuarios:{' '}
            <select
              value={config?.nUsuarios ?? options[0]}
              onChange={e => onConfigChange(suite.id, +e.target.value)}
              style={{ fontSize: 12, padding: '2px 6px', border: '1px solid #E5E7EB', background: '#fff' }}
            >
              {options.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
      )}
    </div>
  )
}
