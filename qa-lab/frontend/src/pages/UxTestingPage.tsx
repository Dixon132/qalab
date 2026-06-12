import { useState, useEffect, useCallback } from 'react'
import {
  uxTestingService,
  type UxScenario,
  type UxExecution,
  type UxPathItem,
} from '../services/ux-testing.service'
import { ScenarioForm } from '../features/ux-testing/ScenarioForm'
import { ScenarioList } from '../features/ux-testing/ScenarioList'
import { ExecutionResults } from '../features/ux-testing/ExecutionResults'

export default function UxTestingPage() {
  const [scenarios, setScenarios] = useState<UxScenario[]>([])
  const [selectedScenario, setSelectedScenario] = useState<UxScenario | null>(null)
  const [executionId, setExecutionId] = useState<number | null>(null)
  const [execution, setExecution] = useState<UxExecution | null>(null)
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const loadScenarios = useCallback(async () => {
    try {
      const data = await uxTestingService.getScenarios()
      setScenarios(data)
    } catch (e) {
      console.error(e)
    }
  }, [])

  useEffect(() => {
    loadScenarios()
  }, [loadScenarios])

  useEffect(() => {
    if (!executionId) return
    const interval = setInterval(async () => {
      try {
        const data = await uxTestingService.getExecution(executionId)
        setExecution(data)
        if (data.status !== 'RUNNING') {
          clearInterval(interval)
          loadScenarios()
        }
      } catch {
        clearInterval(interval)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [executionId, loadScenarios])

  const handleCreate = async (data: { name: string; base_url: string; paths: UxPathItem[] }) => {
    setLoading(true)
    try {
      const created = await uxTestingService.createScenario(data)
      await loadScenarios()
      setSelectedScenario(created)
      setShowForm(false)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async (id: number, data: { name?: string; base_url?: string; paths?: UxPathItem[] }) => {
    setLoading(true)
    try {
      await uxTestingService.updateScenario(id, data)
      await loadScenarios()
      const updated = await uxTestingService.getScenario(id)
      setSelectedScenario(updated)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Eliminar este escenario?')) return
    try {
      await uxTestingService.deleteScenario(id)
      if (selectedScenario?.id === id) {
        setSelectedScenario(null)
        setExecution(null)
        setExecutionId(null)
      }
      await loadScenarios()
    } catch (e) {
      console.error(e)
    }
  }

  const handleRun = async () => {
    if (!selectedScenario) return
    setLoading(true)
    try {
      const { executionId: id } = await uxTestingService.runScenario(selectedScenario.id)
      setExecutionId(id)
      setExecution(null)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const isRunning = execution?.status === 'RUNNING'

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h1 className="page-title">UX Testing</h1>
          <p className="page-subtitle">
            Pruebas visuales de interfaz: navega, captura y verifica paginas web.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {selectedScenario && (
            <button
              className="btn btn-primary"
              onClick={handleRun}
              disabled={isRunning || loading}
              style={{ opacity: isRunning || loading ? 0.5 : 1 }}
            >
              {isRunning ? 'Ejecutando...' : 'Ejecutar pruebas'}
            </button>
          )}
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
            style={{ fontSize: 12 }}
          >
            + Nuevo escenario
          </button>
        </div>
      </div>

      {showForm && (
        <ScenarioForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24 }}>
        <ScenarioList
          scenarios={scenarios}
          selectedId={selectedScenario?.id ?? null}
          onSelect={async (id) => {
            try {
              const s = await uxTestingService.getScenario(id)
              setSelectedScenario(s)
              setExecution(null)
              setExecutionId(null)
            } catch (e) {
              console.error(e)
            }
          }}
          onDelete={handleDelete}
        />

        <div>
          {selectedScenario ? (
            <ScenarioEditor
              scenario={selectedScenario}
              onUpdate={handleUpdate}
              loading={loading}
            />
          ) : (
            <div style={{
              border: '1px solid #E5E7EB', padding: 48, textAlign: 'center',
              color: '#9CA3AF', fontSize: 13, background: '#fff',
            }}>
              Selecciona un escenario o crea uno nuevo para empezar.
            </div>
          )}

          {execution && (
            <ExecutionResults execution={execution} />
          )}
        </div>
      </div>
    </div>
  )
}

function ScenarioEditor({
  scenario,
  onUpdate,
  loading,
}: {
  scenario: UxScenario
  onUpdate: (id: number, data: { name?: string; base_url?: string; paths?: UxPathItem[] }) => Promise<void>
  loading: boolean
}) {
  const [name, setName] = useState(scenario.name)
  const [baseUrl, setBaseUrl] = useState(scenario.base_url)
  const [paths, setPaths] = useState<UxPathItem[]>(scenario.paths)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    setName(scenario.name)
    setBaseUrl(scenario.base_url)
    setPaths(scenario.paths)
  }, [scenario])

  const addPath = () => {
    setPaths([...paths, { path: '/', label: '' }])
  }

  const updatePath = (index: number, field: keyof UxPathItem, value: string) => {
    const updated = [...paths]
    updated[index] = { ...updated[index], [field]: value }
    setPaths(updated)
  }

  const removePath = (index: number) => {
    setPaths(paths.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    await onUpdate(scenario.id, { name, base_url: baseUrl, paths })
    setEditing(false)
  }

  const handleCancel = () => {
    setName(scenario.name)
    setBaseUrl(scenario.base_url)
    setPaths(scenario.paths)
    setEditing(false)
  }

  if (!editing) {
    return (
      <div style={{ border: '1px solid #E5E7EB', background: '#fff', padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>{scenario.name}</h3>
            <span style={{ fontSize: 12, color: '#6B7280', fontFamily: 'monospace' }}>{scenario.base_url}</span>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setEditing(true)}
            style={{ fontSize: 11, padding: '4px 10px' }}
          >
            Editar
          </button>
        </div>
        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
              <th style={{ textAlign: 'left', padding: '6px 8px', color: '#6B7280', fontWeight: 600 }}>Path</th>
              <th style={{ textAlign: 'left', padding: '6px 8px', color: '#6B7280', fontWeight: 600 }}>Etiqueta</th>
              <th style={{ textAlign: 'left', padding: '6px 8px', color: '#6B7280', fontWeight: 600 }}>URL completa</th>
            </tr>
          </thead>
          <tbody>
            {paths.map((p, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #F3F4F6' }}>
                <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: '#1D4ED8' }}>{p.path}</td>
                <td style={{ padding: '6px 8px', color: '#374151' }}>{p.label}</td>
                <td style={{ padding: '6px 8px', fontFamily: 'monospace', color: '#6B7280', fontSize: 11 }}>
                  {scenario.base_url.replace(/\/+$/, '')}/{p.path.replace(/^\/+/, '')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div style={{ border: '1px solid #E5E7EB', background: '#fff', padding: 16, marginBottom: 16 }}>
      <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Editar escenario</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 3 }}>
            Nombre del escenario
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              width: '100%', padding: '6px 10px', border: '1px solid #D1D5DB',
              fontSize: 13, fontFamily: 'inherit',
            }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 3 }}>
            URL base
          </label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            style={{
              width: '100%', padding: '6px 10px', border: '1px solid #D1D5DB',
              fontSize: 13, fontFamily: 'monospace',
            }}
          />
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#6B7280' }}>Paths a testear</span>
          <button
            onClick={addPath}
            style={{
              background: 'none', border: '1px solid #D1D5DB', cursor: 'pointer',
              padding: '2px 8px', fontSize: 11, color: '#1D4ED8',
            }}
          >
            + agregar
          </button>
        </div>
        {paths.map((p, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
            <input
              type="text"
              placeholder="/ruta"
              value={p.path}
              onChange={(e) => updatePath(i, 'path', e.target.value)}
              style={{
                flex: 1, padding: '5px 8px', border: '1px solid #D1D5DB',
                fontSize: 12, fontFamily: 'monospace',
              }}
            />
            <input
              type="text"
              placeholder="Etiqueta descriptiva"
              value={p.label}
              onChange={(e) => updatePath(i, 'label', e.target.value)}
              style={{
                flex: 1, padding: '5px 8px', border: '1px solid #D1D5DB',
                fontSize: 12, fontFamily: 'inherit',
              }}
            />
            <button
              onClick={() => removePath(i)}
              style={{
                background: 'none', border: '1px solid #FCA5A5', cursor: 'pointer',
                padding: '3px 6px', fontSize: 11, color: '#DC2626',
              }}
            >
              x
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={loading} style={{ fontSize: 12 }}>
          Guardar cambios
        </button>
        <button
          onClick={handleCancel}
          style={{
            padding: '8px 16px', fontSize: 12, background: 'none',
            border: '1px solid #D1D5DB', cursor: 'pointer', color: '#6B7280',
          }}
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}
