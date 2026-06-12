import { useState } from 'react'
import { uxTestingService, type UxExecution, type UxResultItem } from '../../services/ux-testing.service'

interface ExecutionResultsProps {
  execution: UxExecution
}

export function ExecutionResults({ execution }: ExecutionResultsProps) {
  const [expandedScreenshot, setExpandedScreenshot] = useState<string | null>(null)
  const results: UxResultItem[] = Array.isArray(execution.results) ? execution.results : []

  const passedCount = results.filter((r) => r.status === 'PASSED').length
  const failedCount = results.filter((r) => r.status === 'FAILED').length

  return (
    <div style={{ border: '1px solid #E5E7EB', background: '#fff', marginTop: 16 }}>
      <div style={{
        padding: '12px 16px',
        background: execution.status === 'RUNNING' ? '#EFF6FF'
          : execution.status === 'PASSED' ? '#F0FDF4'
          : execution.status === 'FAILED' ? '#FEF2F2'
          : '#F9FAFB',
        borderBottom: '1px solid #E5E7EB',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>
          Resultados
          {execution.status === 'RUNNING' && ' (en progreso...)'}
        </span>
        <span className={`badge badge-${execution.status.toLowerCase()}`}>
          {execution.status}
        </span>
      </div>

      {results.length > 0 && (
        <>
          <div style={{
            padding: '8px 16px', fontSize: 12, color: '#6B7280',
            display: 'flex', gap: 16, borderBottom: '1px solid #E5E7EB',
          }}>
            <span style={{ color: '#15803D' }}>{passedCount} pasaron</span>
            <span style={{ color: '#DC2626' }}>{failedCount} fallaron</span>
            <span>{results.length} total</span>
          </div>

          <div style={{ padding: 12 }}>
            {results.map((r, i) => (
              <ResultRow
                key={i}
                result={r}
                isExpanded={expandedScreenshot === r.screenshot}
                onToggle={() =>
                  setExpandedScreenshot(
                    expandedScreenshot === r.screenshot ? null : r.screenshot
                  )
                }
              />
            ))}
          </div>
        </>
      )}

      {execution.status === 'RUNNING' && results.length === 0 && (
        <div style={{ padding: 16, textAlign: 'center', color: '#6B7280', fontSize: 12 }}>
          Iniciando navegador...
        </div>
      )}
    </div>
  )
}

function ResultRow({
  result,
  isExpanded,
  onToggle,
}: {
  result: UxResultItem
  isExpanded: boolean
  onToggle: () => void
}) {
  return (
    <div style={{
      border: '1px solid #F3F4F6',
      marginBottom: 6,
      background: result.status === 'PASSED' ? '#F0FDF4' : '#FEF2F2',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
      }}>
        <span className={`badge badge-${result.status.toLowerCase()}`} style={{ minWidth: 64, textAlign: 'center' }}>
          {result.status}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#1D4ED8', flex: 1 }}>
          {result.path}
        </span>
        <span style={{ fontSize: 12, color: '#374151' }}>{result.label}</span>
        {result.statusCode && (
          <span style={{ fontSize: 11, color: '#6B7280' }}>
            HTTP {result.statusCode}
          </span>
        )}
        <span style={{ fontSize: 11, color: '#9CA3AF' }}>
          {result.durationMs}ms
        </span>
        {result.screenshot && (
          <button
            onClick={onToggle}
            style={{
              background: 'none', border: '1px solid #D1D5DB', cursor: 'pointer',
              padding: '2px 8px', fontSize: 11, color: '#1D4ED8',
            }}
          >
            {isExpanded ? 'Ocultar' : 'Captura'}
          </button>
        )}
      </div>

      {result.error && (
        <div style={{
          padding: '4px 12px 8px 12px', fontSize: 11, color: '#DC2626',
          fontFamily: 'monospace',
        }}>
          {result.error}
        </div>
      )}

      {isExpanded && result.screenshot && (
        <div style={{
          padding: '0 12px 12px 12px', borderTop: '1px solid #E5E7EB',
          background: '#1F2937',
        }}>
          <img
            src={uxTestingService.getScreenshotUrl(result.screenshot)}
            alt={`Screenshot ${result.path}`}
            style={{ maxWidth: '100%', display: 'block', marginTop: 8 }}
          />
        </div>
      )}
    </div>
  )
}
