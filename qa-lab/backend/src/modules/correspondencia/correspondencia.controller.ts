import { Request, Response, NextFunction } from 'express'
import correspondenciaService from './correspondencia.service'

export class CorrespondenciaController {
    async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await correspondenciaService.getAll()) } catch (e) { next(e) }
    }

    async getByDestinatario(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = req.user?.id ?? +req.params.id
            res.json(await correspondenciaService.getByDestinatario(id))
        } catch (e) { next(e) }
    }

    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await correspondenciaService.create({
                asunto: req.body.asunto,
                resumen: req.body.resumen,
                remitente: req.body.remitente,
                id_destinatario: req.body.id_destinatario ? +req.body.id_destinatario : undefined,
                file: req.file,
            })
            res.status(201).json(result)
        } catch (e) { next(e) }
    }

    async getUrlTemporal(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await correspondenciaService.getUrlTemporal(+req.params.id)) } catch (e) { next(e) }
    }

    async marcarVisto(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await correspondenciaService.marcarVisto(+req.params.id)) } catch (e) { next(e) }
    }

    async cambiarEstado(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await correspondenciaService.cambiarEstado(+req.params.id, req.body.estado)) } catch (e) { next(e) }
    }
}

export default new CorrespondenciaController()
