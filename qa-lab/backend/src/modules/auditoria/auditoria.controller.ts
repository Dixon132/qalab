import { Request, Response, NextFunction } from 'express'
import auditoriaService from './auditoria.service'

export class AuditoriaController {
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const callerRol = req.user?.rol?.rol ?? ''
            res.json(await auditoriaService.getAll(callerRol))
        } catch (e) { next(e) }
    }
}

export default new AuditoriaController()
