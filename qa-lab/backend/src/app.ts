import express, { Application, Request, Response, NextFunction } from 'express'
import cors from 'cors'
import path from 'path'
import { errorHandler } from './middlewares/error.middleware'

// ── Module routers ───────────────────────────────────────────────────────────
import usuariosRoutes from './modules/usuarios/usuarios.routes'
import rolesRoutes from './modules/roles/roles.routes'
import authRoutes from './modules/auth/auth.routes'
import colegiadosRoutes from './modules/colegiados/colegiados.routes'
import pagosRoutes from './modules/pagos/pagos.routes'
import tesoreriaRoutes from './modules/tesoreria/tesoreria.routes'
import acSocialesRoutes from './modules/actividades-sociales/ac-sociales.routes'
import acInstitucionalesRoutes from './modules/actividades-institucionales/ac-institucionales.routes'
import correspondenciaRoutes from './modules/correspondencia/correspondencia.routes'
import auditoriaRoutes from './modules/auditoria/auditoria.routes'
import documentosRoutes from './modules/documentos/documentos.routes'
import reportesRoutes from './modules/reportes/reportes.routes'
import motorQaRoutes from './modules/motor-qa/motor-qa.routes'
import uxTestingRoutes from './modules/ux-testing/ux-testing.routes'

// ── URL-temporal file serving ────────────────────────────────────────────────
import { verificarUrlTemporal } from './helpers/url-temporal'
import { leerArchivo } from './helpers/file-storage'

/**
 * Factory de la aplicación Express.
 * Registra middlewares globales y todos los routers de módulos.
 * Requirements: 1.1–1.4, 2.4, 5.x, 6.x, 7.x–25.x
 */
export function createApp(): Application {
    const app = express()

    // ── Middlewares globales ─────────────────────────────────────────────────────
    app.use(
        cors({
            origin: ['http://localhost:5173', 'http://localhost:3001'],
            credentials: true
        })
    )

    app.use(express.json({ limit: '10mb' }))
    app.use(express.urlencoded({ extended: true, limit: '10mb' }))

    // ── Health check ─────────────────────────────────────────────────────────────
    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() })
    })

    // ── Módulo Auth (Req 5.1–5.12) ───────────────────────────────────────────────
    app.use('/api/usuarios/auth', authRoutes)

    // ── Módulo Usuarios (Req 6.1) ────────────────────────────────────────────────
    app.use('/api/usuarios/usuario', usuariosRoutes)

    // ── Módulo Roles (Req 6.2, 6.3) ──────────────────────────────────────────────
    app.use('/api/usuarios/roles', rolesRoutes)

    // ── Módulo Colegiados (Req 7.1–7.5) ──────────────────────────────────────────
    app.use('/api/colegiados/colegiado', colegiadosRoutes)

    // ── Módulo Pagos (Req 8.1–8.6) ───────────────────────────────────────────────
    app.use('/api/colegiados/pagos', pagosRoutes)

    // ── Módulo Documentos (Req 12.1–12.4 — CU-14 bug: sin authMiddleware) ────────
    app.use('/api/colegiados/documentos', documentosRoutes)

    // ── Módulo Tesorería (Req 8.7, 8.8) ──────────────────────────────────────────
    app.use('/api/financiero/tesoreria', tesoreriaRoutes)

    // ── Módulo Actividades Sociales (Req 9.1–9.8 — CU-06 bug: create sin auth) ───
    app.use('/api/ac-sociales', acSocialesRoutes)

    // ── Módulo Actividades Institucionales (Req 10.1–10.5) ───────────────────────
    app.use('/api/ac-institucionales', acInstitucionalesRoutes)

    // ── Módulo Correspondencia (Req 11.1–11.5) ────────────────────────────────────
    app.use('/api/correspondencia/crsp', correspondenciaRoutes)

    // ── Módulo Auditoría (Req 13.1–13.4 — solo PRESIDENTE) ───────────────────────
    app.use('/api/auditorias', auditoriaRoutes)

    // ── Módulo Reportes (Req 14.1–14.3) ──────────────────────────────────────────
    // Reportes de colegiados
    app.use('/api/colegiados', reportesRoutes)
    // Reportes de tesorería y correspondencia (shared router mounted at root)
    app.use('/api/financiero', reportesRoutes)
    app.use('/api/correspondencia', reportesRoutes)

    // ── Motor QA (Req 15.3, 16.1, 16.5, 16.8) ────────────────────────────────────
    app.use('/api/qa', motorQaRoutes)

    // ── UX Testing ────────────────────────────────────────────────────────────────
    app.use('/api/ux-testing', uxTestingRoutes)

    // ── Endpoint de archivos temporales (Req 11.2, 12.2) ─────────────────────────
    // GET /api/files/serve?token=<jwt> — verifica URL temporal y sirve el archivo
    app.get('/api/files/serve', async (req: Request, res: Response, next: NextFunction) => {
        const token = req.query.token as string | undefined
        if (!token) {
            res.status(400).json({ error: 'Token requerido', code: 'TOKEN_REQUIRED' })
            return
        }

        const result = verificarUrlTemporal(token)
        if (!result.valida || !result.ruta) {
            res.status(401).json({ error: 'URL temporal inválida o expirada', code: 'URL_EXPIRED' })
            return
        }

        try {
            const buffer = await leerArchivo(result.ruta)
            // Derive a basic content-type from the file extension
            const ext = path.extname(result.ruta).toLowerCase()
            const mimeTypes: Record<string, string> = {
                '.pdf': 'application/pdf',
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.gif': 'image/gif',
                '.doc': 'application/msword',
                '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                '.xls': 'application/vnd.ms-excel',
                '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            }
            const contentType = mimeTypes[ext] ?? 'application/octet-stream'
            res.setHeader('Content-Type', contentType)
            res.setHeader('Content-Disposition', `inline; filename="${path.basename(result.ruta)}"`)
            res.send(buffer)
        } catch (err) {
            next(err)
        }
    })

    // ── Global error handler (must be last) ──────────────────────────────────────
    app.use(errorHandler)

    return app
}

export default createApp()
