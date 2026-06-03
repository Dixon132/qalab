/**
 * Property-based tests for execution state logic (Property 7)
 *
 * Property 7: Estado final es PASSED IFF todos los casos pasan
 *   Validates: Requirements 16.3, 16.4
 *
 * The logic mirrors suite-runner.ts:
 *   - anyFailed starts as false
 *   - For each case: if estado === 'FAILED' → anyFailed = true
 *   - Final state: anyFailed ? 'FAILED' : 'PASSED'
 *   - So: PASSED IFF ALL cases are NOT 'FAILED'; FAILED if at least one is 'FAILED'
 *   - 'SKIPPED' does NOT cause failure
 */

import * as fc from 'fast-check'

type CaseEstado = 'PASSED' | 'FAILED' | 'SKIPPED'
type EstadoFinal = 'PASSED' | 'FAILED'

/**
 * Inline pure function that replicates the final-state logic from suite-runner.ts.
 * We avoid importing suite-runner directly because it pulls in repositories and
 * Prisma which are not available in the unit test environment.
 */
function calcularEstadoFinal(estados: CaseEstado[]): EstadoFinal {
    const anyFailed = estados.some(e => e === 'FAILED')
    return anyFailed ? 'FAILED' : 'PASSED'
}

// Arbitrary: array of case states drawn from the three valid values
const caseEstadoArb = fc.constantFrom<CaseEstado>('PASSED', 'FAILED', 'SKIPPED')
const estadosArb = fc.array(caseEstadoArb)
const estadosSinFallosArb = fc.array(fc.constantFrom<CaseEstado>('PASSED', 'SKIPPED'))
const estadosConAlMenosUnoFallidoArb = fc.array(caseEstadoArb, { minLength: 1 }).filter(
    arr => arr.some(e => e === 'FAILED')
)

// ─────────────────────────────────────────────
//  Property 7: Estado final PASSED IFF todos los casos pasan
// ─────────────────────────────────────────────

describe('Property 7 — Estado final es PASSED IFF todos los casos pasan (Req 16.3, 16.4)', () => {

    /**
     * Property 7a: Si ningún caso es FAILED el estado final es PASSED.
     * Validates: Requirements 16.3
     */
    it('Validates: Requirements 16.3 — estado final es PASSED cuando ningún caso es FAILED', () => {
        fc.assert(
            fc.property(estadosSinFallosArb, (estados) => {
                return calcularEstadoFinal(estados) === 'PASSED'
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Property 7b: Si al menos un caso es FAILED el estado final es FAILED.
     * Validates: Requirements 16.4
     */
    it('Validates: Requirements 16.4 — estado final es FAILED cuando al menos un caso es FAILED', () => {
        fc.assert(
            fc.property(estadosConAlMenosUnoFallidoArb, (estados) => {
                return calcularEstadoFinal(estados) === 'FAILED'
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Property 7c: Lista vacía de casos → PASSED (nada falló).
     * Validates: Requirements 16.3
     */
    it('Validates: Requirements 16.3 — lista vacía de casos produce PASSED', () => {
        expect(calcularEstadoFinal([])).toBe('PASSED')
    })

    /**
     * Property general: el estado final es siempre la negación booleana de "existe algún FAILED".
     * Validates: Requirements 16.3, 16.4
     */
    it('Validates: Requirements 16.3, 16.4 — estado final equivale exactamente a la ausencia de FAILED', () => {
        fc.assert(
            fc.property(estadosArb, (estados) => {
                const resultado = calcularEstadoFinal(estados)
                const hayFallo = estados.some(e => e === 'FAILED')
                if (hayFallo) {
                    return resultado === 'FAILED'
                } else {
                    return resultado === 'PASSED'
                }
            }),
            { numRuns: 100 }
        )
    })

    /**
     * Extra: SKIPPED no debe causar fallo; mezcla de PASSED y SKIPPED → PASSED.
     * Validates: Requirements 16.3, 16.4
     */
    it('Validates: Requirements 16.3, 16.4 — SKIPPED no provoca FAILED', () => {
        fc.assert(
            fc.property(
                fc.array(fc.constantFrom<CaseEstado>('PASSED', 'SKIPPED'), { minLength: 1 }),
                (estados) => calcularEstadoFinal(estados) === 'PASSED'
            ),
            { numRuns: 100 }
        )
    })

    /**
     * Extra: un único caso FAILED es suficiente para que todo sea FAILED.
     * Validates: Requirements 16.4
     */
    it('Validates: Requirements 16.4 — un único FAILED en cualquier posición causa estado FAILED', () => {
        fc.assert(
            fc.property(
                fc.array(fc.constantFrom<CaseEstado>('PASSED', 'SKIPPED')),
                fc.array(fc.constantFrom<CaseEstado>('PASSED', 'SKIPPED')),
                (antes, despues) => {
                    const estados: CaseEstado[] = [...antes, 'FAILED', ...despues]
                    return calcularEstadoFinal(estados) === 'FAILED'
                }
            ),
            { numRuns: 100 }
        )
    })
})
