/**
 * Dynamic budget balance calculation helper.
 * Requirements: 8.7
 *
 * IMPORTANT: This module NEVER reads the stored `saldo_restante` field.
 * The balance is always calculated dynamically from movements.
 */
import { Decimal } from '@prisma/client/runtime/library'

export interface Movimiento {
    tipo_movimiento: string | null
    monto: Decimal | null
}

/**
 * Calculates the current budget balance dynamically.
 * Formula: monto_total - SUM(EGRESOS) + SUM(INGRESOS)
 *
 * @param movimientos - List of financial movements (INGRESO or EGRESO)
 * @param montoTotal - Base budget amount (nullable; defaults to 0 if null)
 * @returns Calculated balance as Decimal
 */
export function calcularSaldo(
    movimientos: Movimiento[],
    montoTotal: Decimal | null
): Decimal {
    const base = montoTotal ?? new Decimal(0)
    return movimientos.reduce((acc, mov) => {
        const monto = mov.monto ?? new Decimal(0)
        if (mov.tipo_movimiento === 'INGRESO') return acc.plus(monto)
        if (mov.tipo_movimiento === 'EGRESO') return acc.minus(monto)
        return acc
    }, base)
}
