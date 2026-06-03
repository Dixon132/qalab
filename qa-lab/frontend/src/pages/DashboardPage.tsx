import { useState } from 'react'
import { PanelFuncional } from '../features/dashboard/PanelFuncional'
import { PanelNoFuncional } from '../features/dashboard/PanelNoFuncional'
import { ProgresoEjecucion } from '../features/dashboard/ProgresoEjecucion'
import { ModalEjecucionEnVivo } from '../features/dashboard/ModalEjecucionEnVivo'
import { useEjecucion } from '../hooks/useEjecucion'
import { qaService } from '../services/qa.service'

export default function DashboardPage() {
  const [executionId, setExecutionId] = useState<number | null>(null)
  const [isLaunching, setIsLaunching] = useState(false)

  // Accumulated suite selections from both panels
  const [functionalSuiteIds, setFunctionalSuiteIds] = useState<number[]>([])
  const [nonFunctionalSuiteIds, setNonFunctionalSuiteIds] = useState<number[]>([])

  const execution = useEjecucion(executionId)
  const isRunning = execution?.estado === 'RUNNING' || execution?.estado === 'PENDING'

  // Called by PanelFuncional when user changes selection (not execute yet)
  const handleFunctionalSelect = (suiteIds: number[]) => {
    setFunctionalSuiteIds(suiteIds)
  }

  // Called by PanelNoFuncional when user changes selection
  const handleNonFunctionalSelect = (suiteIds: number[]) => {
    setNonFunctionalSuiteIds(suiteIds)
  }

  // Launch ALL selected suites (functional + non-functional) together
  const handleEjecutarTodo = async () => {
    const allSuiteIds = [...new Set([...functionalSuiteIds, ...nonFunctionalSuiteIds])]
    if (allSuiteIds.length === 0) return
    setIsLaunching(true)
    try {
      const { executionId: id } = await qaService.postExecution(allSuiteIds)
      setExecutionId(id)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLaunching(false)
    }
  }

  // Called when PanelFuncional hits its own Ejecutar button (functional-only run)
  const handleEjecutarFuncional = async (suiteIds: number[]) => {
    if (suiteIds.length === 0) return
    setIsLaunching(true)
    try {
      const { executionId: id } = await qaService.postExecution(suiteIds)
      setExecutionId(id)
    } catch (e) {
      console.error(e)
    } finally {
      setIsLaunching(false)
    }
  }

  const handleCancel = async () => {
    if (!executionId) return
    await qaService.cancelExecution(executionId).catch(console.error)
  }

  const totalSelected = functionalSuiteIds.length + nonFunctionalSuiteIds.length

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h1 className="page-title">Dashboard QA</h1>
          <p className="page-subtitle">Selecciona suites funcionales y/o no funcionales y ejecutalas juntas.</p>
        </div>
        {/* Unified execute button */}
        {totalSelected > 0 && (
          <button
            className="btn btn-primary"
            onClick={handleEjecutarTodo}
            disabled={isRunning || isLaunching}
            style={{
              opacity: (isRunning || isLaunching) ? 0.5 : 1,
              padding: '10px 20px',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {isLaunching
              ? 'Iniciando...'
              : `Ejecutar todo (${totalSelected} suite${totalSelected > 1 ? 's' : ''})`}
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Panel Funcional — izquierda */}
        <PanelFuncional
          onEjecutar={handleEjecutarFuncional}
          onSelectionChange={handleFunctionalSelect}
          isRunning={isRunning || isLaunching}
        />

        {/* Panel No Funcional — derecha */}
        <PanelNoFuncional
          onSelectionChange={handleNonFunctionalSelect}
          isRunning={isRunning || isLaunching}
        />
      </div>

      {/* Progreso global (barra inferior) */}
      {execution && (
        <ProgresoEjecucion execution={execution} onCancel={handleCancel} />
      )}

      {/* Modal en vivo — se abre automáticamente al lanzar y se cierra solo */}
      <ModalEjecucionEnVivo
        execution={execution}
        onClose={() => {}}
      />
    </div>
  )
}
