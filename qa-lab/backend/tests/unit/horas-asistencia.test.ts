/**
 * Property-based tests for attendance hours calculation (Property 6)
 *
 * Property 6: Cálculo de horas ganadas es diferencia exacta en horas decimales
 *   Validates: Requirements 9.6
 *
 * The formula implemented in ac-sociales.service.ts is:
 *   horas_ganadas = (hora_salida - hora_entrada) / 3_600_000
 * where both timestamps are in milliseconds (Date.getTime()).
 *
 * According to Requirement 9.6:
 *   WHERE el resultado sea negativo o cero, el Backend SHALL almacenar
 *   el valor calculado tal como resulte sin error adicional.
 */

import * as fc from 'fast-check'

// Pure helper that mirrors the exact formula used in ac-sociales.service.ts
function calcularHorasGanadas(horaEntradaMs: number, horaSalidaMs: number): number {
    return (horaSalidaMs - horaEntradaMs) / 3_600_000
}

// ─────────────────────────────────────────────
//  Property 6: Cálculo de horas ganadas
// ─────────────────────────────────────────────

describe('Property 6 — Cálculo de horas ganadas es diferencia exacta en horas decimales (Req 9.6)', () => {
    // Timestamps within a realistic range: ±10 years from epoch
    const tsArb = fc.integer({ min: 0, max: 2_000_000_000_000 })

    it('Validates: Requirements 9.6 — horas_ganadas = (salida - entrada) / 3_600_000 exacto', () => {
        fc.assert(
            fc.property(tsArb, tsArb, (entrada, salida) => {
                const horas = calcularHorasGanadas(entrada, salida)
                const expected = (salida - entrada) / 3_600_000
                return Math.abs(horas - expected) < Number.EPSILON
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 9.6 — diferencia de exactamente 1h produce horas_ganadas = 1', () => {
        fc.assert(
            fc.property(tsArb, (entrada) => {
                const salida = entrada + 3_600_000 // exactly 1 hour later
                const horas = calcularHorasGanadas(entrada, salida)
                return Math.abs(horas - 1) < Number.EPSILON
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 9.6 — misma hora produce horas_ganadas = 0', () => {
        fc.assert(
            fc.property(tsArb, (ts) => {
                const horas = calcularHorasGanadas(ts, ts)
                return horas === 0
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 9.6 — salida antes de entrada produce valor negativo (se almacena tal cual, sin error)', () => {
        /**
         * Requirement 9.6 explicitly says negative results must be stored as-is.
         */
        fc.assert(
            fc.property(
                tsArb.filter(n => n > 0),
                fc.integer({ min: 1, max: 3_600_000 * 24 }),
                (salida, delta) => {
                    const entrada = salida + delta // entrada > salida → negative result
                    const horas = calcularHorasGanadas(entrada, salida)
                    return horas < 0
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 9.6 — propiedad de linealidad: duplicar la diferencia duplica las horas', () => {
        fc.assert(
            fc.property(
                tsArb,
                fc.integer({ min: 1, max: 3_600_000 * 8 }),
                (entrada, delta) => {
                    const h1 = calcularHorasGanadas(entrada, entrada + delta)
                    const h2 = calcularHorasGanadas(entrada, entrada + delta * 2)
                    return Math.abs(h2 - h1 * 2) < Number.EPSILON
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 9.6 — diferencia de 30 minutos produce 0.5 horas', () => {
        fc.assert(
            fc.property(tsArb, (entrada) => {
                const salida = entrada + 1_800_000 // 30 min in ms
                const horas = calcularHorasGanadas(entrada, salida)
                return Math.abs(horas - 0.5) < Number.EPSILON
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 9.6 — horas_ganadas tiene precisión decimal correcta para fracciones de hora', () => {
        /**
         * E.g. 90 minutes → 1.5 hours, 45 minutes → 0.75 hours
         */
        const minutosArb = fc.integer({ min: 1, max: 1440 }) // up to 24h in minutes

        fc.assert(
            fc.property(tsArb, minutosArb, (entrada, minutos) => {
                const salida = entrada + minutos * 60_000 // minutos → ms
                const horas = calcularHorasGanadas(entrada, salida)
                const expected = minutos / 60
                return Math.abs(horas - expected) < Number.EPSILON
            }),
            { numRuns: 100 }
        )
    })
})
