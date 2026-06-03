import prisma from '../../database/prisma.client'
import { ConflictError, NotFoundError } from '../../middlewares/error.middleware'

export interface RegistrarPagoDto {
    concepto: string
    fecha_pago: string
    monto: number
}

export class PagosService {
    /**
     * Req 8.1: Atomic transaction — pagos_colegiados + origen_movimiento + movimientos_financieros
     * Req 8.2: Rollback on any failure → 500
     */
    async registrarPago(colegiadoId: number, dto: RegistrarPagoDto, userId: number) {
        const result = await prisma.$transaction(async (tx) => {
            // INSERT pagos_colegiados
            const pago = await tx.pagos_colegiados.create({
                data: {
                    id_colegiado: colegiadoId,
                    concepto: dto.concepto,
                    fecha_pago: new Date(dto.fecha_pago),
                    monto: dto.monto,
                    estado_pago: 'REALIZADO',
                },
            })

            // INSERT origen_movimiento
            const origen = await tx.origen_movimiento.create({
                data: {
                    tipo_origen: 'COLEGIATURA',
                    id_pago_colegiado: pago.id_pago,
                    monto: dto.monto,
                },
            })

            // INSERT movimientos_financieros
            const movimiento = await tx.movimientos_financieros.create({
                data: {
                    id_presupuesto: 1,
                    tipo_movimiento: 'INGRESO',
                    categoria: 'Colegiatura',
                    descripcion: dto.concepto,
                    monto: dto.monto,
                    id_origen: origen.id_origen,
                },
            })

            return { pago, origen, movimiento }
        })

        // Audit — outside transaction so it doesn't roll back with it
        await prisma.auditoria.create({
            data: {
                id_usuario: userId,
                accion: 'CREÓ',
                modulo: 'Pagos',
                descripcion: `Se registró pago de colegiatura por ${dto.monto} para el colegiado ${colegiadoId}`,
            },
        })

        return result
    }

    /**
     * Req 8.3: Anular pago — 409 if already ANULADO
     * Req 8.5: Atomic — change estado + INSERT EGRESO, preserve INGRESO original
     */
    async anularPago(pagoId: number, userId: number) {
        const pago = await prisma.pagos_colegiados.findUnique({ where: { id_pago: pagoId } })
        if (!pago) throw new NotFoundError('Pago no encontrado')

        // Req 8.4
        if (pago.estado_pago === 'ANULADO') throw new ConflictError('Ya fue anulado')

        const result = await prisma.$transaction(async (tx) => {
            // Update estado
            const updated = await tx.pagos_colegiados.update({
                where: { id_pago: pagoId },
                data: { estado_pago: 'ANULADO' },
            })

            // INSERT origen_movimiento for the reversal
            const origen = await tx.origen_movimiento.create({
                data: {
                    tipo_origen: 'ANULACION_COLEGIATURA',
                    id_pago_colegiado: pagoId,
                    monto: pago.monto ?? 0,
                },
            })

            // INSERT EGRESO — Req 8.5: INGRESO original is NOT removed
            const movimiento = await tx.movimientos_financieros.create({
                data: {
                    id_presupuesto: 1,
                    tipo_movimiento: 'EGRESO',
                    categoria: 'Anulación de Colegiatura',
                    descripcion: `Anulación del pago ${pagoId}`,
                    monto: pago.monto ?? 0,
                    id_origen: origen.id_origen,
                },
            })

            return { pago: updated, movimiento }
        })

        await prisma.auditoria.create({
            data: {
                id_usuario: userId,
                accion: 'ANULÓ',
                modulo: 'Pagos',
                descripcion: `Se anuló el pago ${pagoId}`,
            },
        })

        return result
    }
}

export default new PagosService()
