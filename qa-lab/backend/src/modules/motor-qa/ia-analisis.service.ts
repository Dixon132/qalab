import https from 'https'

/**
 * Servicio de análisis IA usando OpenAI (gpt-4o-mini).
 * Requiere OPENAI_API_KEY en el archivo .env
 */

const OPENAI_MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini'
const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? ''

/** Sends messages to OpenAI Chat Completions and returns the response text */
async function llamarOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            model: OPENAI_MODEL,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
            ],
            temperature: 0.3,
            max_tokens: 600,
        })

        const req = https.request(
            {
                hostname: 'api.openai.com',
                port: 443,
                path: '/v1/chat/completions',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    'Content-Length': Buffer.byteLength(body),
                },
            },
            (res) => {
                let data = ''
                res.on('data', chunk => (data += chunk))
                res.on('end', () => {
                    try {
                        const json = JSON.parse(data)
                        if (json.error) {
                            reject(new Error(`OpenAI error: ${json.error.message}`))
                            return
                        }
                        resolve(json.choices?.[0]?.message?.content ?? 'Sin respuesta del modelo')
                    } catch {
                        reject(new Error('Respuesta inválida de OpenAI'))
                    }
                })
            }
        )
        req.on('error', reject)
        req.setTimeout(60000, () => { req.destroy(); reject(new Error('Timeout: OpenAI tardó más de 60s')) })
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
    const userPrompt = `Aquí están los resultados de una ejecución de pruebas QA:

${contexto}

Por favor proporciona:
1. Un resumen ejecutivo de qué pasó
2. Si hay fallos, qué los causó y qué revisar
3. Una evaluación del rendimiento (tiempos, CPU, RAM)
4. Conclusión general (¿el sistema está saludable?)`

    return llamarOpenAI(buildSystemPrompt(), userPrompt)
}

/** Answers a specific question about an execution */
export async function preguntarSobreEjecucion(
    ctx: ContextoEjecucion,
    pregunta: string
): Promise<string> {
    const contexto = buildContexto(ctx)
    const userPrompt = `Contexto de la ejecución de pruebas:

${contexto}

Pregunta del usuario: ${pregunta}

Responde basándote únicamente en los datos de la ejecución proporcionados.`

    return llamarOpenAI(buildSystemPrompt(), userPrompt)
}

/** Checks if OpenAI API is configured and reachable */
export async function verificarOpenAI(): Promise<{ disponible: boolean; modelo: string; error?: string }> {
    if (!OPENAI_API_KEY || OPENAI_API_KEY === 'your-openai-api-key-here') {
        return {
            disponible: false,
            modelo: OPENAI_MODEL,
            error: 'OPENAI_API_KEY no configurada. Agregala en el archivo .env'
        }
    }

    // Quick connectivity check — list models endpoint
    try {
        const ok = await new Promise<boolean>((resolve) => {
            const req = https.request(
                {
                    hostname: 'api.openai.com',
                    port: 443,
                    path: '/v1/models',
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${OPENAI_API_KEY}` },
                },
                res => {
                    let d = ''
                    res.on('data', c => d += c)
                    res.on('end', () => {
                        try {
                            const json = JSON.parse(d)
                            resolve(!json.error)
                        } catch {
                            resolve(false)
                        }
                    })
                }
            )
            req.on('error', () => resolve(false))
            req.setTimeout(5000, () => { req.destroy(); resolve(false) })
            req.end()
        })

        if (ok) {
            return { disponible: true, modelo: OPENAI_MODEL }
        } else {
            return { disponible: false, modelo: OPENAI_MODEL, error: 'API Key inválida o sin acceso a OpenAI' }
        }
    } catch {
        return { disponible: false, modelo: OPENAI_MODEL, error: 'No se pudo conectar con api.openai.com' }
    }
}
