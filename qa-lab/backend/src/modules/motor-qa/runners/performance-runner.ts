import { executarCaso, TestCaseDefinition } from './case-runner'
import motorQaRepository from '../motor-qa.repository'
import motorMetricasService from '../motor-metricas.service'
import { calcularEstadisticas } from '../motor-metricas.service'

/**
 * Rendimiento runner — sequential execution measuring individual timings.
 * Requirements: 18.1–18.4
 */
export async function performanceRunner(
    executionId: number,
    cases: TestCaseDefinition[]
): Promise<void> {
    motorMetricasService.iniciarCaptura(executionId)
    await motorQaRepository.createLog({ executionId, nivel: 'INFO', mensaje: 'Suite Rendimiento iniciada (modo secuencial)' })

    const allTimes: number[] = []
    let anyFailed = false

    for (const def of cases) {
        const t0 = Date.now()
        const result = await executarCaso(def)
        const duracion = Date.now() - t0
        allTimes.push(duracion)

        const exito = result.estado === 'PASSED'
        if (!exito) anyFailed = true
        motorMetricasService.registrarRequest(executionId, duracion, exito)

        const dbCase = await findDbCase(def.codigo)
        if (dbCase) {
            await motorQaRepository.createExecutionDetail({
                executionId,
                testCaseId: dbCase.id,
                estado: result.estado,
                mensaje: result.mensaje,
                duracion_ms: duracion,
            })
        }

        await motorQaRepository.createLog({
            executionId,
            nivel: exito ? 'INFO' : 'WARN',
            mensaje: `[RENDIMIENTO] ${def.codigo}: ${duracion}ms — ${result.estado}`,
        })
    }

    const stats = calcularEstadisticas(allTimes)
    await motorQaRepository.createLog({
        executionId,
        nivel: 'INFO',
        mensaje: `Rendimiento completado — avg:${stats.avg.toFixed(0)}ms max:${stats.max}ms min:${stats.min}ms`,
    })

    await motorMetricasService.finalizarCaptura(executionId)
}

async function findDbCase(codigo: string) {
    const suites = await motorQaRepository.findAllSuites()
    for (const s of suites) {
        const tc = (s.test_cases ?? []).find(c => c.codigo === codigo)
        if (tc) return tc
    }
    return null
}
