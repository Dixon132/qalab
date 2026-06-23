import { Request, Response, NextFunction } from 'express'
import motorQaService from './motor-qa.service'
import { analizarEjecucion, preguntarSobreEjecucion, verificarOpenAI, ContextoEjecucion } from './ia-analisis.service'
import { generarReporteEjecucion } from './reporte-qa.service'
import prisma from '../../database/prisma.client'

export class MotorQaController {
    async getSuites(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await motorQaService.getSuites()) } catch (e) { next(e) }
    }

    async iniciarEjecucion(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { suiteIds } = req.body
            const usuario = req.user?.correo ?? 'sistema'
            const result = await motorQaService.iniciarEjecucion(suiteIds ?? [], usuario)
            res.status(201).json(result)
        } catch (e) { next(e) }
    }

    async getHistorial(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await motorQaService.getHistorial()) } catch (e) { next(e) }
    }

    async getEjecucion(req: Request, res: Response, next: NextFunction): Promise<void> {
        try { res.json(await motorQaService.getEstadoEjecucion(+req.params.id)) } catch (e) { next(e) }
    }

    async cancelarEjecucion(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await motorQaService.cancelarEjecucion(+req.params.id)
            res.json({ message: 'Ejecución cancelada' })
        } catch (e) { next(e) }
    }

    /** Build execution context for IA */
    private async buildContexto(executionId: number): Promise<ContextoEjecucion | null> {
        const exec = await prisma.qa_executions.findUnique({
            where: { id: executionId },
            include: {
                detalles: { include: { testCase: true } },
                metricas: true,
                logs: { orderBy: { timestamp: 'asc' }, take: 50 },
            },
        })
        if (!exec) return null

        const metricas = Array.isArray(exec.metricas) ? exec.metricas[0] : exec.metricas

        return {
            executionId: exec.id,
            estado: exec.estado,
            duracion_ms: exec.duracion_ms,
            observaciones: exec.observaciones,
            casos: exec.detalles.map(d => ({
                codigo: d.testCase?.codigo ?? String(d.testCaseId),
                nombre: d.testCase?.nombre ?? '—',
                estado: d.estado,
                mensaje: d.mensaje ?? null,
            })),
            metricas: metricas ? {
                avg_response_time: metricas.avg_response_time,
                max_response_time: metricas.max_response_time,
                avg_cpu: metricas.avg_cpu,
                avg_ram: metricas.avg_ram,
                success_count: metricas.success_count,
                fail_count: metricas.fail_count,
            } : null,
            logs: exec.logs.map(l => ({ nivel: l.nivel, mensaje: l.mensaje })),
        }
    }

    /** GET /api/qa/ia/status — check if OpenAI API is configured */
    async iaStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const status = await verificarOpenAI()
            res.json(status)
        } catch (e) { next(e) }
    }

    /** POST /api/qa/executions/:id/ia/analizar — auto-analyze an execution */
    async iaAnalizar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const ctx = await this.buildContexto(+req.params.id)
            if (!ctx) { res.status(404).json({ error: 'Ejecución no encontrada' }); return }
            const analisis = await analizarEjecucion(ctx)
            res.json({ analisis })
        } catch (e) { next(e) }
    }

    /** POST /api/qa/executions/:id/ia/chat — ask a question about an execution */
    async iaChat(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { pregunta } = req.body
            if (!pregunta) { res.status(400).json({ error: 'Falta el campo pregunta' }); return }
            const ctx = await this.buildContexto(+req.params.id)
            if (!ctx) { res.status(404).json({ error: 'Ejecución no encontrada' }); return }
            const respuesta = await preguntarSobreEjecucion(ctx, pregunta)
            res.json({ respuesta })
        } catch (e) { next(e) }
    }

    /** GET /api/qa/executions/:id/reporte — download PDF report */
    async descargarReporte(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const buffer = await generarReporteEjecucion(+req.params.id)
            res.setHeader('Content-Type', 'application/pdf')
            res.setHeader('Content-Disposition', `attachment; filename="reporte-ejecucion-${req.params.id}.pdf"`)
            res.send(buffer)
        } catch (e) { next(e) }
    }
}

export default new MotorQaController()
