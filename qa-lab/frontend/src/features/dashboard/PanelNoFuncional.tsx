import { useState } from 'react'
import { SuiteCard } from './SuiteCard'
import { useSuites } from '../../hooks/useSuites'
import { LoadingSpinner } from '../../components/LoadingSpinner'
import type { QaTestSuite } from '../../types/qa.types'

const NON_FUNCTIONAL_SUITES = ['Rendimiento', 'Carga', 'Estrés']

interface PanelNoFuncionalProps {
  onSelectionChange?: (suiteIds: number[]) => void
  isRunning?: boolean
}

export function PanelNoFuncional({ onSelectionChange, isRunning }: PanelNoFuncionalProps) {
  const { suites, isLoading } = useSuites()
  const [selectedSuites, setSelectedSuites] = useState<Set<number>>(new Set())
  const [suiteConfig, setSuiteConfig] = useState<Record<number, { nUsuarios: number }>>({})

  const nonFunctional = suites.filter((s: QaTestSuite) => NON_FUNCTIONAL_SUITES.includes(s.nombre))

  const handleSelect = (id: number, checked: boolean) => {
    setSelectedSuites(prev => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      onSelectionChange?.(Array.from(next))
      return next
    })
  }

  const handleConfigChange = (id: number, nUsuarios: number) => {
    setSuiteConfig(prev => ({ ...prev, [id]: { nUsuarios } }))
  }

  if (isLoading) return <LoadingSpinner />

  return (
    <div className="panel-no-funcional">
      <div style={{ marginBottom: 12 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 4 }}>
          Pruebas No Funcionales
        </h2>
        <p style={{ fontSize: 12, color: '#6B7280' }}>
          Selecciona suites de rendimiento, carga o estrés. Se ejecutan junto con las funcionales.
        </p>
      </div>

      {nonFunctional.map((suite: QaTestSuite) => (
        <SuiteCard
          key={suite.id}
          suite={suite}
          selected={selectedSuites.has(suite.id)}
          onSelect={handleSelect}
          config={suiteConfig[suite.id]}
          onConfigChange={handleConfigChange}
          disabled={isRunning}
        />
      ))}

      {nonFunctional.length === 0 && (
        <p style={{ fontSize: 13, color: '#9CA3AF' }}>No hay suites no funcionales disponibles</p>
      )}

      {selectedSuites.size > 0 && (
        <div style={{
          marginTop: 12, padding: '8px 12px',
          background: '#EFF6FF', border: '1px solid #BFDBFE',
          fontSize: 12, color: '#1D4ED8',
        }}>
          {selectedSuites.size} suite{selectedSuites.size > 1 ? 's' : ''} seleccionada{selectedSuites.size > 1 ? 's' : ''} — se ejecutarán junto con las funcionales
        </div>
      )}
    </div>
  )
}
