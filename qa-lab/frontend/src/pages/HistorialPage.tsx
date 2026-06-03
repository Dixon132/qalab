import { useState } from 'react'
import { TablaEjecuciones } from '../features/historial/TablaEjecuciones'
import { ModalDetalle } from '../features/modal-detalle/ModalDetalle'
import { useHistorial } from '../hooks/useHistorial'
import { LoadingSpinner } from '../components/LoadingSpinner'
import type { QaExecution } from '../types/qa.types'

export default function HistorialPage() {
  const { executions, isLoading, reload } = useHistorial()
  const [selected, setSelected] = useState<QaExecution | null>(null)

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h1 className="page-title">Historial de Ejecuciones</h1>
          <p className="page-subtitle">Registro histórico de todas las corridas QA.</p>
        </div>
        <button className="btn btn-primary" onClick={reload} style={{ fontSize: 12 }}>
          Actualizar
        </button>
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <TablaEjecuciones executions={executions} onSelect={setSelected} />
      )}

      {selected && (
        <ModalDetalle
          execution={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
