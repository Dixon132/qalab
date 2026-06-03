/**
 * Property-based tests for saldo-presupuesto.ts (Property 4)
 *
 * Property 4: Cálculo de saldo es la suma algebraica de movimientos
 *   Validates: Requirements 8.7
 */

import * as fc from 'fast-check'
import { Decimal } from '@prisma/client/runtime/library'
import { calcularSaldo, Movimiento } from '../../src/helpers/saldo-presupuesto'

// Helper: build a Decimal from a plain number
const d = (n: number): Decimal => new Decimal(n)

// ─────────────────────────────────────────────
//  Property 4: Cálculo de saldo es la suma algebraica de movimientos
// ─────────────────────────────────────────────

describe('Property 4 — Cálculo de saldo es la suma algebraica de movimientos (Req 8.7)', () => {

    /**
     * Arbitrary generator for a list of movements with integer centavos
     * to avoid floating-point surprises.
     */
    const montoArb = fc.integer({ min: 1, max: 100_000 })

    const movimientoArb = fc.record({
        tipo_movimiento: fc.constantFrom('INGRESO', 'EGRESO') as fc.Arbitrary<string>,
        monto: montoArb.map(n => d(n)),
    })

    const movimientosArb = fc.array(movimientoArb, { minLength: 0, maxLength: 50 })
    const montoTotalArb = fc.integer({ min: 0, max: 1_000_000 }).map(n => d(n))

    it('Validates: Requirements 8.7 — lista vacía devuelve monto_total sin alteración', () => {
        fc.assert(
            fc.property(montoTotalArb, (montoTotal) => {
                const saldo = calcularSaldo([], montoTotal)
                return saldo.equals(montoTotal)
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 8.7 — montoTotal null equivale a base 0', () => {
        fc.assert(
            fc.property(movimientosArb, (movimientos) => {
                const saldoConNull = calcularSaldo(movimientos, null)
                const saldoConCero = calcularSaldo(movimientos, d(0))
                return saldoConNull.equals(saldoConCero)
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 8.7 — saldo = monto_total + SUM(INGRESOS) - SUM(EGRESOS)', () => {
        fc.assert(
            fc.property(movimientosArb, montoTotalArb, (movimientos, montoTotal) => {
                const saldo = calcularSaldo(movimientos, montoTotal)

                // Manual algebraic sum
                let sumIngresos = d(0)
                let sumEgresos = d(0)
                for (const mov of movimientos) {
                    const monto = mov.monto ?? d(0)
                    if (mov.tipo_movimiento === 'INGRESO') sumIngresos = sumIngresos.plus(monto)
                    if (mov.tipo_movimiento === 'EGRESO') sumEgresos = sumEgresos.plus(monto)
                }
                const expected = montoTotal.plus(sumIngresos).minus(sumEgresos)
                return saldo.equals(expected)
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 8.7 — movimientos con tipo desconocido no afectan el saldo', () => {
        fc.assert(
            fc.property(
                montoTotalArb,
                fc.array(
                    fc.record({
                        tipo_movimiento: fc.string().filter(s => s !== 'INGRESO' && s !== 'EGRESO'),
                        monto: montoArb.map(n => d(n)),
                    }),
                    { minLength: 1, maxLength: 10 }
                ),
                (montoTotal, movimientosDesconocidos) => {
                    const saldo = calcularSaldo(movimientosDesconocidos, montoTotal)
                    return saldo.equals(montoTotal)
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 8.7 — movimientos con monto null se tratan como 0', () => {
        fc.assert(
            fc.property(montoTotalArb, montoArb, (montoTotal, n) => {
                const movConNull: Movimiento[] = [{ tipo_movimiento: 'INGRESO', monto: null }]
                const movConCero: Movimiento[] = [{ tipo_movimiento: 'INGRESO', monto: d(0) }]
                const saldoConNull = calcularSaldo(movConNull, montoTotal)
                const saldoConCero = calcularSaldo(movConCero, montoTotal)
                return saldoConNull.equals(saldoConCero)
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 8.7 — solo INGRESOS incrementan el saldo respecto al monto_total', () => {
        fc.assert(
            fc.property(
                montoTotalArb,
                fc.array(montoArb, { minLength: 1, maxLength: 20 }),
                (montoTotal, montos) => {
                    const movimientos: Movimiento[] = montos.map(n => ({ tipo_movimiento: 'INGRESO', monto: d(n) }))
                    const saldo = calcularSaldo(movimientos, montoTotal)
                    return saldo.greaterThanOrEqualTo(montoTotal)
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 8.7 — solo EGRESOS decrementan el saldo respecto al monto_total', () => {
        fc.assert(
            fc.property(
                montoTotalArb,
                fc.array(montoArb, { minLength: 1, maxLength: 20 }),
                (montoTotal, montos) => {
                    const movimientos: Movimiento[] = montos.map(n => ({ tipo_movimiento: 'EGRESO', monto: d(n) }))
                    const saldo = calcularSaldo(movimientos, montoTotal)
                    return saldo.lessThanOrEqualTo(montoTotal)
                }
            ),
            { numRuns: 100 }
        )
    })
})
