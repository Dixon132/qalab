import { useState } from 'react'
import type { QaTestSuite } from '../../types/qa.types'

interface SuiteAccordionProps {
  suite: QaTestSuite
  selected: boolean
  onToggle: (id: number, checked: boolean) => void
}

export function SuiteAccordion({ suite, selected, onToggle }: SuiteAccordionProps) {
  const [open, setOpen] = useState(false)
  const cases = suite.test_cases ?? []

  return (
    <div style={{ border: '1px solid #E5E7EB', marginBottom: 8 }}>
      {/* Suite header row */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 14px', background: selected ? '#EFF6FF' : '#F9FAFB',
        borderLeft: selected ? '3px solid #1D4ED8' : '3px solid transparent',
      }}>
        {/* Checkbox selects the whole suite */}
        <input
          type="checkbox"
          checked={selected}
          onChange={e => onToggle(suite.id, e.target.checked)}
          style={{ accentColor: '#1D4ED8', width: 16, height: 16, cursor: 'pointer' }}
        />
        <span style={{ fontWeight: 600, fontSize: 13, color: '#111827', flex: 1 }}>
          {suite.nombre}
        </span>
        <span style={{ fontSize: 11, color: '#6B7280' }}>{cases.length} casos</span>
        {/* Expand/collapse to see case list */}
        <button
          onClick={() => setOpen(o => !o)}
          style={{
            background: 'none', border: '1px solid #E5E7EB', cursor: 'pointer',
            padding: '2px 8px', fontSize: 11, color: '#6B7280',
          }}
        >
          {open ? 'Ocultar' : 'Ver casos'}
        </button>
      </div>

      {/* Case list — read-only, just for reference */}
      {open && (
        <div style={{ borderTop: '1px solid #E5E7EB', background: '#fff' }}>
          {cases.length === 0 ? (
            <p style={{ padding: '8px 16px', fontSize: 12, color: '#9CA3AF' }}>Sin casos definidos</p>
          ) : (
            cases.map(c => (
              <div key={c.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '5px 16px', borderBottom: '1px solid #F9FAFB',
              }}>
                <span style={{
                  color: '#1D4ED8', fontFamily: 'monospace', fontSize: 11,
                  minWidth: 110, flexShrink: 0,
                }}>
                  {c.codigo}
                </span>
                <span style={{ fontSize: 12, color: '#374151' }}>{c.nombre}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
