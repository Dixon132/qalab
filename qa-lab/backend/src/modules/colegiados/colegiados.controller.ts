import { Request, Response, NextFunction } from 'express'
import colegiadosService from './colegiados.service'

export class ColegiadosController {
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await colegiadosService.getAll()) } catch (e) { next(e) }
    }

    async getSimple(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await colegiadosService.getSimple()) } catch (e) { next(e) }
    }

    async getInvitados(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await colegiadosService.getInvitados()) } catch (e) { next(e) }
    }

    async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await colegiadosService.getById(+req.params.id)) } catch (e) { next(e) }
    }

    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const callerRol = req.user?.rol?.rol ?? ''
            const callerUserId = req.user?.id ?? 0
            const result = await colegiadosService.create(req.body, callerRol, callerUserId)
            res.status(201).json(result)
        } catch (e) { next(e) }
    }

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await colegiadosService.update(+req.params.id, req.body)) } catch (e) { next(e) }
    }
}

export default new ColegiadosController()
