import { useState, useEffect, useRef } from 'react'
import apiClient from '../../services/api.client'
import type { QaExecution } from '../../types/qa.types'

interface TabIAProps {
  execution: QaExecution
}

interface OllamaStatus {
  disponible: boolean
  modelo: string
  error?: string
}

function TypewriterText({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState('')

  useEffect(() => {
    setDisplayed('')
    let i = 0
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1))
        i++
      } else {
        clearInterval(interval)
      }
    }, 8)
    return () => clearInterval(interval)
  }, [text])

  return <span style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{displayed}</span>
}

export function TabIA({ execution }: TabIAProps) {
  const [status, setStatus] = useState<OllamaStatus | null>(null)
  const [analisis, setAnalisis] = useState<string | null>(null)
  const [loadingAnalisis, setLoadingAnalisis] = useState(false)
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ia'; text: string }[]>([])
  const [pregunta, setPregunta] = useState('')
  const [loadingChat, setLoadingChat] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Check Ollama status on mount
  useEffect(() => {
    apiClient.get<OllamaStatus>('/api/qa/ia/status')
      .then(r => setStatus(r.data))
      .catch(() => setStatus({ disponible: false, modelo: 'llama3.2', error: 'No se pudo conectar con Ollama' }))
  }, [])

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleAnalizar = async () => {
    setLoadingAnalisis(true)
    setAnalisis(null)
    try {
      const r = await apiClient.post<{ analisis: string }>(
        `/api/qa/executions/${execution.id}/ia/analizar`
      )
      setAnalisis(r.data.analisis)
    } catch {
      setAnalisis('Error al conectar con la IA. Verificá que Ollama esté corriendo.')
    } finally {
      setLoadingAnalisis(false)
    }
  }

  const handleChat = async () => {
    if (!pregunta.trim()) return
    const p = pregunta.trim()
    setPregunta('')
    setChatMessages(prev => [...prev, { role: 'user', text: p }])
    setLoadingChat(true)
    try {
      const r = await apiClient.post<{ respuesta: string }>(
        `/api/qa/executions/${execution.id}/ia/chat`,
        { pregunta: p }
      )
      setChatMessages(prev => [...prev, { role: 'ia', text: r.data.respuesta }])
    } catch {
      setChatMessages(prev => [...prev, { role: 'ia', text: 'Error al conectar con la IA.' }])
    } finally {
      setLoadingChat(false)
    }
  }

  // ── Not available ──
  if (status && !status.disponible) {
    return (
      <div style={{ padding: 8 }}>
        <div style={{
          background: '#FEF9C3', border: '1px solid #FDE047',
          padding: '12px 16px', marginBottom: 16,
        }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: '#854D0E', marginBottom: 4 }}>
            ⚠ Ollama no disponible
          </div>
          <div style={{ fontSize: 12, color: '#92400E' }}>{status.error}</div>
        </div>
        <div style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.8 }}>
          <strong>Para activar la IA:</strong><br />
          1. Descargá Ollama: <code style={{ background: '#F3F4F6', padding: '1px 6px' }}>https://ollama.com</code><br />
          2. En una terminal: <code style={{ background: '#F3F4F6', padding: '1px 6px' }}>ollama pull llama3.2</code><br />
          3. Ollama queda corriendo en background automáticamente<br />
          4. Recargá esta pestaña
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Status indicator */}
      {status?.disponible && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          fontSize: 11, color: '#15803D',
          background: '#F0FDF4', border: '1px solid #BBF7D0',
          padding: '6px 12px',
        }}>
          <span style={{ width: 8, height: 8, background: '#15803D', display: 'inline-block' }} />
          IA local activa — Modelo: <strong>{status.modelo}</strong>
        </div>
      )}

      {/* Auto-analysis section */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
            Análisis automático
          </span>
          <button
            onClick={handleAnalizar}
            disabled={loadingAnalisis || !status?.disponible}
            style={{
              padding: '5px 14px', fontSize: 12, fontWeight: 600,
              background: loadingAnalisis ? '#93C5FD' : '#1D4ED8',
              color: '#fff', border: 'none', cursor: loadingAnalisis ? 'not-allowed' : 'pointer',
            }}
          >
            {loadingAnalisis ? '⟳ Analizando...' : '▶ Analizar esta ejecución'}
          </button>
        </div>

        {loadingAnalisis && (
          <div style={{
            background: '#F9FAFB', border: '1px solid #E5E7EB',
            padding: 16, fontSize: 12, color: '#6B7280', fontStyle: 'italic',
          }}>
            La IA está analizando los resultados de la ejecución #{execution.id}...
          </div>
        )}

        {analisis && !loadingAnalisis && (
          <div style={{
            background: '#F9FAFB', border: '1px solid #E5E7EB',
            padding: '14px 16px', fontSize: 13, color: '#374151',
          }}>
            <TypewriterText text={analisis} />
          </div>
        )}
      </div>

      {/* Chat section */}
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 10 }}>
          Preguntas sobre esta ejecución
        </div>

        {/* Chat messages */}
        {chatMessages.length > 0 && (
          <div style={{
            background: '#F9FAFB', border: '1px solid #E5E7EB',
            maxHeight: 260, overflowY: 'auto',
            padding: '8px 12px', marginBottom: 10,
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            {chatMessages.map((m, i) => (
              <div key={i} style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '80%',
              }}>
                <div style={{
                  padding: '8px 12px',
                  background: m.role === 'user' ? '#1D4ED8' : '#fff',
                  color: m.role === 'user' ? '#fff' : '#374151',
                  border: m.role === 'ia' ? '1px solid #E5E7EB' : 'none',
                  fontSize: 12, lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                }}>
                  {m.role === 'ia' ? <TypewriterText text={m.text} /> : m.text}
                </div>
                <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 2, textAlign: m.role === 'user' ? 'right' : 'left' }}>
                  {m.role === 'user' ? 'Vos' : `IA (${status?.modelo})`}
                </div>
              </div>
            ))}
            {loadingChat && (
              <div style={{ alignSelf: 'flex-start' }}>
                <div style={{
                  padding: '8px 12px', background: '#fff',
                  border: '1px solid #E5E7EB', fontSize: 12, color: '#9CA3AF',
                }}>
                  Pensando...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}

        {/* Input */}
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={pregunta}
            onChange={e => setPregunta(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChat() } }}
            placeholder="Ej: ¿Por qué fallaron los tests de bcrypt?"
            disabled={loadingChat || !status?.disponible}
            style={{
              flex: 1, padding: '8px 12px', fontSize: 13,
              border: '1px solid #D1D5DB', outline: 'none',
              background: '#fff',
            }}
          />
          <button
            onClick={handleChat}
            disabled={loadingChat || !pregunta.trim() || !status?.disponible}
            style={{
              padding: '8px 16px', fontSize: 12, fontWeight: 600,
              background: (!pregunta.trim() || loadingChat) ? '#F3F4F6' : '#1D4ED8',
              color: (!pregunta.trim() || loadingChat) ? '#9CA3AF' : '#fff',
              border: '1px solid #E5E7EB', cursor: 'pointer',
            }}
          >
            Enviar
          </button>
        </div>
        <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 4 }}>
          Podés preguntar: ¿Qué falló? ¿Cómo mejorar el rendimiento? ¿Qué significa este error?
        </div>
      </div>
    </div>
  )
}
