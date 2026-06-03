import { Request, Response, NextFunction } from 'express'
import usuariosService from './usuarios.service'

export class UsuariosController {
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await usuariosService.getAll()) } catch (e) { next(e) }
    }

    async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await usuariosService.getById(+req.params.id)) } catch (e) { next(e) }
    }

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await usuariosService.update(+req.params.id, req.body)) } catch (e) { next(e) }
    }

    async desactivar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await usuariosService.desactivar(+req.params.id)) } catch (e) { next(e) }
    }

    async activar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await usuariosService.activar(+req.params.id)) } catch (e) { next(e) }
    }
}

export default new UsuariosController()
