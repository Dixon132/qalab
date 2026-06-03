import rolesRepository from './roles.repository'
import { ForbiddenError } from '../../middlewares/error.middleware'

const ALLOWED_ASSIGN_ROLES = ['SECRETARIO_GENERAL', 'PRESIDENTE']

export interface AssignRolDto {
    id_usuario: number
    rol: string
    fecha_inicio: string
    fecha_fin: string
}

export class RolesService {
    async getAll() {
        return rolesRepository.findAll()
    }

    async assign(dto: AssignRolDto, callerRol: string) {
        // Req 6.2: Only SECRETARIO_GENERAL or PRESIDENTE can assign roles
        if (!ALLOWED_ASSIGN_ROLES.includes(callerRol)) {
            throw new ForbiddenError('Solo SECRETARIO_GENERAL o PRESIDENTE pueden asignar roles')
        }
        return rolesRepository.create({
            id_usuario: dto.id_usuario,
            rol: dto.rol,
            fecha_inicio: new Date(dto.fecha_inicio),
            fecha_fin: new Date(dto.fecha_fin),
            activo: true,
        })
    }

    async update(id: number, data: Record<string, unknown>) {
        const sanitized: { rol?: string; fecha_inicio?: Date; fecha_fin?: Date; activo?: boolean } = {}
        if (data.rol) sanitized.rol = data.rol as string
        if (data.fecha_inicio) sanitized.fecha_inicio = new Date(data.fecha_inicio as string)
        if (data.fecha_fin) sanitized.fecha_fin = new Date(data.fecha_fin as string)
        if (data.activo !== undefined) sanitized.activo = data.activo as boolean
        return rolesRepository.update(id, sanitized)
    }
}

export default new RolesService()
