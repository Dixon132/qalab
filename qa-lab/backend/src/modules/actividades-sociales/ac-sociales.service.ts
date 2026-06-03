import prisma from '../../database/prisma.client'
import { calcularDistanciaMetros } from '../../helpers/haversine'
import { BadRequestError, ConflictError } from '../../middlewares/error.middleware'
import { Decimal } from '@prisma/client/runtime/library'

export class AcSocialesService {
    /**
     * Req 9.1: Create actividad social with estado=PROGRAMADA
     * NOTE: No authMiddleware applied — CU-06 intentional bug
     */
    async create(data: {
        nombre: string
        descripcion?: string
        ubicacion?: string
        motivo?: string
        tipo?: string
        id_convenio?: number
        fecha_inicio?: string
        fecha_fin?: string
        latitud: number
        longitud: number
        radio_metros?: number
    }) {
        return prisma.actividades_sociales.create({
            data: {
                nombre: data.nombre,
                descripcion: data.descripcion,
                ubicacion: data.ubicacion,
                motivo: data.motivo,
                tipo: data.tipo,
                id_convenio: data.id_convenio,
                fecha_inicio: data.fecha_inicio ? new Date(data.fecha_inicio) : undefined,
                fecha_fin: data.fecha_fin ? new Date(data.fecha_fin) : undefined,
                latitud: data.latitud,
                longitud: data.longitud,
                radio_metros: data.radio_metros ?? 100,
                estado: 'PROGRAMADA',
            },
        })
    }

    /**
     * Req 9.2-9.5: Marcar entrada GPS — Haversine validation
     */
    async marcarEntrada(asignacionId: number, lat: number, lon: number) {
        const asignacion = await prisma.colegiados_asignados_social.findUnique({
            where: { id_asignacion: asignacionId },
            include: { actividades_sociales: true },
        })

        if (!asignacion || !asignacion.actividades_sociales) {
            throw new BadRequestError('Asignación no encontrada')
        }

        const actividad = asignacion.actividades_sociales
        const distancia = calcularDistanciaMetros(
            lat, lon,
            actividad.latitud ?? 0,
            actividad.longitud ?? 0
        )
        const radio = actividad.radio_metros ?? 100

        // Req 9.3: Reject if outside radius
        if (distancia > radio) {
            throw new BadRequestError(`Estás a ${Math.round(distancia)}m, debes estar a menos de ${radio}m`)
        }

        // Req 9.5: Reject duplicate entry today
        const hoy = new Date()
        hoy.setHours(0, 0, 0, 0)
        const existente = await prisma.asistencia_social_diaria.findFirst({
            where: {
                id_asignacion: asignacionId,
                fecha_marcaje: hoy,
            },
        })
        if (existente) throw new ConflictError('Ya existe un marcaje para hoy')

        return prisma.asistencia_social_diaria.create({
            data: {
                id_asignacion: asignacionId,
                fecha_marcaje: hoy,
                hora_entrada: new Date(),
            },
        })
    }

    /**
     * Req 9.6-9.7: Marcar salida — calcular horas_ganadas
     */
    async marcarSalida(asignacionId: number) {
        const hoy = new Date()
        hoy.setHours(0, 0, 0, 0)

        const asistencia = await prisma.asistencia_social_diaria.findFirst({
            where: { id_asignacion: asignacionId, fecha_marcaje: hoy },
        })

        if (!asistencia) throw new BadRequestError('No hay marcaje de entrada para hoy')

        // Req 9.7: Reject duplicate exit
        if (asistencia.hora_salida) throw new ConflictError('El marcaje del día ya está completo')

        const ahora = new Date()
        const horasGanadas = asistencia.hora_entrada
            ? (ahora.getTime() - asistencia.hora_entrada.getTime()) / 3600000
            : 0

        // Req 9.6: Store even if 0 or negative
        const updated = await prisma.asistencia_social_diaria.update({
            where: { id_asistencia_diaria: asistencia.id_asistencia_diaria },
            data: { hora_salida: ahora, horas_ganadas: horasGanadas },
        })

        // Update total_horas in assignment
        const totalActual = (await prisma.colegiados_asignados_social.findUnique({
            where: { id_asignacion: asignacionId },
        }))?.total_horas ?? 0

        await prisma.colegiados_asignados_social.update({
            where: { id_asignacion: asignacionId },
            data: { total_horas: (totalActual + horasGanadas) },
        })

        return updated
    }

    async getConvenios() {
        return prisma.convenio.findMany()
    }

    async createConvenio(data: {
        nombre?: string
        descripcion?: string
        fecha_inicio?: string
        fecha_fin?: string
        contacto?: string
        estado?: string
    }) {
        return prisma.convenio.create({
            data: {
                ...data,
                fecha_inicio: data.fecha_inicio ? new Date(data.fecha_inicio) : undefined,
                fecha_fin: data.fecha_fin ? new Date(data.fecha_fin) : undefined,
            },
        })
    }
}

export default new AcSocialesService()
