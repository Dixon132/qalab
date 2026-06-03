import { useEffect, useState } from 'react'
import { Badge } from '../../components/Badge'
import type { QaExecution, QaExecutionDetail } from '../../types/qa.types'

interface Props {
  execution: QaExecution | null
  onClose: () => void
}

const TERMINAL = ['PASSED', 'FAILED', 'CANCELLED']

function StatusIcon({ estado }: { estado: string }) {
  if (estado === 'PASSED') return <span style={{ color: '#15803D', fontSize: 14 }}>✓</span>
  if (estado === 'FAILED') return <span style={{ color: '#DC2626', fontSize: 14 }}>✗</span>
  return <span style={{ color: '#1D4ED8', fontSize: 12, animation: 'spin 1s linear infinite', display: 'inline-block' }}>◌</span>
}

export function ModalEjecucionEnVivo({ execution, onClose }: Props) {
  const [visible, setVisible] = useState(false)
  const [autoClosing, setAutoClosing] = useState(false)
  const [countdown, setCountdown] = useState(3)

  const isRunning = execution?.estado === 'RUNNING' || execution?.estado === 'PENDING'
  const isTerminal = execution ? TERMINAL.includes(execution.estado) : false

  // Show modal when execution starts
  useEffect(() => {
    if (execution) setVisible(true)
  }, [execution?.id])

  // Auto-close 3s after terminal state
  useEffect(() => {
    if (!isTerminal || !visible) return
    setAutoClosing(true)
    setCountdown(3)
    const interval = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(interval)
          setVisible(false)
          onClose()
          return 0
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isTerminal, visible])

  if (!visible || !execution) return null

  const detalles = execution.detalles ?? []
  const passed  = detalles.filter(d => d.estado === 'PASSED').length
  const failed  = detalles.filter(d => d.estado === 'FAILED').length
  const total   = detalles.length
  const pct     = total > 0 ? Math.round((passed / total) * 100) : 0

  // Last 6 cases to show activity
  const recent: QaExecutionDetail[] = detalles.slice(-6).reverse()

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 2000,
    }}>
      <div style={{
        background: '#fff', width: 520,
        border: '1px solid #E5E7EB',
        boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          background: isTerminal
            ? (execution.estado === 'PASSED' ? '#F0FDF4' : '#FEF2F2')
            : '#EFF6FF',
          borderBottom: '1px solid #E5E7EB',
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          {isRunning && (
            <div style={{
              width: 14, height: 14, border: '2px solid #1D4ED8',
              borderTopColor: 'transparent',
              animation: 'spin 0.8s linear infinite',
            }} />
          )}
          <span style={{ fontWeight: 700, fontSize: 15, color: '#111827' }}>
            {isRunning ? 'Ejecución en curso...' : `Ejecución ${execution.estado === 'PASSED' ? 'completada' : 'finalizada'}`}
          </span>
          <Badge estado={execution.estado} />
          {isTerminal && (
            <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9CA3AF' }}>
              Cerrando en {countdown}s
            </span>
          )}
        </div>

        {/* Progress bar */}
        <div style={{ padding: '16px 20px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12, color: '#6B7280' }}>
            <span>Progreso</span>
            <span>{passed}/{total} casos · {pct}%</span>
          </div>
          <div style={{ height: 8, background: '#F3F4F6', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${pct}%`,
              background: failed > 0 ? '#DC2626' : '#1D4ED8',
              transition: 'width 0.4s ease',
            }} />
          </div>
          {failed > 0 && (
            <div style={{ fontSize: 11, color: '#DC2626', marginTop: 4 }}>
              {failed} caso{failed > 1 ? 's' : ''} fallido{failed > 1 ? 's' : ''}
            </div>
          )}
        </div>

        {/* Live case list */}
        <div style={{ padding: '12px 20px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 8 }}>
            Últimos casos ejecutados
          </div>
          {recent.length === 0 ? (
            <div style={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }}>
              {isRunning ? 'Esperando resultados...' : 'Sin casos ejecutados'}
            </div>
          ) : (
            recent.map(d => (
              <div key={d.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '4px 0', borderBottom: '1px solid #F9FAFB',
              }}>
                <StatusIcon estado={d.estado} />
                <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#1D4ED8', minWidth: 90 }}>
                  {d.testCase?.codigo ?? `#${d.testCaseId}`}
                </span>
                <span style={{ fontSize: 12, color: '#374151', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {d.testCase?.nombre ?? '—'}
                </span>
                <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                  {d.duracion_ms != null ? `${d.duracion_ms}ms` : ''}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '10px 20px',
          borderTop: '1px solid #F3F4F6',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>
            Ejecución #{execution.id} · {execution.observaciones ?? ''}
          </span>
          <button
            onClick={() => { setVisible(false); onClose() }}
            style={{
              fontSize: 12, padding: '4px 14px',
              background: '#F3F4F6', border: '1px solid #E5E7EB',
              cursor: 'pointer', color: '#374151',
            }}
          >
            Cerrar
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
