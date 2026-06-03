import { Request, Response, NextFunction } from 'express'
import * as jwt from 'jsonwebtoken'
import prisma from '../database/prisma.client'
import { JWT_SECRET } from '../config/jwt.config'
import { UnauthorizedError } from './error.middleware'

interface JwtPayload {
    userId: number
    rol?: {
        rol: string
        fecha_inicio: Date
        fecha_fin: Date
        activo: boolean
    } | null
    iat?: number
    exp?: number
}

export interface AuthenticatedUser {
    id: number
    nombre: string
    apellido: string
    correo: string
    estado: string
    rol: {
        id: number
        rol: string
        fecha_inicio: Date
        fecha_fin: Date
        activo: boolean
    } | null
}

// Extend the Express Request type locally so ts-node picks it up
// without relying on ambient declaration merging from express.d.ts
export interface AuthRequest extends Request {
    user?: AuthenticatedUser
}

/**
 * Auth middleware — Req 5.11, 6.4, 6.5
 * 1. Verifies Authorization: Bearer <token> header (401 if missing)
 * 2. jwt.verify (401 if invalid/expired)
 * 3. Queries active role from DB for the userId (1 query per request)
 * 4. Attaches req.user with user data and live role
 */
export async function authMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
): Promise<void> {
    const authHeader = req.headers.authorization

    if (!authHeader?.startsWith('Bearer ')) {
        next(new UnauthorizedError('Token requerido'))
        return
    }

    const token = authHeader.slice(7)

    let payload: JwtPayload
    try {
        payload = jwt.verify(token, JWT_SECRET) as JwtPayload
    } catch {
        next(new UnauthorizedError('Token inválido'))
        return
    }

    try {
        const user = await prisma.usuarios.findUnique({
            where: { id_usuario: payload.userId },
        })

        if (!user) {
            next(new UnauthorizedError('Usuario no encontrado'))
            return
        }

        // Req 5.11: Verify role in DB on every protected request (not just JWT)
        const rol = await prisma.roles.findFirst({
            where: { id_usuario: payload.userId, activo: true },
            orderBy: { id_rol: 'desc' },
        })

        const authReq = req as AuthRequest
        authReq.user = {
            id: user.id_usuario,
            nombre: user.nombre ?? '',
            apellido: user.apellido ?? '',
            correo: user.correo ?? '',
            estado: user.estado ?? '',
            rol: rol
                ? {
                    id: rol.id_rol,
                    rol: rol.rol ?? 'NO_DEFINIDO',
                    fecha_inicio: rol.fecha_inicio ?? new Date(),
                    fecha_fin: rol.fecha_fin ?? new Date(),
                    activo: rol.activo ?? false,
                }
                : null,
        }

        next()
    } catch (err) {
        next(err)
    }
}
