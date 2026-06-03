import colegiadosRepository from './colegiados.repository'
import prisma from '../../database/prisma.client'
import { BadRequestError, NotFoundError, ForbiddenError } from '../../middlewares/error.middleware'

const ALLOWED_ROLES = ['SECRETARIO', 'SECRETARIO_GENERAL', 'PRESIDENTE']

export class ColegiadosService {
    async getAll() {
        return colegiadosRepository.findAll()
    }

    async getSimple() {
        return colegiadosRepository.findSimple()
    }

    async getInvitados() {
        return colegiadosRepository.findInvitados()
    }

    async getById(id: number) {
        const colegiado = await colegiadosRepository.findById(id)
        if (!colegiado) throw new NotFoundError('Colegiado no encontrado')
        return colegiado
    }

    async create(
        data: {
            carnet_identidad: string
            nombre: string
            apellido: string
            correo?: string
            telefono?: string
            especialidades?: string
            fecha_inscripcion?: string
            pin_acceso?: string
        },
        callerRol: string,
        callerUserId: number
    ) {
        // Req 7.1: Only SECRETARIO, SECRETARIO_GENERAL, PRESIDENTE
        if (!ALLOWED_ROLES.includes(callerRol)) {
            throw new ForbiddenError('Sin permiso para registrar colegiados')
        }

        // Req 7.2: Unique carnet_identidad
        const existing = await colegiadosRepository.findByCarnet(data.carnet_identidad)
        if (existing) throw new BadRequestError('Ya existe un colegiado con ese carnet de identidad')

        const colegiado = await colegiadosRepository.create({
            ...data,
            fecha_inscripcion: data.fecha_inscripcion ? new Date(data.fecha_inscripcion) : undefined,
        })

        // Req 7.3: Insert audit record
        await prisma.auditoria.create({
            data: {
                id_usuario: callerUserId,
                accion: 'CREÓ',
                modulo: 'Colegiados',
                descripcion: `Se registró al colegiado ${colegiado.nombre} ${colegiado.apellido}`,
            },
        })

        return colegiado
    }

    async update(id: number, data: Record<string, unknown>) {
        const existing = await colegiadosRepository.findById(id)
        if (!existing) throw new NotFoundError('Colegiado no encontrado')
        return colegiadosRepository.update(id, data)
    }
}

export default new ColegiadosService()
