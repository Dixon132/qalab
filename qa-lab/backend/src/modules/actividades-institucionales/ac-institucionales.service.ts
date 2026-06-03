import prisma from '../../database/prisma.client'
import { ForbiddenError, NotFoundError } from '../../middlewares/error.middleware'

const ALLOWED_ROLES = ['SECRETARIO_GENERAL', 'PRESIDENTE']

export class AcInstitucionalesService {
    /** Req 10.1 */
    async create(data: {
        nombre?: string
        descripcion?: string
        tipo?: string
        fecha_programada?: string
        id_responsable?: number
        costo?: number
        estado?: string
    }, callerRol: string) {
        if (!ALLOWED_ROLES.includes(callerRol)) throw new ForbiddenError('Sin permiso para crear actividades institucionales')
        return prisma.actividades_institucionales.create({
            data: {
                nombre: data.nombre,
                descripcion: data.descripcion,
                tipo: data.tipo,
                fecha_programada: data.fecha_programada ? new Date(data.fecha_programada) : undefined,
                id_responsable: data.id_responsable,
                costo: data.costo,
                estado: data.estado ?? 'PROGRAMADA',
            },
        })
    }

    async getById(id: number) {
        const act = await prisma.actividades_institucionales.findUnique({
            where: { id_actividad: id },
            include: { asistencias_actividad: true, colegiados_registrados_actividad_institucional: true },
        })
        if (!act) throw new NotFoundError('Actividad institucional no encontrada')
        return act
    }

    async update(id: number, data: Record<string, unknown>) {
        return prisma.actividades_institucionales.update({ where: { id_actividad: id }, data: data as any })
    }

    /**
     * Req 10.2: Registrar colegiado — atomic transaction if costo > 0
     */
    async registrarColegiado(data: {
        id_actividad: number
        id_colegiado: number
        fecha_registro?: string
        metodo_pago?: string
        id_invitado?: number
    }, userId: number) {
        const actividad = await prisma.actividades_institucionales.findUnique({ where: { id_actividad: data.id_actividad } })
        if (!actividad) throw new NotFoundError('Actividad no encontrada')

        const costo = Number(actividad.costo ?? 0)

        if (costo > 0) {
            // Req 10.2: Atomic transaction
            const result = await prisma.$transaction(async (tx) => {
                const registro = await tx.colegiados_registrados_actividad_institucional.create({
                    data: {
                        id_actividad: data.id_actividad,
                        id_colegiado: data.id_colegiado,
                        fecha_registro: data.fecha_registro ? new Date(data.fecha_registro) : new Date(),
                        estado_registro: 'REGISTRADO',
                        metodo_pago: data.metodo_pago,
                        id_invitado: data.id_invitado,
                    },
                })
                const origen = await tx.origen_movimiento.create({
                    data: {
                        tipo_origen: 'CURSO',
                        id_registro_actividad_institucional: registro.id_registro,
                        monto: costo,
                    },
                })
                await tx.movimientos_financieros.create({
                    data: {
                        id_presupuesto: 1,
                        tipo_movimiento: 'INGRESO',
                        categoria: 'Curso',
                        monto: costo,
                        id_origen: origen.id_origen,
                    },
                })
                return registro
            })

            await prisma.auditoria.create({
                data: {
                    id_usuario: userId,
                    accion: 'CREÓ',
                    modulo: 'Actividades Institucionales',
                    descripcion: `Se registró colegiado ${data.id_colegiado} en actividad ${data.id_actividad}`,
                },
            })

            return result
        }

        // Free activity — no financial transaction
        return prisma.colegiados_registrados_actividad_institucional.create({
            data: {
                id_actividad: data.id_actividad,
                id_colegiado: data.id_colegiado,
                fecha_registro: data.fecha_registro ? new Date(data.fecha_registro) : new Date(),
                estado_registro: 'REGISTRADO',
                metodo_pago: data.metodo_pago,
            },
        })
    }
}

export default new AcInstitucionalesService()
