import { Router } from 'express'
import tesoreriaController from './tesoreria.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

router.use(authMiddleware)

// Req 8.8
router.get('/presupuestos', (req, res, next) => tesoreriaController.getPresupuestos(req, res, next))
router.post('/presupuestos', (req, res, next) => tesoreriaController.createPresupuesto(req, res, next))

// Req 8.7 — dynamic saldo calculation
router.get('/presupuestos/:id/movimientos', (req, res, next) => tesoreriaController.getMovimientos(req, res, next))

// Req 8.8
router.post('/movimientos', (req, res, next) => tesoreriaController.createMovimiento(req, res, next))

export default router
