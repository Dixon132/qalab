import prisma from '../../database/prisma.client'

export class ColegiadosRepository {
    async findAll() {
        return prisma.colegiados.findMany({ orderBy: { id_colegiado: 'asc' } })
    }

    async findSimple() {
        return prisma.colegiados.findMany({
            select: { id_colegiado: true, nombre: true, apellido: true, carnet_identidad: true, estado: true },
            orderBy: { id_colegiado: 'asc' },
        })
    }

    async findInvitados() {
        return prisma.invitados.findMany({ orderBy: { id_invitado: 'asc' } })
    }

    async findById(id: number) {
        return prisma.colegiados.findUnique({
            where: { id_colegiado: id },
            include: {
                pagos_colegiados: true,
                documentos_colegiados: true,
                asistencias_actividad: true,
            },
        })
    }

    async findByCarnet(carnet: string) {
        return prisma.colegiados.findFirst({ where: { carnet_identidad: carnet } })
    }

    async create(data: {
        carnet_identidad: string
        nombre: string
        apellido: string
        correo?: string
        telefono?: string
        especialidades?: string
        fecha_inscripcion?: Date
        pin_acceso?: string
    }) {
        return prisma.colegiados.create({
            data: { ...data, estado: 'ACTIVO' },
        })
    }

    async update(id: number, data: Record<string, unknown>) {
        return prisma.colegiados.update({ where: { id_colegiado: id }, data: data as Parameters<typeof prisma.colegiados.update>[0]['data'] })
    }
}

export default new ColegiadosRepository()
