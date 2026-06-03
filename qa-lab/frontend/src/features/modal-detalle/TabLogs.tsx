import { useState } from 'react'
import type { QaExecution, QaNivelLog } from '../../types/qa.types'

const NIVEL_COLORS: Record<QaNivelLog, string> = {
  INFO:  '#1D4ED8',
  WARN:  '#D97706',
  ERROR: '#DC2626',
  DEBUG: '#6B7280',
}

const ALL_LEVELS: QaNivelLog[] = ['INFO', 'WARN', 'ERROR', 'DEBUG']

export function TabLogs({ execution }: { execution: QaExecution }) {
  const [filter, setFilter] = useState<QaNivelLog | 'ALL'>('ALL')
  const logs = execution.logs ?? []
  const filtered = filter === 'ALL' ? logs : logs.filter(l => l.nivel === filter)

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {(['ALL', ...ALL_LEVELS] as const).map(n => (
          <button
            key={n}
            onClick={() => setFilter(n)}
            style={{
              padding: '3px 10px',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              border: '1px solid #E5E7EB',
              background: filter === n ? '#1D4ED8' : '#F9FAFB',
              color: filter === n ? '#fff' : '#374151',
            }}
          >
            {n}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9CA3AF', alignSelf: 'center' }}>{filtered.length} entradas</span>
      </div>

      <div style={{ maxHeight: 320, overflowY: 'auto', fontFamily: 'monospace', fontSize: 11 }}>
        {filtered.length === 0 ? (
          <p style={{ color: '#9CA3AF', padding: 8 }}>Sin logs</p>
        ) : (
          filtered.map(log => (
            <div key={log.id} style={{ padding: '3px 0', borderBottom: '1px solid #F3F4F6', display: 'flex', gap: 8 }}>
              <span style={{ color: '#9CA3AF', flexShrink: 0 }}>{new Date(log.timestamp).toLocaleTimeString('es-BO')}</span>
              <span style={{ color: NIVEL_COLORS[log.nivel], fontWeight: 600, flexShrink: 0, width: 48 }}>{log.nivel}</span>
              <span style={{ color: '#374151' }}>{log.mensaje}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
