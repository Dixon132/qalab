import { useState } from 'react'
import { Badge } from '../../components/Badge'
import apiClient from '../../services/api.client'
import type { QaExecution } from '../../types/qa.types'
import { TabResumen } from './TabResumen'
import { TabResultado } from './TabResultado'
import { TabLogs } from './TabLogs'
import { TabMetricas } from './TabMetricas'
import { TabIA } from './TabIA'

type Tab = 'resumen' | 'resultado' | 'logs' | 'metricas' | 'ia'

const TABS: { id: Tab; label: string }[] = [
  { id: 'resumen',   label: 'Resumen' },
  { id: 'resultado', label: 'Resultado' },
  { id: 'logs',      label: 'Logs' },
  { id: 'metricas',  label: 'Métricas' },
  { id: 'ia',        label: '🤖 IA' },
]

interface ModalDetalleProps {
  execution: QaExecution | null
  onClose: () => void
}

export function ModalDetalle({ execution, onClose }: ModalDetalleProps) {
  const [activeTab, setActiveTab] = useState<Tab>('resumen')
  const [downloading, setDownloading] = useState(false)

  if (!execution) return null

  const handleDescargar = async () => {
    setDownloading(true)
    try {
      const res = await apiClient.get(`/api/qa/executions/${execution.id}/reporte`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `reporte-ejecucion-${execution.id}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (e) {
      console.error('Error descargando reporte:', e)
    } finally {
      setDownloading(false)
    }
  }

  return (
    /* Overlay */
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      {/* Modal content — stop click propagation so clicking inside doesn't close */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          width: '90vw',
          maxWidth: 1100,
          maxHeight: '88vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '14px 20px',
          borderBottom: '1px solid #E5E7EB',
        }}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#374151', flexShrink: 0 }}>
            Ejecución #{execution.id}
          </span>
          <Badge estado={execution.estado} />
          <button
            onClick={handleDescargar}
            disabled={downloading}
            style={{
              marginLeft: 'auto',
              padding: '5px 14px',
              fontSize: 12,
              fontWeight: 600,
              background: downloading ? '#93C5FD' : '#1D4ED8',
              color: '#fff',
              border: 'none',
              cursor: downloading ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {downloading ? '⟳ Generando...' : '📄 Descargar Reporte'}
          </button>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 18,
              color: '#6B7280',
              lineHeight: 1,
              padding: '2px 6px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #E5E7EB',
          background: '#F9FAFB',
        }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 18px',
                fontSize: 13,
                fontWeight: activeTab === tab.id ? 600 : 400,
                color: activeTab === tab.id ? '#1D4ED8' : '#374151',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #1D4ED8' : '2px solid transparent',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ padding: '16px 20px', flex: 1 }}>
          {activeTab === 'resumen'   && <TabResumen   execution={execution} />}
          {activeTab === 'resultado' && <TabResultado execution={execution} />}
          {activeTab === 'logs'      && <TabLogs      execution={execution} />}
          {activeTab === 'metricas'  && <TabMetricas  execution={execution} />}
          {activeTab === 'ia'        && <TabIA        execution={execution} />}
        </div>
      </div>
    </div>
  )
}
