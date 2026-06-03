import { Router } from 'express'
import acInstitucionalesController from './ac-institucionales.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

router.use(authMiddleware)

// Req 10.1
router.post('/ac-ins/', (req, res, next) => acInstitucionalesController.create(req, res, next))

// Req 10.2
router.post('/ac-ins/registrarColegiado', (req, res, next) => acInstitucionalesController.registrarColegiado(req, res, next))

// Req 10.5
router.get('/ac-ins/:id', (req, res, next) => acInstitucionalesController.getById(req, res, next))
router.patch('/ac-ins/:id', (req, res, next) => acInstitucionalesController.update(req, res, next))

export default router
