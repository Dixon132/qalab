import { Router } from 'express'
import usuariosController from './usuarios.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

// All routes require JWT — Req 6.1
router.use(authMiddleware)

router.get('/', (req, res, next) => usuariosController.getAll(req, res, next))
router.get('/:id', (req, res, next) => usuariosController.getById(req, res, next))
router.put('/:id', (req, res, next) => usuariosController.update(req, res, next))
router.delete('/:id/desactivar', (req, res, next) => usuariosController.desactivar(req, res, next))
router.post('/:id/activar', (req, res, next) => usuariosController.activar(req, res, next))

export default router
