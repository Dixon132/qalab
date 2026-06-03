import prisma from '../../database/prisma.client'

function omitPassword<T extends Record<string, unknown>>(user: T) {
    const { contrase_a: _pw, ...rest } = user
    return rest
}

export class UsuariosRepository {
    async findAll() {
        const users = await prisma.usuarios.findMany({ orderBy: { id_usuario: 'asc' } })
        return users.map(u => omitPassword(u as Record<string, unknown>))
    }

    async findById(id: number) {
        const user = await prisma.usuarios.findUnique({ where: { id_usuario: id } })
        if (!user) return null
        return omitPassword(user as Record<string, unknown>)
    }

    async update(id: number, data: { nombre?: string; apellido?: string; correo?: string; telefono?: string; direccion?: string }) {
        const user = await prisma.usuarios.update({ where: { id_usuario: id }, data })
        return omitPassword(user as Record<string, unknown>)
    }

    async desactivar(id: number) {
        const user = await prisma.usuarios.update({ where: { id_usuario: id }, data: { estado: 'INACTIVO' } })
        return omitPassword(user as Record<string, unknown>)
    }

    async activar(id: number) {
        const user = await prisma.usuarios.update({ where: { id_usuario: id }, data: { estado: 'ACTIVO' } })
        return omitPassword(user as Record<string, unknown>)
    }
}

export default new UsuariosRepository()
