import { Request, Response, NextFunction } from 'express'
import authService from './auth.service'

export class AuthController {
    async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.signup(req.body)
            res.status(201).json(result)
        } catch (err) {
            next(err)
        }
    }

    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.login(req.body)
            res.status(200).json(result)
        } catch (err) {
            next(err)
        }
    }

    async loginCampo(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.loginCampo(req.body)
            res.status(200).json(result)
        } catch (err) {
            next(err)
        }
    }

    async me(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user?.id
            if (!userId) {
                res.status(401).json({ error: 'No autorizado', code: 'UNAUTHORIZED', statusCode: 401 })
                return
            }
            const result = await authService.me(userId)
            res.status(200).json(result)
        } catch (err) {
            next(err)
        }
    }
}

export default new AuthController()
