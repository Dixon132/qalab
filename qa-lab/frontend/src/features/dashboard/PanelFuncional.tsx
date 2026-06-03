import { useState } from 'react'
import { SuiteAccordion } from './SuiteAccordion'
import { useSuites } from '../../hooks/useSuites'
import { LoadingSpinner } from '../../components/LoadingSpinner'
import type { QaTestSuite } from '../../types/qa.types'

const FUNCTIONAL_SUITES = ['Unitarias', 'Integración', 'Sistema', 'Smoke']

interface PanelFuncionalProps {
  onEjecutar: (suiteIds: number[]) => void
  onSelectionChange?: (suiteIds: number[]) => void
  isRunning: boolean
}

export function PanelFuncional({ onEjecutar, onSelectionChange, isRunning }: PanelFuncionalProps) {
  const { suites, isLoading } = useSuites()
  const [selectedSuites, setSelectedSuites] = useState<Set<number>>(new Set())

  const functionalSuites = suites.filter((s: QaTestSuite) => FUNCTIONAL_SUITES.includes(s.nombre))

  const handleToggleSuite = (id: number, checked: boolean) => {
    setSelectedSuites(prev => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      onSelectionChange?.(Array.from(next))
      return next
    })
  }

  const handleEjecutar = () => {
    onEjecutar(Array.from(selectedSuites))
  }

  if (isLoading) return <LoadingSpinner />

  return (
    <div className="panel-funcional">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Pruebas Funcionales</h2>
        <button
          className="btn btn-primary"
          onClick={handleEjecutar}
          disabled={isRunning || selectedSuites.size === 0}
          style={{ opacity: (isRunning || selectedSuites.size === 0) ? 0.5 : 1 }}
        >
          Ejecutar selección
        </button>
      </div>

      {functionalSuites.map((suite: QaTestSuite) => (
        <SuiteAccordion
          key={suite.id}
          suite={suite}
          selected={selectedSuites.has(suite.id)}
          onToggle={handleToggleSuite}
        />
      ))}

      {functionalSuites.length === 0 && (
        <p style={{ fontSize: 13, color: '#9CA3AF' }}>No hay suites funcionales disponibles</p>
      )}
    </div>
  )
}
