import { performance } from 'perf_hooks'
import prisma from '../../database/prisma.client'
import type { MetricsCaptureState } from '../../types/qa.types'

/**
 * Motor de Métricas — captura RAM y tiempos en tiempo real.
 * CPU se mide como porcentaje aproximado de tiempo activo vs tiempo transcurrido.
 * Requirements: 17.1–17.6
 */

function avg(arr: number[]): number {
    if (arr.length === 0) return 0
    return arr.reduce((a, b) => a + b, 0) / arr.length
}

/** Exported pure function for property-based testing — Req 17.4 */
export function calcularEstadisticas(tiempos: number[]): {
    avg: number
    max: number
    min: number
} {
    if (tiempos.length === 0) return { avg: 0, max: 0, min: 0 }
    return {
        avg: avg(tiempos),
        max: Math.max(...tiempos),
        min: Math.min(...tiempos),
    }
}

export class MotorMetricasService {
    private captures = new Map<number, MetricsCaptureState>()

    /** Req 17.1: Start capture — interval every 500ms */
    iniciarCaptura(executionId: number): void {
        if (this.captures.has(executionId)) return

        const state: MetricsCaptureState = {
            cpuSamples: [],
            ramSamples: [],
            responseTimes: [],
            successCount: 0,
            failCount: 0,
            startCpuUsage: process.cpuUsage(),
            startTime: performance.now(),
            intervalId: setInterval(() => this._capturarMuestra(executionId), 500),
        }
        this.captures.set(executionId, state)
    }

    private _capturarMuestra(executionId: number): void {
        const state = this.captures.get(executionId)
        if (!state) return

        // RAM: heap usado en MB
        const mem = process.memoryUsage()
        state.ramSamples.push(Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100)

        // CPU: porcentaje aproximado basado en cpuUsage acumulado
        // Funciona en Windows y Linux/Mac
        const cpuUsage = process.cpuUsage(state.startCpuUsage)
        const elapsedMs = performance.now() - state.startTime
        // cpuUsage retorna microsegundos; convertir a % de 1 core
        const cpuPercent = elapsedMs > 0
            ? Math.round(((cpuUsage.user + cpuUsage.system) / 1000 / elapsedMs) * 100) / 100
            : 0
        state.cpuSamples.push(cpuPercent)
    }

    /** Req 17.3: Register a request timing */
    registrarRequest(executionId: number, duracion_ms: number, exito: boolean): void {
        const state = this.captures.get(executionId)
        if (!state) return
        state.responseTimes.push(duracion_ms)
        if (exito) state.successCount++
        else state.failCount++
    }

    /** Req 17.2, 17.5: Finalize — calculate stats + INSERT qa_metrics */
    async finalizarCaptura(executionId: number): Promise<void> {
        const state = this.captures.get(executionId)
        if (!state) return

        clearInterval(state.intervalId)
        this.captures.delete(executionId)

        const times = state.responseTimes
        const stats = calcularEstadisticas(times)

        // If no CPU samples collected (very fast execution), take a final sample
        if (state.cpuSamples.length === 0) {
            const cpuUsage = process.cpuUsage(state.startCpuUsage)
            const elapsedMs = performance.now() - state.startTime
            const cpuPercent = elapsedMs > 0
                ? Math.round(((cpuUsage.user + cpuUsage.system) / 1000 / elapsedMs) * 100) / 100
                : 0
            state.cpuSamples.push(cpuPercent)
        }

        if (state.ramSamples.length === 0) {
            const mem = process.memoryUsage()
            state.ramSamples.push(Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100)
        }

        const metricsData = {
            executionId,
            avg_response_time: Math.round(stats.avg * 100) / 100,
            max_response_time: Math.round(stats.max * 100) / 100,
            min_response_time: Math.round(stats.min * 100) / 100,
            avg_cpu: Math.round(avg(state.cpuSamples) * 100) / 100,
            max_cpu: Math.round(Math.max(...state.cpuSamples, 0) * 100) / 100,
            avg_ram: Math.round(avg(state.ramSamples) * 100) / 100,
            max_ram: Math.round(Math.max(...state.ramSamples, 0) * 100) / 100,
            success_count: state.successCount,
            fail_count: state.failCount,
            total_requests: state.successCount + state.failCount,
        }

        try {
            await prisma.qa_metrics.create({ data: metricsData })
        } catch (err) {
            try {
                await prisma.qa_logs.create({
                    data: {
                        executionId,
                        nivel: 'ERROR',
                        mensaje: `Fallo al persistir métricas: ${err instanceof Error ? err.message : String(err)}`,
                    },
                })
            } catch {
                // ignore
            }
        }
    }
}

export default new MotorMetricasService()
