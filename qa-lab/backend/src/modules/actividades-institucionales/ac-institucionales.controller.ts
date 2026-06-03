import { Request, Response, NextFunction } from 'express'
import acInstitucionalesService from './ac-institucionales.service'

export class AcInstitucionalesController {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const callerRol = req.user?.rol?.rol ?? ''
            res.status(201).json(await acInstitucionalesService.create(req.body, callerRol))
        } catch (e) { next(e) }
    }

    async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await acInstitucionalesService.getById(+req.params.id)) } catch (e) { next(e) }
    }

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await acInstitucionalesService.update(+req.params.id, req.body)) } catch (e) { next(e) }
    }

    async registrarColegiado(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user?.id ?? 0
            res.status(201).json(await acInstitucionalesService.registrarColegiado(req.body, userId))
        } catch (e) { next(e) }
    }
}

export default new AcInstitucionalesController()
