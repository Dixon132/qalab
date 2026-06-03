import auditoriaRepository from './auditoria.repository'
import { ForbiddenError } from '../../middlewares/error.middleware'

export class AuditoriaService {
    /** Req 13.1: Only PRESIDENTE can list */
    async getAll(callerRol: string) {
        if (callerRol !== 'PRESIDENTE') {
            throw new ForbiddenError('Solo el PRESIDENTE puede consultar la auditoría')
        }
        return auditoriaRepository.findAll()
    }

    /** Req 13.4: Used by all other modules */
    async registrar(params: { id_usuario: number; accion: string; modulo: string; descripcion: string }) {
        return auditoriaRepository.registrar(params)
    }
}

export default new AuditoriaService()
