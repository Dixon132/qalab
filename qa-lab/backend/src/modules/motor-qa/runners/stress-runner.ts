import { executarCaso, TestCaseDefinition } from './case-runner'
import { loadRunner } from './load-runner'
import motorQaRepository from '../motor-qa.repository'
import motorMetricasService from '../motor-metricas.service'

const STRESS_LEVELS = [10, 25, 50, 100, 200]

/**
 * Stress runner — escalating levels 10→25→50→100→200 users.
 * Requirements: 20.1–20.4
 */
export async function stressRunner(
    executionId: number,
    cases: TestCaseDefinition[]
): Promise<void> {
    motorMetricasService.iniciarCaptura(executionId)
    await motorQaRepository.createLog({ executionId, nivel: 'INFO', mensaje: 'Suite Estrés iniciada — niveles: 10/25/50/100/200' })

    let firstDegradationLevel: number | null = null

    for (const nivel of STRESS_LEVELS) {
        await motorQaRepository.createLog({ executionId, nivel: 'INFO', mensaje: `Estrés nivel ${nivel} usuarios iniciado` })

        // Req 20.3: Continue even if previous level had errors
        let errorCount = 0
        let totalCount = 0

        const tasks = Array.from({ length: nivel }, () =>
            Promise.all(cases.map(async (def) => {
                const t0 = Date.now()
                const result = await executarCaso(def)
                const duracion = Date.now() - t0
                motorMetricasService.registrarRequest(executionId, duracion, result.estado === 'PASSED')
                return { result, duracion }
            }))
        )

        const allResults = await Promise.all(tasks)

        for (const userResults of allResults) {
            for (const { result } of userResults) {
                totalCount++
                if (result.estado === 'FAILED') {
                    errorCount++
                    // Req 20.3: Log all errors
                    await motorQaRepository.createLog({
                        executionId,
                        nivel: 'ERROR',
                        mensaje: `[ESTRÉS][${nivel}u] ${result.codigo}: FAILED — ${result.mensaje ?? ''}`,
                    })
                }
            }
        }

        const errorRate = totalCount > 0 ? (errorCount / totalCount) * 100 : 0

        // Req 20.4: Detect first degradation level (error_rate > 10%)
        if (errorRate > 10 && firstDegradationLevel === null) {
            firstDegradationLevel = nivel
            await motorQaRepository.createLog({
                executionId,
                nivel: 'WARN',
                mensaje: `Primera degradación significativa detectada en nivel ${nivel} usuarios (error_rate=${errorRate.toFixed(1)}%)`,
            })
        }

        await motorQaRepository.createLog({
            executionId,
            nivel: 'INFO',
            mensaje: `Nivel ${nivel}: ${totalCount} requests, error_rate=${errorRate.toFixed(1)}%`,
        })
    }

    // Req 20.4: Record in observaciones
    const observaciones = firstDegradationLevel !== null
        ? `Primera degradación significativa en nivel ${firstDegradationLevel} usuarios`
        : 'No se detectó degradación significativa en ningún nivel'

    await motorQaRepository.updateExecutionStatus(executionId, 'RUNNING', { observaciones })
    await motorQaRepository.createLog({ executionId, nivel: 'INFO', mensaje: `Estrés completado. ${observaciones}` })

    await motorMetricasService.finalizarCaptura(executionId)
}
