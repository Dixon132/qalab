import { Router } from 'express'
import pagosController from './pagos.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

router.use(authMiddleware)

// POST /api/colegiados/pagos/:id — Req 8.1
router.post('/:id', (req, res, next) => pagosController.registrar(req, res, next))

// PUT /api/colegiados/pagos/update/:id — Req 8.3
router.put('/update/:id', (req, res, next) => pagosController.anular(req, res, next))

export default router
