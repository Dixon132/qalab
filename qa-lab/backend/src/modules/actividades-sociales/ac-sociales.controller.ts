import { Request, Response, NextFunction } from 'express'
import acSocialesService from './ac-sociales.service'

export class AcSocialesController {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.status(201).json(await acSocialesService.create(req.body)) } catch (e) { next(e) }
    }

    async marcarEntrada(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { lat, lon } = req.body
            res.json(await acSocialesService.marcarEntrada(+req.params.id, lat, lon))
        } catch (e) { next(e) }
    }

    async marcarSalida(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await acSocialesService.marcarSalida(+req.params.id)) } catch (e) { next(e) }
    }

    async getConvenios(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await acSocialesService.getConvenios()) } catch (e) { next(e) }
    }

    async createConvenio(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.status(201).json(await acSocialesService.createConvenio(req.body)) } catch (e) { next(e) }
    }
}

export default new AcSocialesController()
