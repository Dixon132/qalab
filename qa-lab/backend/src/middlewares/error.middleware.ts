import { Request, Response, NextFunction, ErrorRequestHandler } from 'express'

export class AppError extends Error {
    constructor(
        public readonly message: string,
        public readonly statusCode: number = 500,
        public readonly code: string = 'INTERNAL_ERROR'
    ) {
        super(message)
        this.name = 'AppError'
        Error.captureStackTrace(this, this.constructor)
    }
}

export class NotFoundError extends AppError {
    constructor(message = 'Recurso no encontrado') {
        super(message, 404, 'NOT_FOUND')
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'No autorizado') {
        super(message, 401, 'UNAUTHORIZED')
    }
}

export class ForbiddenError extends AppError {
    constructor(message = 'Acceso denegado') {
        super(message, 403, 'FORBIDDEN')
    }
}

export class ConflictError extends AppError {
    constructor(message = 'Conflicto de datos') {
        super(message, 409, 'CONFLICT')
    }
}

export class BadRequestError extends AppError {
    constructor(message = 'Solicitud inválida') {
        super(message, 400, 'BAD_REQUEST')
    }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            error: err.message,
            code: err.code,
            statusCode: err.statusCode,
        })
        return
    }

    // Handle Prisma errors
    if (err && typeof err === 'object' && 'code' in err) {
        const prismaErr = err as { code: string; message: string }
        if (prismaErr.code === 'P2002') {
            res.status(409).json({
                error: 'Ya existe un registro con esos datos',
                code: 'UNIQUE_CONSTRAINT',
                statusCode: 409,
            })
            return
        }
        if (prismaErr.code === 'P2025') {
            res.status(404).json({
                error: 'Registro no encontrado',
                code: 'NOT_FOUND',
                statusCode: 404,
            })
            return
        }
    }

    // Fallback for unexpected errors
    const message = err instanceof Error ? err.message : 'Error interno del servidor'
    console.error('[ERROR]', err)
    res.status(500).json({
        error: message,
        code: 'INTERNAL_ERROR',
        statusCode: 500,
    })
}
