import { Request, Response, NextFunction } from 'express'
import pagosService from './pagos.service'

export class PagosController {
    async registrar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await pagosService.registrarPago(+req.params.id, req.body, req.user?.id ?? 0)
            res.status(201).json(result)
        } catch (e) { next(e) }
    }

    async anular(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await pagosService.anularPago(+req.params.id, req.user?.id ?? 0)
            res.json(result)
        } catch (e) { next(e) }
    }
}

export default new PagosController()
