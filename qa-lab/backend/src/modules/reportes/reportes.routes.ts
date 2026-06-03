import { Router } from 'express'
import reportesController from './reportes.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

router.use(authMiddleware)

// These are mounted at specific base paths — see app.ts
router.get('/colegiado/:id/report', (req, res, next) => reportesController.reporteColegiado(req, res, next))
router.get('/tesoreria/report', (req, res, next) => reportesController.reporteTesoreria(req, res, next))
router.get('/correspondencia/report', (req, res, next) => reportesController.reporteCorrespondencia(req, res, next))

export default router
