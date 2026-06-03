import prisma from '../../database/prisma.client'
import { RolUsuario } from '@prisma/client'

export class RolesRepository {
    async findAll() {
        return prisma.roles.findMany({ orderBy: { id_rol: 'asc' } })
    }

    async create(data: {
        id_usuario: number
        rol: string
        fecha_inicio: Date
        fecha_fin: Date
        activo: boolean
    }) {
        return prisma.roles.create({
            data: {
                id_usuario: data.id_usuario,
                rol: data.rol as RolUsuario,
                fecha_inicio: data.fecha_inicio,
                fecha_fin: data.fecha_fin,
                activo: data.activo,
            },
        })
    }

    async update(id: number, data: { rol?: string; fecha_inicio?: Date; fecha_fin?: Date; activo?: boolean }) {
        return prisma.roles.update({
            where: { id_rol: id },
            data: {
                ...(data.rol ? { rol: data.rol as RolUsuario } : {}),
                ...(data.fecha_inicio ? { fecha_inicio: data.fecha_inicio } : {}),
                ...(data.fecha_fin ? { fecha_fin: data.fecha_fin } : {}),
                ...(data.activo !== undefined ? { activo: data.activo } : {}),
            },
        })
    }
}

export default new RolesRepository()
