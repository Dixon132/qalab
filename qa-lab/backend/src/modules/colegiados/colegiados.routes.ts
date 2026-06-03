import { Router } from 'express'
import colegiadosController from './colegiados.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

router.use(authMiddleware)

// Req 7.5: Specific queries
router.get('/getSimple', (req, res, next) => colegiadosController.getSimple(req, res, next))
router.get('/getInvitados', (req, res, next) => colegiadosController.getInvitados(req, res, next))
router.get('/getOne/:id', (req, res, next) => colegiadosController.getOne(req, res, next))

// Req 7.1: Create — Req 7.4: List
router.post('/', (req, res, next) => colegiadosController.create(req, res, next))
router.get('/', (req, res, next) => colegiadosController.getAll(req, res, next))

// Req 7.4: Update
router.put('/update/:id', (req, res, next) => colegiadosController.update(req, res, next))

export default router
