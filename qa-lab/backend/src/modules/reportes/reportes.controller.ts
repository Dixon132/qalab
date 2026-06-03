import { Request, Response, NextFunction } from 'express'
import { generarPDF } from '../../helpers/pdf-generator'
import prisma from '../../database/prisma.client'

/**
 * Módulo Reportes — Req 14.1, 14.2, 14.3
 * Genera PDFs localmente sin Puppeteer.
 */
export class ReportesController {
    async reporteColegiado(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const colegiado = await prisma.colegiados.findUnique({ where: { id_colegiado: +req.params.id } })
            if (!colegiado) { res.status(404).json({ error: 'Colegiado no encontrado', code: 'NOT_FOUND', statusCode: 404 }); return }

            const buffer = await generarPDF({
                titulo: `Reporte de Colegiado — ${colegiado.nombre} ${colegiado.apellido}`,
                contenido: [
                    `CI: ${colegiado.carnet_identidad ?? 'N/A'}`,
                    `Correo: ${colegiado.correo ?? 'N/A'}`,
                    `Estado: ${colegiado.estado ?? 'N/A'}`,
                ],
                fecha: new Date().toISOString(),
            })

            // Req 14.3: Register in qa_reports (non-blocking)
            prisma.qa_reports.create({
                data: { executionId: 0, tipo: 'PDF', nombre_archivo: `colegiado-${req.params.id}.pdf`, ruta: '' },
            }).catch(() => { })

            res.set('Content-Type', 'application/pdf')
            res.set('Content-Disposition', `attachment; filename="colegiado-${req.params.id}.pdf"`)
            res.send(buffer)
        } catch (e) { next(e) }
    }

    async reporteTesoreria(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const presupuestos = await prisma.presupuestos.findMany()
            const buffer = await generarPDF({
                titulo: 'Reporte de Tesorería',
                contenido: presupuestos.map(p => `${p.nombre_presupuesto}: ${p.monto_total}`),
                fecha: new Date().toISOString(),
            })
            res.set('Content-Type', 'application/pdf')
            res.set('Content-Disposition', 'attachment; filename="tesoreria.pdf"')
            res.send(buffer)
        } catch (e) { next(e) }
    }

    async reporteCorrespondencia(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const items = await prisma.correspondencia.findMany({ take: 50, orderBy: { createdAt: 'desc' } })
            const buffer = await generarPDF({
                titulo: 'Reporte de Correspondencia',
                contenido: items.map(c => `${c.asunto} — ${c.estado}`),
                fecha: new Date().toISOString(),
            })
            res.set('Content-Type', 'application/pdf')
            res.set('Content-Disposition', 'attachment; filename="correspondencia.pdf"')
            res.send(buffer)
        } catch (e) { next(e) }
    }
}

export default new ReportesController()
