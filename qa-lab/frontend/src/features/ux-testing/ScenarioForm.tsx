import { useState } from 'react'
import type { UxPathItem } from '../../services/ux-testing.service'

interface ScenarioFormProps {
  onSubmit: (data: { name: string; base_url: string; paths: UxPathItem[] }) => void
  onCancel: () => void
}

export function ScenarioForm({ onSubmit, onCancel }: ScenarioFormProps) {
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('http://localhost:5174')
  const [paths, setPaths] = useState<UxPathItem[]>([
    { path: '/', label: 'Home' },
    { path: '/nosotros', label: 'Nosotros' },
    { path: '/contacto', label: 'Contacto' },
    { path: '/auth/login', label: 'Login' },
    { path: '/acceso', label: 'Acceso' },
  ])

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

  const handleSubmit = () => {
    if (!name.trim() || !baseUrl.trim()) return
    const validPaths = paths.filter((p) => p.path.trim())
    if (validPaths.length === 0) return
    onSubmit({ name: name.trim(), base_url: baseUrl.trim(), paths: validPaths })
  }

  return (
    <div style={{
      border: '1px solid #E5E7EB', background: '#fff', padding: 16, marginBottom: 16,
    }}>
      <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 12 }}>
        Nuevo escenario UX
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 3 }}>
            Nombre
          </label>
          <input
            type="text"
            placeholder="Ej: Landing page CDPLP"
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
              placeholder="Etiqueta"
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
        <button className="btn btn-primary" onClick={handleSubmit} style={{ fontSize: 12 }}>
          Crear escenario
        </button>
        <button
          onClick={onCancel}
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
