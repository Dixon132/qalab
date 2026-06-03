/**
 * Integration tests for Colegiados endpoints (Task 7.2)
 *
 * Tests use Supertest against a minimal Express app with auth + colegiados routes
 * mounted, and a real test database configured via DATABASE_URL env var.
 *
 * Covered cases:
 *  - Crear colegiado exitoso → 201                              (Req 7.1)
 *  - Crear colegiado y verificar auditoría creada               (Req 7.3)
 *  - Crear colegiado con carnet_identidad duplicado → 400       (Req 7.2)
 *  - GET lista de colegiados → 200 con array                    (Req 7.4)
 *
 * Requirements: 7.1, 7.2, 7.3
 */

// ── Bootstrap env before any imports that read process.env ──────────────────
process.env.DATABASE_URL =
    process.env.DATABASE_URL ?? 'postgresql://postgres:admin123@localhost:5432/qalab'
process.env.JWT_SECRET =
    process.env.JWT_SECRET ?? 'qa-lab-cdplp-jwt-secret-local-dev-2024'
process.env.JWT_EXPIRATION = process.env.JWT_EXPIRATION ?? '8h'

import express, { Application } from 'express'
import request from 'supertest'
import cors from 'cors'
import { errorHandler } from '../../src/middlewares/error.middleware'
import authRoutes from '../../src/modules/auth/auth.routes'
import colegiadosRoutes from '../../src/modules/colegiados/colegiados.routes'
import prisma from '../../src/database/prisma.client'

// ── Test app factory ─────────────────────────────────────────────────────────

function createTestApp(): Application {
    const app = express()
    app.use(cors())
    app.use(express.json({ limit: '10mb' }))
    app.use(express.urlencoded({ extended: true, limit: '10mb' }))

    // Auth routes needed to obtain JWT tokens
    app.use('/api/usuarios/auth', authRoutes)

    // Colegiados routes (protected by authMiddleware internally)
    app.use('/api/colegiados/colegiado', colegiadosRoutes)

    // Global error handler must be last
    app.use(errorHandler)
    return app
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Unique e-mail per test run */
function uniqueEmail(): string {
    return `colegiados_test_${Date.now()}_${Math.random().toString(36).slice(2)}@qalab-integration.test`
}

/**
 * Unique carnet_identidad per test run.
 * Must fit within the VarChar(20) column limit.
 * Uses last 8 digits of timestamp + 4 random chars = 13 chars total.
 */
function uniqueCarnet(): string {
    const ts = String(Date.now()).slice(-8) // last 8 digits
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase() // 4 chars
    return `T${ts}${rnd}` // "T" + 8 + 4 = 13 chars
}

/** Minimal signup payload */
function signupPayload(email: string) {
    return {
        nombre: 'Test',
        apellido: 'Secretario',
        correo: email,
        contrasena: 'SecurePass123!',
        telefono: '70000000',
        direccion: 'Calle Test 123',
    }
}

/** Minimal colegiado create payload */
function colegiadoPayload(carnet: string) {
    return {
        carnet_identidad: carnet,
        nombre: 'Juan',
        apellido: 'Pérez',
        correo: `colegiado_${carnet}@test.test`,
        telefono: '71234567',
        especialidades: 'Ingeniería Civil',
        fecha_inscripcion: new Date().toISOString().split('T')[0],
    }
}

/**
 * Creates a user via signup, assigns a SECRETARIO role directly in DB,
 * then logs in to obtain a valid JWT token.
 */
async function createUserWithRole(
    app: Application,
    role: 'SECRETARIO' | 'SECRETARIO_GENERAL' | 'PRESIDENTE'
): Promise<{ userId: number; token: string; email: string }> {
    const email = uniqueEmail()

    // 1. Signup
    const signupRes = await request(app)
        .post('/api/usuarios/auth/signup')
        .send(signupPayload(email))

    if (signupRes.status !== 201) {
        throw new Error(`Signup failed: ${JSON.stringify(signupRes.body)}`)
    }

    const userId: number = signupRes.body.user.id_usuario

    // 2. Assign requested role (update the existing NO_DEFINIDO role)
    await prisma.roles.updateMany({
        where: { id_usuario: userId, activo: true },
        data: { rol: role },
    })

    // 3. Login to get a fresh token with the updated role
    const loginRes = await request(app)
        .post('/api/usuarios/auth/login')
        .send({ correo: email, contrasena: 'SecurePass123!' })

    if (loginRes.status !== 200) {
        throw new Error(`Login failed: ${JSON.stringify(loginRes.body)}`)
    }

    return { userId, token: loginRes.body.token, email }
}

// ── Suite ────────────────────────────────────────────────────────────────────

describe('Colegiados Integration Tests (Req 7.1, 7.2, 7.3)', () => {
    let app: Application
    let secretarioToken: string
    let secretarioUserId: number

    /** Track created carnets and user emails for cleanup */
    const createdCarnets: string[] = []
    const createdEmails: string[] = []

    beforeAll(async () => {
        app = createTestApp()

        // Create a SECRETARIO user whose token will be used in most tests
        const { userId, token, email } = await createUserWithRole(app, 'SECRETARIO')
        secretarioToken = token
        secretarioUserId = userId
        createdEmails.push(email)
    })

    afterAll(async () => {
        // Remove created colegiados (and their audit records) to keep DB clean
        if (createdCarnets.length > 0) {
            const colegiados = await prisma.colegiados.findMany({
                where: { carnet_identidad: { in: createdCarnets } },
                select: { id_colegiado: true },
            })
            const ids = colegiados.map((c) => c.id_colegiado)

            if (ids.length > 0) {
                // Delete related records before the colegiado itself
                await prisma.documentos_colegiados.deleteMany({ where: { id_colegiado: { in: ids } } })
                await prisma.pagos_colegiados.deleteMany({ where: { id_colegiado: { in: ids } } })
                await prisma.asistencias_actividad.deleteMany({ where: { id_colegiado: { in: ids } } })
                await prisma.colegiados.deleteMany({ where: { id_colegiado: { in: ids } } })
            }
        }

        // Remove audit records created during these tests (by the test secretario user)
        if (secretarioUserId) {
            await prisma.auditoria.deleteMany({ where: { id_usuario: secretarioUserId } })
        }

        // Remove test users
        if (createdEmails.length > 0) {
            const users = await prisma.usuarios.findMany({
                where: { correo: { in: createdEmails } },
                select: { id_usuario: true },
            })
            const userIds = users.map((u) => u.id_usuario)
            if (userIds.length > 0) {
                await prisma.roles.deleteMany({ where: { id_usuario: { in: userIds } } })
            }
            await prisma.usuarios.deleteMany({ where: { correo: { in: createdEmails } } })
        }

        await prisma.$disconnect()
    })

    // ── POST /api/colegiados/colegiado/ ───────────────────────────────────────
    describe('POST /api/colegiados/colegiado/', () => {
        it('Req 7.1 — crear colegiado exitoso con rol SECRETARIO retorna 201', async () => {
            const carnet = uniqueCarnet()
            createdCarnets.push(carnet)

            const res = await request(app)
                .post('/api/colegiados/colegiado/')
                .set('Authorization', `Bearer ${secretarioToken}`)
                .send(colegiadoPayload(carnet))

            expect(res.status).toBe(201)
            expect(res.body).toHaveProperty('id_colegiado')
            expect(res.body.carnet_identidad).toBe(carnet)
            expect(res.body.nombre).toBe('Juan')
            expect(res.body.estado).toBe('ACTIVO')
        })

        it('Req 7.3 — crear colegiado exitoso crea registro en tabla auditoria', async () => {
            const carnet = uniqueCarnet()
            createdCarnets.push(carnet)

            const res = await request(app)
                .post('/api/colegiados/colegiado/')
                .set('Authorization', `Bearer ${secretarioToken}`)
                .send(colegiadoPayload(carnet))

            expect(res.status).toBe(201)

            // Verify audit record was created for this specific colegiado
            const auditRecord = await prisma.auditoria.findFirst({
                where: {
                    id_usuario: secretarioUserId,
                    modulo: 'Colegiados',
                    descripcion: { contains: res.body.nombre },
                },
                orderBy: { fecha: 'desc' },
            })

            expect(auditRecord).not.toBeNull()
            expect(auditRecord?.accion).toBe('CREÓ')
            expect(auditRecord?.descripcion).toContain('Juan')
            expect(auditRecord?.descripcion).toContain('Pérez')
        })

        it('Req 7.2 — crear colegiado con carnet_identidad duplicado retorna 400', async () => {
            const carnet = uniqueCarnet()
            createdCarnets.push(carnet)

            // First creation — should succeed
            await request(app)
                .post('/api/colegiados/colegiado/')
                .set('Authorization', `Bearer ${secretarioToken}`)
                .send(colegiadoPayload(carnet))
                .expect(201)

            // Second creation with same carnet — should fail with 400
            const res = await request(app)
                .post('/api/colegiados/colegiado/')
                .set('Authorization', `Bearer ${secretarioToken}`)
                .send(colegiadoPayload(carnet))

            expect(res.status).toBe(400)
            expect(res.body).toHaveProperty('error')
            expect(res.body.error).toMatch(/carnet de identidad/i)
        })

        it('Req 7.1 — sin token retorna 401', async () => {
            const carnet = uniqueCarnet()
            // Do NOT push to createdCarnets — this request should not create a record

            const res = await request(app)
                .post('/api/colegiados/colegiado/')
                .send(colegiadoPayload(carnet))

            expect(res.status).toBe(401)
        })
    })

    // ── GET /api/colegiados/colegiado/ ────────────────────────────────────────
    describe('GET /api/colegiados/colegiado/', () => {
        it('Req 7.4 — obtener lista de colegiados retorna 200 con array', async () => {
            const res = await request(app)
                .get('/api/colegiados/colegiado/')
                .set('Authorization', `Bearer ${secretarioToken}`)

            expect(res.status).toBe(200)
            expect(Array.isArray(res.body)).toBe(true)
        })

        it('Req 7.4 — GET lista sin token retorna 401', async () => {
            const res = await request(app).get('/api/colegiados/colegiado/')

            expect(res.status).toBe(401)
        })
    })
})
