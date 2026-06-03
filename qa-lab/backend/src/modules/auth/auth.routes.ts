import { Router } from 'express'
import authController from './auth.controller'
import { authMiddleware } from '../../middlewares/auth.middleware'

const router = Router()

// POST /api/usuarios/auth/signup — Req 5.1
router.post('/signup', (req, res, next) => authController.signup(req, res, next))

// POST /api/usuarios/auth/login — Req 5.5
router.post('/login', (req, res, next) => authController.login(req, res, next))

// POST /api/usuarios/auth/campo/login — Req 5.12
router.post('/campo/login', (req, res, next) => authController.loginCampo(req, res, next))

// GET /api/usuarios/auth/me — Req 5.11 (protected)
router.get('/me', authMiddleware, (req, res, next) => authController.me(req, res, next))

export default router
