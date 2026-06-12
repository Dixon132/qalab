
import { Decimal } from '@prisma/client/runtime/library'

export interface Movimiento {
    tipo_movimiento: string | null
    monto: Decimal | null
}


export function calcularSaldo(
    movimientos: Movimiento[],
    montoTotal: Decimal | null
): Decimal {
    const base = montoTotal ?? new Decimal(0)
    return movimientos.reduce((acc, mov) => {
        const monto = mov.monto ?? new Decimal(0)
        if (mov.tipo_movimiento === 'INGRESO') return acc.minus(monto)
        if (mov.tipo_movimiento === 'EGRESO') return acc.plus(monto)
        return acc
    }, base)
}
