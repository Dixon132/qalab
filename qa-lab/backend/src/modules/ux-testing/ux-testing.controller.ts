import { Request, Response, NextFunction } from 'express'
import uxTestingService from './ux-testing.service'
import fs from 'fs'

export class UxTestingController {
  async getEscenarios(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json(await uxTestingService.getEscenarios()) } catch (e) { next(e) }
  }

  async getEscenario(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await uxTestingService.getEscenario(+req.params.id)
      if (!result) { res.status(404).json({ error: 'Escenario no encontrado' }); return }
      res.json(result)
    } catch (e) { next(e) }
  }

  async createEscenario(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, base_url, paths } = req.body
      if (!name || !base_url || !Array.isArray(paths)) {
        res.status(400).json({ error: 'name, base_url y paths son requeridos' })
        return
      }
      const result = await uxTestingService.createEscenario({ name, base_url, paths })
      res.status(201).json(result)
    } catch (e) { next(e) }
  }

  async updateEscenario(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, base_url, paths } = req.body
      const result = await uxTestingService.updateEscenario(+req.params.id, { name, base_url, paths })
      res.json(result)
    } catch (e) { next(e) }
  }

  async deleteEscenario(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await uxTestingService.deleteEscenario(+req.params.id)
      res.json({ message: 'Escenario eliminado' })
    } catch (e) { next(e) }
  }

  async ejecutarEscenario(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const executionId = await uxTestingService.ejecutarEscenario(+req.params.id)
      res.status(201).json({ executionId })
    } catch (e) { next(e) }
  }

  async getEjecuciones(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const scenarioId = req.query.scenarioId ? +req.query.scenarioId : undefined
      res.json(await uxTestingService.getEjecuciones(scenarioId))
    } catch (e) { next(e) }
  }

  async getEjecucion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await uxTestingService.getEjecucion(+req.params.id)
      if (!result) { res.status(404).json({ error: 'Ejecucion no encontrada' }); return }
      res.json(result)
    } catch (e) { next(e) }
  }

  async getScreenshot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filePath = uxTestingService.getScreenshotPath(req.params.filename)
      if (!filePath) { res.status(404).json({ error: 'Screenshot no encontrado' }); return }
      res.setHeader('Content-Type', 'image/png')
      res.setHeader('Cache-Control', 'no-cache')
      fs.createReadStream(filePath).pipe(res)
    } catch (e) { next(e) }
  }
}

export default new UxTestingController()
