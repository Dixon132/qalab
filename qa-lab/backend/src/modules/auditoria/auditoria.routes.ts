import { Router } from 'express'
import auditoriaController from './auditoria.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

// GET /api/auditorias/ — Req 13.1 (only PRESIDENTE)
// Req 13.3: No write endpoints exposed
router.get('/', authMiddleware, (req, res, next) => auditoriaController.getAll(req, res, next))

export default router
