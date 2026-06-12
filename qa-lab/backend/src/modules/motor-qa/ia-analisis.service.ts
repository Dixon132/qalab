import http from 'http'

/**
 * Servicio de análisis IA usando Ollama (modelo local).
 * Ollama debe estar corriendo en http://localhost:11434
 * Instalar: https://ollama.com → ollama pull llama3.2 (o mistral)
 */

const OLLAMA_HOST = 'localhost'
const OLLAMA_PORT = 11434
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'mistral'

/** Sends a prompt to Ollama and returns the response text */
async function llamarOllama(prompt: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            model: OLLAMA_MODEL,
            prompt,
            stream: false,
            options: { temperature: 0.3, num_predict: 512 },
        })

        const req = http.request(
            {
                hostname: OLLAMA_HOST,
                port: OLLAMA_PORT,
                path: '/api/generate',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(body),
                },
            },
            (res) => {
                let data = ''
                res.on('data', chunk => (data += chunk))
                res.on('end', () => {
                    try {
                        const json = JSON.parse(data)
                        resolve(json.response ?? 'Sin respuesta del modelo')
                    } catch {
                        reject(new Error('Respuesta inválida de Ollama'))
                    }
                })
            }
        )
        req.on('error', reject)
        req.setTimeout(120000, () => { req.destroy(); reject(new Error('Timeout: Ollama tardó más de 30s')) })
        req.write(body)
        req.end()
    })
}

export interface ContextoEjecucion {
    executionId: number
    estado: string
    duracion_ms: number | null
    observaciones: string | null
    casos: { codigo: string; nombre: string; estado: string; mensaje: string | null }[]
    metricas: {
        avg_response_time: number | null
        max_response_time: number | null
        avg_cpu: number | null
        avg_ram: number | null
        success_count: number
        fail_count: number
    } | null
    logs: { nivel: string; mensaje: string }[]
}

function buildSystemPrompt(): string {
    return `Eres un asistente experto en QA (Quality Assurance) para el sistema CDPLP.
Analizas resultados de pruebas automatizadas y das respuestas claras, concisas y útiles en español.
Cuando hay errores, explicas qué pudo haber fallado y qué se puede revisar.
Sé directo, usa listas cuando sea útil, máximo 300 palabras por respuesta.`
}

function buildContexto(ctx: ContextoEjecucion): string {
    const casosResumen = ctx.casos.map(c =>
        `- [${c.estado}] ${c.codigo}: ${c.nombre}${c.mensaje ? ` (${c.mensaje})` : ''}`
    ).join('\n')

    const logsErrores = ctx.logs
        .filter(l => l.nivel === 'ERROR' || l.nivel === 'WARN')
        .slice(0, 10)
        .map(l => `[${l.nivel}] ${l.mensaje}`)
        .join('\n') || 'Sin errores en logs'

    return `
EJECUCIÓN #${ctx.executionId}
Estado: ${ctx.estado}
Duración: ${ctx.duracion_ms != null ? `${(ctx.duracion_ms / 1000).toFixed(1)}s` : 'N/A'}
Suites: ${ctx.observaciones ?? 'No especificadas'}

RESULTADOS: ${ctx.casos.filter(c => c.estado === 'PASSED').length} aprobados / ${ctx.casos.filter(c => c.estado === 'FAILED').length} fallidos de ${ctx.casos.length} total

CASOS:
${casosResumen || 'Sin casos registrados'}

MÉTRICAS:
- Tiempo promedio: ${ctx.metricas?.avg_response_time?.toFixed(1) ?? 'N/A'} ms
- Tiempo máximo: ${ctx.metricas?.max_response_time?.toFixed(1) ?? 'N/A'} ms
- CPU promedio: ${ctx.metricas?.avg_cpu?.toFixed(1) ?? 'N/A'}%
- RAM promedio: ${ctx.metricas?.avg_ram?.toFixed(1) ?? 'N/A'} MB

LOGS CON ERRORES:
${logsErrores}
`.trim()
}

/** Generates an automatic analysis of the execution */
export async function analizarEjecucion(ctx: ContextoEjecucion): Promise<string> {
    const contexto = buildContexto(ctx)
    const prompt = `${buildSystemPrompt()}

Aquí están los resultados de una ejecución de pruebas QA:

${contexto}

Por favor proporciona:
1. Un resumen ejecutivo de qué pasó
2. Si hay fallos, qué los causó y qué revisar
3. Una evaluación del rendimiento (tiempos, CPU, RAM)
4. Conclusión general (¿el sistema está saludable?)
`
    return llamarOllama(prompt)
}

/** Answers a specific question about an execution */
export async function preguntarSobreEjecucion(
    ctx: ContextoEjecucion,
    pregunta: string
): Promise<string> {
    const contexto = buildContexto(ctx)
    const prompt = `${buildSystemPrompt()}

Contexto de la ejecución de pruebas:

${contexto}

Pregunta del usuario: ${pregunta}

Responde basándote únicamente en los datos de la ejecución proporcionados.`

    return llamarOllama(prompt)
}

/** Checks if Ollama is available */
export async function verificarOllama(): Promise<{ disponible: boolean; modelo: string; error?: string }> {
    try {
        const response = await new Promise<string>((resolve, reject) => {
            const req = http.request(
                { hostname: OLLAMA_HOST, port: OLLAMA_PORT, path: '/api/tags', method: 'GET' },
                res => {
                    let d = ''
                    res.on('data', c => d += c)
                    res.on('end', () => resolve(d))
                }
            )
            req.on('error', reject)
            req.setTimeout(3000, () => { req.destroy(); reject(new Error('timeout')) })
            req.end()
        })
        const json = JSON.parse(response)
        const modelos = (json.models ?? []).map((m: { name: string }) => m.name)
        return { disponible: true, modelo: OLLAMA_MODEL, error: modelos.length === 0 ? `No hay modelos instalados. Ejecuta: ollama pull ${OLLAMA_MODEL}` : undefined }
    } catch {
        return { disponible: false, modelo: OLLAMA_MODEL, error: `Ollama no está corriendo. Instalá desde https://ollama.com y ejecuta: ollama pull ${OLLAMA_MODEL}` }
    }
}
