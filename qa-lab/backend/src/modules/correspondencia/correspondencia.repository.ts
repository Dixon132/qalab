import prisma from '../../database/prisma.client'

export class CorrespondenciaRepository {
    async findAll() {
        return prisma.correspondencia.findMany({ orderBy: { createdAt: 'desc' } })
    }

    async findByDestinatario(idDestinatario: number) {
        return prisma.correspondencia.findMany({
            where: { id_destinatario: idDestinatario },
            orderBy: { createdAt: 'desc' },
        })
    }

    async findById(id: number) {
        return prisma.correspondencia.findUnique({ where: { id_correspondencia: id } })
    }

    async create(data: {
        asunto: string
        contenido: string
        resumen?: string
        remitente?: string
        id_destinatario?: number
        estado?: string
    }) {
        return prisma.correspondencia.create({
            data: {
                asunto: data.asunto,
                contenido: data.contenido,
                resumen: data.resumen,
                remitente: data.remitente,
                id_destinatario: data.id_destinatario,
                fecha_envio: new Date(),
                estado: data.estado ?? 'ENVIADO',
            },
        })
    }

    async marcarVisto(id: number) {
        return prisma.correspondencia.update({ where: { id_correspondencia: id }, data: { estado: 'VISTO' } })
    }

    async cambiarEstado(id: number, estado: string) {
        return prisma.correspondencia.update({ where: { id_correspondencia: id }, data: { estado } })
    }
}

export default new CorrespondenciaRepository()
