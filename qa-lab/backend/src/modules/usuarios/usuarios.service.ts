import usuariosRepository from './usuarios.repository'
import { NotFoundError } from '../../middlewares/error.middleware'

export class UsuariosService {
    async getAll() {
        return usuariosRepository.findAll()
    }

    async getById(id: number) {
        const user = await usuariosRepository.findById(id)
        if (!user) throw new NotFoundError('Usuario no encontrado')
        return user
    }

    async update(id: number, data: Record<string, unknown>) {
        const existing = await usuariosRepository.findById(id)
        if (!existing) throw new NotFoundError('Usuario no encontrado')
        // Never update password from this endpoint
        const { contrase_a: _pw, contrasena: _pw2, ...safeData } = data
        return usuariosRepository.update(id, safeData as { nombre?: string; apellido?: string; correo?: string; telefono?: string; direccion?: string })
    }

    async desactivar(id: number) {
        const existing = await usuariosRepository.findById(id)
        if (!existing) throw new NotFoundError('Usuario no encontrado')
        return usuariosRepository.desactivar(id)
    }

    async activar(id: number) {
        const existing = await usuariosRepository.findById(id)
        if (!existing) throw new NotFoundError('Usuario no encontrado')
        return usuariosRepository.activar(id)
    }
}

export default new UsuariosService()
