import { Request, Response, NextFunction } from 'express'
import documentosService from './documentos.service'

export class DocumentosController {
    async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.file) {
                res.status(400).json({ error: 'Archivo requerido', code: 'BAD_REQUEST', statusCode: 400 })
                return
            }
            const result = await documentosService.upload(+req.params.id, {
                tipo_documento: req.body.tipo_documento,
                fecha_entrega: req.body.fecha_entrega,
                fecha_vencimiento: req.body.fecha_vencimiento,
                estado: req.body.estado,
                file: req.file,
            })
            res.status(201).json(result)
        } catch (e) { next(e) }
    }

    async getUrlTemporal(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await documentosService.getUrlTemporal(+req.params.id)) } catch (e) { next(e) }
    }

    async updateEstado(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await documentosService.updateEstado(+req.params.id, req.body.estado)) } catch (e) { next(e) }
    }
}

export default new DocumentosController()
