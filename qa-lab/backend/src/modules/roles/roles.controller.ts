import { Request, Response, NextFunction } from 'express'
import rolesService from './roles.service'

export class RolesController {
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await rolesService.getAll()) } catch (e) { next(e) }
    }

    async assign(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const callerRol = req.user?.rol?.rol ?? ''
            const result = await rolesService.assign(req.body, callerRol)
            res.status(201).json(result)
        } catch (e) { next(e) }
    }

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await rolesService.update(+req.params.id, req.body)) } catch (e) { next(e) }
    }
}

export default new RolesController()
