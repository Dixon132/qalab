import { Router } from 'express'
import uxTestingController from './ux-testing.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

// Publica — los <img> tags no envian headers de auth
router.get('/screenshots/:filename', (req, res, next) => uxTestingController.getScreenshot(req, res, next))

router.use(authMiddleware)

// GET  /api/ux-testing/scenarios
router.get('/scenarios', (req, res, next) => uxTestingController.getEscenarios(req, res, next))
// GET  /api/ux-testing/scenarios/:id
router.get('/scenarios/:id', (req, res, next) => uxTestingController.getEscenario(req, res, next))
// POST /api/ux-testing/scenarios
router.post('/scenarios', (req, res, next) => uxTestingController.createEscenario(req, res, next))
// PUT  /api/ux-testing/scenarios/:id
router.put('/scenarios/:id', (req, res, next) => uxTestingController.updateEscenario(req, res, next))
// DELETE /api/ux-testing/scenarios/:id
router.delete('/scenarios/:id', (req, res, next) => uxTestingController.deleteEscenario(req, res, next))

// POST /api/ux-testing/scenarios/:id/run
router.post('/scenarios/:id/run', (req, res, next) => uxTestingController.ejecutarEscenario(req, res, next))

// GET  /api/ux-testing/executions
router.get('/executions', (req, res, next) => uxTestingController.getEjecuciones(req, res, next))
// GET  /api/ux-testing/executions/:id
router.get('/executions/:id', (req, res, next) => uxTestingController.getEjecucion(req, res, next))

export default router
