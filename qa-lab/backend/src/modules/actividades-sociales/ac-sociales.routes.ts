import { Router } from 'express'
import acSocialesController from './ac-sociales.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

// POST /api/ac-sociales/ac-social/create — Req 9.1
// NOTE: NO authMiddleware — CU-06 intentional bug (documented)
router.post('/ac-social/create', (req, res, next) => acSocialesController.create(req, res, next))

// GPS attendance — no auth required (campo endpoints)
router.patch('/ac-social/asignacion/:id/entrada', (req, res, next) => acSocialesController.marcarEntrada(req, res, next))
router.patch('/ac-social/asignacion/:id/salida', (req, res, next) => acSocialesController.marcarSalida(req, res, next))

// Convenios — Req 9.8 (JWT required)
router.get('/convenios/', authMiddleware, (req, res, next) => acSocialesController.getConvenios(req, res, next))
router.post('/convenios/', authMiddleware, (req, res, next) => acSocialesController.createConvenio(req, res, next))

export default router
