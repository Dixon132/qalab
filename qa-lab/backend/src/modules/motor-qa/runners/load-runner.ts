import { executarCaso, TestCaseDefinition } from './case-runner'
import motorQaRepository from '../motor-qa.repository'
import motorMetricasService from '../motor-metricas.service'
import prisma from '../../../database/prisma.client'

/**
 * Load runner — concurrent N users with Promise.all.
 * Requirements: 19.1–19.4
 */
export async function loadRunner(
    executionId: number,
    cases: TestCaseDefinition[],
    nUsuarios?: number
): Promise<void> {
    // Req 19.2: Read from qa_settings or use default
    let n = nUsuarios ?? 10
    if (!nUsuarios) {
        const setting = await prisma.qa_settings.findUnique({ where: { clave: 'load_default_users' } })
        if (setting) n = parseInt(setting.valor)
    }

    motorMetricasService.iniciarCaptura(executionId)
    await motorQaRepository.createLog({ executionId, nivel: 'INFO', mensaje: `Suite Carga iniciada — ${n} usuarios simultáneos` })

    // Req 19.1: Promise.all for concurrency
    const tasks = Array.from({ length: n }, () =>
        Promise.all(cases.map(async (def) => {
            const t0 = Date.now()
            const result = await executarCaso(def)
            const duracion = Date.now() - t0
            motorMetricasService.registrarRequest(executionId, duracion, result.estado === 'PASSED')
            return { result, duracion }
        }))
    )

    const allResults = await Promise.all(tasks)

    // Log degradation and errors — Req 19.4
    let errorCount = 0
    let totalCount = 0
    for (const userResults of allResults) {
        for (const { result, duracion } of userResults) {
            totalCount++
            if (result.estado === 'FAILED') {
                errorCount++
                await motorQaRepository.createLog({
                    executionId,
                    nivel: 'WARN',
                    mensaje: `[CARGA] ${result.codigo}: FAILED (${duracion}ms) — ${result.mensaje ?? ''}`,
                })
            }
        }
    }

    const errorRate = totalCount > 0 ? (errorCount / totalCount) * 100 : 0
    await motorQaRepository.createLog({
        executionId,
        nivel: errorRate > 10 ? 'WARN' : 'INFO',
        mensaje: `Carga completada — ${n} usuarios, ${totalCount} requests, error_rate=${errorRate.toFixed(1)}%`,
    })

    await motorMetricasService.finalizarCaptura(executionId)
}
