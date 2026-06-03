/**
 * Property-based tests for metrics statistics calculation (Property 8)
 *
 * Property 8: Cálculo de estadísticas avg/max/min es matemáticamente correcto
 *   Validates: Requirements 17.4, 18.2, 19.3
 *
 * Tests the exported pure function `calcularEstadisticas` from motor-metricas.service.ts.
 * Implementation:
 *   - Empty array → { avg: 0, max: 0, min: 0 }
 *   - Otherwise: avg = sum/length, max = Math.max(...tiempos), min = Math.min(...tiempos)
 */

import * as fc from 'fast-check'
import { calcularEstadisticas } from '../../src/modules/motor-qa/motor-metricas.service'

/** Arbitrary: non-empty array of finite, non-NaN floats in [0, 100_000] */
const tiemposArb = fc.array(
    fc.float({ min: 0, max: 100_000, noNaN: true, noDefaultInfinity: true }),
    { minLength: 1, maxLength: 100 }
)

// ─────────────────────────────────────────────
//  Property 8: avg/max/min estadísticas correctas
// ─────────────────────────────────────────────

describe('Property 8 — Cálculo de estadísticas avg/max/min es matemáticamente correcto (Req 17.4, 18.2, 19.3)', () => {

    /**
     * Property 8a: Array vacío → { avg: 0, max: 0, min: 0 }
     * Validates: Requirements 17.4
     */
    it('Validates: Requirements 17.4 — array vacío retorna {avg:0, max:0, min:0}', () => {
        const result = calcularEstadisticas([])
        expect(result).toEqual({ avg: 0, max: 0, min: 0 })
    })

    /**
     * Property 8b: avg = sum / length (dentro de tolerancia de punto flotante)
     * Validates: Requirements 17.4
     */
    it('Validates: Requirements 17.4 — avg es exactamente la suma dividida por la cantidad de elementos', () => {
        fc.assert(
            fc.property(tiemposArb, (tiempos) => {
                const { avg } = calcularEstadisticas(tiempos)
                const expectedAvg = tiempos.reduce((a, b) => a + b, 0) / tiempos.length
                // Floating-point tolerance: relative error < 1e-9 or absolute < 1e-6
                const diff = Math.abs(avg - expectedAvg)
                const tolerance = Math.max(1e-6, Math.abs(expectedAvg) * 1e-9)
                return diff <= tolerance
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Property 8c: max es el elemento máximo del array
     * Validates: Requirements 17.4, 18.2
     */
    it('Validates: Requirements 17.4, 18.2 — max es el elemento máximo del array', () => {
        fc.assert(
            fc.property(tiemposArb, (tiempos) => {
                const { max } = calcularEstadisticas(tiempos)
                const expectedMax = Math.max(...tiempos)
                return max === expectedMax
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Property 8d: min es el elemento mínimo del array
     * Validates: Requirements 17.4, 19.3
     */
    it('Validates: Requirements 17.4, 19.3 — min es el elemento mínimo del array', () => {
        fc.assert(
            fc.property(tiemposArb, (tiempos) => {
                const { min } = calcularEstadisticas(tiempos)
                const expectedMin = Math.min(...tiempos)
                return min === expectedMin
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Property 8e: min ≤ avg ≤ max para arrays no vacíos
     * Validates: Requirements 17.4, 18.2, 19.3
     */
    it('Validates: Requirements 17.4, 18.2, 19.3 — min ≤ avg ≤ max para cualquier array no vacío', () => {
        fc.assert(
            fc.property(tiemposArb, (tiempos) => {
                const { avg, max, min } = calcularEstadisticas(tiempos)
                return min <= avg && avg <= max
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Property 8f: array de un solo elemento → avg = max = min = ese elemento
     * Validates: Requirements 17.4
     */
    it('Validates: Requirements 17.4 — un solo elemento produce avg = max = min = ese elemento', () => {
        fc.assert(
            fc.property(
                fc.float({ min: 0, max: 100_000, noNaN: true, noDefaultInfinity: true }),
                (valor) => {
                    const { avg, max, min } = calcularEstadisticas([valor])
                    return avg === valor && max === valor && min === valor
                }
            ),
            { numRuns: 100 }
        )
    })

    /**
     * Extra: todos los elementos iguales → avg = max = min = ese valor común
     * Validates: Requirements 17.4
     */
    it('Validates: Requirements 17.4 — todos los elementos iguales → avg = max = min = valor común', () => {
        fc.assert(
            fc.property(
                fc.float({ min: 0, max: 100_000, noNaN: true, noDefaultInfinity: true }),
                fc.integer({ min: 1, max: 100 }),
                (valor, n) => {
                    const tiempos = Array(n).fill(valor)
                    const { avg, max, min } = calcularEstadisticas(tiempos)
                    const tolerance = Math.max(1e-6, Math.abs(valor) * 1e-9)
                    return (
                        Math.abs(avg - valor) <= tolerance &&
                        max === valor &&
                        min === valor
                    )
                }
            ),
            { numRuns: 100 }
        )
    })
})
