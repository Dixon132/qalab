import { Router } from 'express'
import documentosController from './documentos.controller'
import { uploadSingleFile } from '../../middlewares/upload.middleware'

// NOTE: authMiddleware is intentionally NOT applied here — CU-14 documented bug
// Req 12.3: Verify that endpoint accepts requests without JWT token
const router = Router()

// Req 12.1: Upload — NO authMiddleware (bug CU-14)
router.post('/:id', uploadSingleFile('archivo'), (req, res, next) => documentosController.upload(req, res, next))

// Req 12.2: Temporary URL
router.get('/ver/:id', (req, res, next) => documentosController.getUrlTemporal(req, res, next))

// Req 12.4: Update estado
router.put('/update/:id', (req, res, next) => documentosController.updateEstado(req, res, next))

export default router
