import { Request, Response, NextFunction } from 'express'
import tesoreriaService from './tesoreria.service'

export class TesoreriaController {
    async getPresupuestos(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await tesoreriaService.getPresupuestos()) } catch (e) { next(e) }
    }

    async createPresupuesto(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.status(201).json(await tesoreriaService.createPresupuesto(req.body)) } catch (e) { next(e) }
    }

    async getMovimientos(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await tesoreriaService.getMovimientos(+req.params.id)) } catch (e) { next(e) }
    }

    async createMovimiento(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.status(201).json(await tesoreriaService.createMovimiento(req.body)) } catch (e) { next(e) }
    }
}

export default new TesoreriaController()
