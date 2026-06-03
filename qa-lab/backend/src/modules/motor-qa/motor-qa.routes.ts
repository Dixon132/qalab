import { Router } from 'express'
import motorQaController from './motor-qa.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

router.use(authMiddleware)

// GET /api/qa/suites — Req 15.3
router.get('/suites', (req, res, next) => motorQaController.getSuites(req, res, next))

// POST /api/qa/executions — Req 16.1
router.post('/executions', (req, res, next) => motorQaController.iniciarEjecucion(req, res, next))

// GET /api/qa/executions — Req 16.1 historial
router.get('/executions', (req, res, next) => motorQaController.getHistorial(req, res, next))

// GET /api/qa/executions/:id — detalle
router.get('/executions/:id', (req, res, next) => motorQaController.getEjecucion(req, res, next))

// POST /api/qa/executions/:id/cancel — Req 16.5
router.post('/executions/:id/cancel', (req, res, next) => motorQaController.cancelarEjecucion(req, res, next))

// ── IA endpoints ──────────────────────────────────────────────────────────────
// GET  /api/qa/ia/status        — check Ollama availability
router.get('/ia/status', (req, res, next) => motorQaController.iaStatus(req, res, next))
// POST /api/qa/executions/:id/ia/analizar — auto-analyze execution
router.post('/executions/:id/ia/analizar', (req, res, next) => motorQaController.iaAnalizar(req, res, next))
// POST /api/qa/executions/:id/ia/chat    — chat about execution
router.post('/executions/:id/ia/chat', (req, res, next) => motorQaController.iaChat(req, res, next))

// GET  /api/qa/executions/:id/reporte    — download PDF report
router.get('/executions/:id/reporte', (req, res, next) => motorQaController.descargarReporte(req, res, next))

export default router
