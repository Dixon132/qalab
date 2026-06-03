import type { QaTestCase } from '../../types/qa.types'

interface CasoItemProps {
  caso: QaTestCase
  checked: boolean
  onChange: (id: number, checked: boolean) => void
}

export function CasoItem({ caso, checked, onChange }: CasoItemProps) {
  return (
    <label className="caso-item" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', cursor: 'pointer', fontSize: 13 }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(caso.id, e.target.checked)}
        style={{ accentColor: '#1D4ED8' }}
      />
      <span style={{ color: '#6B7280', fontFamily: 'monospace', fontSize: 11 }}>{caso.codigo}</span>
      <span style={{ color: '#111827' }}>{caso.nombre}</span>
    </label>
  )
}
