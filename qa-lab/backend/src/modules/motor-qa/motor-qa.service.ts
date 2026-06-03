import motorQaRepository from './motor-qa.repository'
import { executarCaso, UNIT_TEST_CASES } from './runners/case-runner'
import { suiteRunner } from './runners/suite-runner'
import type { QaEstadoEjecucion } from '../../types/qa.types'
import { NotFoundError } from '../../middlewares/error.middleware'

/**
 * IMotorQA implementation
 * Requirements: 15.3, 15.4, 16.1–16.7
 */
export class MotorQaService {
    /**
     * Req 16.1-16.2: Create PENDING execution, run async, return executionId
     */
    async iniciarEjecucion(suiteIds: number[], usuario: string): Promise<{ executionId: number }> {
        const execution = await motorQaRepository.createExecution({ usuario, estado: 'PENDING' })
        const executionId = execution.id

        // Fire and forget — Req 16.2: update to RUNNING when cases start
        setImmediate(() => {
            suiteRunner(executionId, suiteIds).catch((err) => {
                console.error(`[MOTOR-QA] Unhandled error in execution ${executionId}:`, err)
            })
        })

        return { executionId }
    }

    /**
     * Req 16.5: Cancel RUNNING → CANCELLED
     */
    async cancelarEjecucion(executionId: number): Promise<void> {
        const exec = await motorQaRepository.findExecutionById(executionId)
        if (!exec) throw new NotFoundError('Ejecución no encontrada')
        if (exec.estado !== 'RUNNING' && exec.estado !== 'PENDING') {
            throw new Error(`No se puede cancelar una ejecución en estado ${exec.estado}`)
        }
        await motorQaRepository.updateExecutionStatus(executionId, 'CANCELLED', { fecha_fin: new Date() })
    }

    /**
     * Req 16.1: Get execution state
     */
    async getEstadoEjecucion(executionId: number) {
        const exec = await motorQaRepository.findExecutionById(executionId)
        if (!exec) throw new NotFoundError('Ejecución no encontrada')
        return exec
    }

    /**
     * Req 16.1: Get full history
     */
    async getHistorial() {
        return motorQaRepository.findAllExecutions()
    }

    async getSuites() {
        return motorQaRepository.findAllSuites()
    }
}

export default new MotorQaService()
