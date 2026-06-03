import { Router } from 'express'
import rolesController from './roles.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

// All routes require JWT
router.use(authMiddleware)

// GET /api/usuarios/roles/ — Req 6.3
router.get('/', (req, res, next) => rolesController.getAll(req, res, next))

// POST /api/usuarios/roles/ — Req 6.2 (only SECRETARIO_GENERAL/PRESIDENTE)
router.post('/', (req, res, next) => rolesController.assign(req, res, next))

// PUT /api/usuarios/roles/update/:id — Req 6.3
router.put('/update/:id', (req, res, next) => rolesController.update(req, res, next))

export default router
