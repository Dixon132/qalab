import { Router } from 'express'
import correspondenciaController from './correspondencia.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'
import { uploadSingleFile } from '../../middlewares/upload.middleware'

const router = Router()

router.use(authMiddleware)

// Req 11.5: Buzón
router.get('/', (req, res, next) => correspondenciaController.getByDestinatario(req, res, next))
router.get('/getAll', (req, res, next) => correspondenciaController.getAll(req, res, next))

// Req 11.1: Upload
router.post('/', uploadSingleFile('archivo'), (req, res, next) => correspondenciaController.create(req, res, next))

// Req 11.2: Temporary URL
router.get('/ver/:id', (req, res, next) => correspondenciaController.getUrlTemporal(req, res, next))

// Req 11.3: Mark as seen
router.put('/marcarVisto/:id', (req, res, next) => correspondenciaController.marcarVisto(req, res, next))

// Req 11.4: Change state
router.put('/cambiarEstado/:id', (req, res, next) => correspondenciaController.cambiarEstado(req, res, next))

export default router
