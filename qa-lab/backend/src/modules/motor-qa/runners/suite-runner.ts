import motorQaRepository from '../motor-qa.repository'
import motorMetricasService from '../motor-metricas.service'
import { executarCaso, UNIT_TEST_CASES, TestCaseDefinition } from './case-runner'
import { INTEGRATION_TEST_CASES } from './integration-cases'
import { SYSTEM_TEST_CASES, SMOKE_TEST_CASES } from './system-cases'
import type { QaEstadoEjecucion } from '../../../types/qa.types'

const NON_FUNCTIONAL = ['Rendimiento', 'Carga', 'Estrés']

/**
 * Suite runner — orchestrates execution of all test cases for given suiteIds.
 *
 * Logic:
 * - Functional suites (Unitarias, Integración, Sistema, Smoke) execute their cases normally.
 * - Non-functional suites (Rendimiento, Carga, Estrés) do NOT re-execute cases.
 *   Instead they log a summary entry stating which functional suites were measured
 *   and their results get reflected in the metrics captured during the functional run.
 *
 * Requirements: 16.1–16.7, 15.3, 17.1–17.6
 */
export async function suiteRunner(executionId: number, suiteIds: number[]): Promise<void> {
    await motorQaRepository.updateExecutionStatus(executionId, 'RUNNING')
    await motorQaRepository.createLog({
        executionId, nivel: 'INFO',
        mensaje: `Ejecución ${executionId} iniciada — suites: ${suiteIds.join(', ')}`,
    })

    motorMetricasService.iniciarCaptura(executionId)

    const inicio = Date.now()
    let anyFailed = false
    let totalPassed = 0
    let totalFailed = 0

    try {
        const allSuites = await motorQaRepository.findAllSuites()
        const selectedSuites = allSuites.filter(s => suiteIds.includes(s.id))

        const functionalSuites = selectedSuites.filter(s => !NON_FUNCTIONAL.includes(s.nombre))
        const nonFunctionalSuites = selectedSuites.filter(s => NON_FUNCTIONAL.includes(s.nombre))

        // Save suite names in observaciones so historial can display them
        const suiteSummary = [
            functionalSuites.length > 0
                ? `Funcionales: ${functionalSuites.map(s => s.nombre).join(', ')}`
                : null,
            nonFunctionalSuites.length > 0
                ? `No funcionales: ${nonFunctionalSuites.map(s => s.nombre).join(', ')}`
                : null,
        ].filter(Boolean).join(' | ')

        await motorQaRepository.updateExecutionStatus(executionId, 'RUNNING', {
            observaciones: suiteSummary || 'Sin suites seleccionadas',
        })

        // ── 1. Run functional suites ──────────────────────────────────────────
        for (const suite of functionalSuites) {
            await motorQaRepository.createLog({
                executionId, nivel: 'INFO',
                mensaje: `Suite "${suite.nombre}" iniciada`,
            })

            const definitions = resolveDefinitions(suite.nombre)

            for (const def of definitions) {
                const t0 = Date.now()
                const result = await executarCaso(def)
                const duracion = Math.max(result.duracion_ms ?? 0, Date.now() - t0)
                const estado = result.estado

                if (estado === 'FAILED') { anyFailed = true; totalFailed++ }
                else totalPassed++

                motorMetricasService.registrarRequest(executionId, duracion, estado === 'PASSED')

                const dbCase = (suite.test_cases ?? []).find(tc => tc.codigo === def.codigo)
                if (dbCase) {
                    await motorQaRepository.createExecutionDetail({
                        executionId, testCaseId: dbCase.id, estado,
                        mensaje: result.mensaje ?? '', duracion_ms: duracion,
                    })
                }

                await motorQaRepository.createLog({
                    executionId,
                    nivel: estado === 'PASSED' ? 'INFO' : 'ERROR',
                    mensaje: `[${def.codigo}] ${def.nombre}: ${estado} (${duracion}ms)${result.mensaje ? ' — ' + result.mensaje : ''}`,
                })
            }

            await motorQaRepository.createLog({
                executionId, nivel: 'INFO',
                mensaje: `Suite "${suite.nombre}" finalizada`,
            })
        }

        // ── 2. Non-functional suites: log summary only, no re-execution ───────
        if (nonFunctionalSuites.length > 0) {
            const functionalNames = functionalSuites.map(s => s.nombre).join(', ') || 'ninguna'
            for (const suite of nonFunctionalSuites) {
                await motorQaRepository.createLog({
                    executionId, nivel: 'INFO',
                    mensaje: `Suite "${suite.nombre}": análisis de rendimiento sobre ${totalPassed + totalFailed} casos ejecutados (${functionalNames}). Aprobados: ${totalPassed}, Fallidos: ${totalFailed}. Ver tab Métricas para CPU/RAM/tiempos.`,
                })
            }
        }

        const duracion_ms = Date.now() - inicio
        const estadoFinal: QaEstadoEjecucion = anyFailed ? 'FAILED' : 'PASSED'

        await motorQaRepository.updateExecutionStatus(executionId, estadoFinal, {
            fecha_fin: new Date(), duracion_ms,
        })

        await motorQaRepository.createLog({
            executionId, nivel: 'INFO',
            mensaje: `Ejecución finalizada: ${estadoFinal} en ${duracion_ms}ms`,
        })
    } catch (err) {
        await motorQaRepository.updateExecutionStatus(executionId, 'FAILED', {
            fecha_fin: new Date(),
            duracion_ms: Date.now() - inicio,
            observaciones: err instanceof Error ? err.message : 'Error desconocido',
        })
        await motorQaRepository.createLog({
            executionId, nivel: 'ERROR',
            mensaje: `Error fatal: ${err instanceof Error ? err.message : String(err)}`,
        })
    } finally {
        await motorMetricasService.finalizarCaptura(executionId)
    }
}

function resolveDefinitions(suiteNombre: string): TestCaseDefinition[] {
    switch (suiteNombre) {
        case 'Unitarias': return UNIT_TEST_CASES
        case 'Integración': return INTEGRATION_TEST_CASES
        case 'Sistema': return SYSTEM_TEST_CASES
        case 'Smoke': return SMOKE_TEST_CASES
        default: return []
    }
}
