import prisma from '../../database/prisma.client'
import { calcularSaldo } from '../../helpers/saldo-presupuesto'
import { NotFoundError } from '../../middlewares/error.middleware'
import { Decimal } from '@prisma/client/runtime/library'

export class TesoreriaService {
    /**
     * Req 8.8: List presupuestos
     */
    async getPresupuestos() {
        return prisma.presupuestos.findMany({ orderBy: { id_presupuesto: 'asc' } })
    }

    /**
     * Req 8.8: Create presupuesto
     */
    async createPresupuesto(data: {
        nombre_presupuesto: string
        descripcion?: string
        monto_total: number
        fecha_asignacion?: string
        estado?: string
    }) {
        return prisma.presupuestos.create({
            data: {
                nombre_presupuesto: data.nombre_presupuesto,
                descripcion: data.descripcion,
                monto_total: data.monto_total,
                fecha_asignacion: data.fecha_asignacion ? new Date(data.fecha_asignacion) : undefined,
                estado: data.estado ?? 'ACTIVO',
                saldo_restante: data.monto_total, // stored field kept in sync but never used for calculations
            },
        })
    }

    /**
     * Req 8.7: Dynamic saldo calculation — NEVER read stored saldo_restante
     */
    async getMovimientos(presupuestoId: number) {
        const presupuesto = await prisma.presupuestos.findUnique({ where: { id_presupuesto: presupuestoId } })
        if (!presupuesto) throw new NotFoundError('Presupuesto no encontrado')

        const movimientos = await prisma.movimientos_financieros.findMany({
            where: { id_presupuesto: presupuestoId },
            orderBy: { fecha_movimiento: 'desc' },
        })

        // Req 8.7: Calculate dynamically, never use presupuesto.saldo_restante
        const saldo_calculado = calcularSaldo(
            movimientos as { tipo_movimiento: string | null; monto: Decimal | null }[],
            presupuesto.monto_total
        )

        return {
            presupuesto: {
                ...presupuesto,
                saldo_restante: undefined, // explicitly hide stored field
            },
            movimientos,
            saldo_calculado: saldo_calculado.toNumber(),
        }
    }

    /**
     * Req 8.8: Create movimiento manual
     */
    async createMovimiento(data: {
        id_presupuesto: number
        tipo_movimiento: string
        categoria: string
        descripcion?: string
        monto: number
    }) {
        return prisma.movimientos_financieros.create({ data })
    }
}

export default new TesoreriaService()
