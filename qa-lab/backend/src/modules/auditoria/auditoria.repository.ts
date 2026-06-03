import prisma from '../../database/prisma.client'

export class AuditoriaRepository {
    async findAll() {
        return prisma.auditoria.findMany({ orderBy: { fecha: 'desc' } })
    }

    /** Req 13.4: Interface IAuditoria.registrar */
    async registrar(params: {
        id_usuario: number
        accion: string
        modulo: string
        descripcion: string
    }) {
        return prisma.auditoria.create({ data: params })
    }
}

export default new AuditoriaRepository()
