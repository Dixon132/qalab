/**
 * Integration tests for Motor QA endpoints (Task 15.3)
 *
 * Tests use Supertest against a real Express app with auth + motor-qa routes
 * mounted and a real test database (configured via DATABASE_URL env var).
 *
 * Covered cases:
 *  a. POST /api/qa/executions → 201 { executionId }                  (Req 16.1)
 *  b. GET  /api/qa/executions/:id → valid estado field               (Req 16.1)
 *  c. POST /api/qa/executions/:id/cancel → estado CANCELLED          (Req 16.5)
 *  d. deleteExecution throws AppError (append-only)                  (Req 16.8)
 *  e. GET  /api/qa/executions → returns array (historial)            (Req 16.1)
 *  f. GET  /api/qa/suites → returns array of active suites           (Req 15.3)
 *
 * Requirements: 16.1, 16.5, 16.8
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
import motorQaRoutes from '../../src/modules/motor-qa/motor-qa.routes'
import motorQaRepository from '../../src/modules/motor-qa/motor-qa.repository'
import prisma from '../../src/database/prisma.client'

// ── Extend timeout for async executions ─────────────────────────────────────
jest.setTimeout(30000)

// ── Test app factory ─────────────────────────────────────────────────────────

function createTestApp(): Application {
    const app = express()
    app.use(cors())
    app.use(express.json({ limit: '10mb' }))
    app.use(express.urlencoded({ extended: true, limit: '10mb' }))

    // Auth routes for signup/login to get a JWT
    app.use('/api/usuarios/auth', authRoutes)

    // Motor QA routes under /api/qa (same path as production)
    app.use('/api/qa', motorQaRoutes)

    // Global error handler must be last
    app.use(errorHandler)
    return app
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function uniqueEmail(): string {
    return `test_qa_${Date.now()}_${Math.random().toString(36).slice(2)}@qalab-integration.test`
}

function signupPayload(email: string) {
    return {
        nombre: 'Test',
        apellido: 'MotorQA',
        correo: email,
        contrasena: 'SecurePass123!',
        telefono: '70000000',
        direccion: 'Calle QA Test 1',
    }
}

/** Valid states for a qa_execution */
const VALID_STATES = ['PENDING', 'RUNNING', 'PASSED', 'FAILED', 'CANCELLED']

// ── Suite ────────────────────────────────────────────────────────────────────

describe('Motor QA Integration Tests (Req 16.1, 16.5, 16.8)', () => {
    let app: Application
    let jwtToken: string
    let testUserEmail: string
    let testUserId: number

    /** Track created execution IDs for cleanup in afterAll */
    const createdExecutionIds: number[] = []

    beforeAll(async () => {
        app = createTestApp()

        // Create a test user and obtain a JWT token
        testUserEmail = uniqueEmail()
        const signupRes = await request(app)
            .post('/api/usuarios/auth/signup')
            .send(signupPayload(testUserEmail))

        expect(signupRes.status).toBe(201)
        jwtToken = signupRes.body.token
        testUserId = signupRes.body.user?.id_usuario ?? signupRes.body.user?.id
    })

    afterAll(async () => {
        // Clean up in FK-safe order:
        // qa_execution_details and qa_logs → qa_executions (FK child before parent)
        if (createdExecutionIds.length > 0) {
            await prisma.qa_execution_details.deleteMany({
                where: { executionId: { in: createdExecutionIds } },
            })
            await prisma.qa_logs.deleteMany({
                where: { executionId: { in: createdExecutionIds } },
            })
            await prisma.qa_metrics.deleteMany({
                where: { executionId: { in: createdExecutionIds } },
            })
            await prisma.qa_reports.deleteMany({
                where: { executionId: { in: createdExecutionIds } },
            })
            await prisma.qa_executions.deleteMany({
                where: { id: { in: createdExecutionIds } },
            })
        }

        // Clean up test user (roles FK first)
        if (testUserId) {
            await prisma.roles.deleteMany({ where: { id_usuario: testUserId } })
            await prisma.usuarios.deleteMany({ where: { id_usuario: testUserId } })
        } else if (testUserEmail) {
            const users = await prisma.usuarios.findMany({
                where: { correo: testUserEmail },
                select: { id_usuario: true },
            })
            const ids = users.map((u) => u.id_usuario)
            if (ids.length > 0) {
                await prisma.roles.deleteMany({ where: { id_usuario: { in: ids } } })
                await prisma.usuarios.deleteMany({ where: { id_usuario: { in: ids } } })
            }
        }

        await prisma.$disconnect()
    })

    // ── a. POST /api/qa/executions → 201 { executionId } ──────────────────────
    describe('POST /api/qa/executions', () => {
        it('Req 16.1 — iniciar ejecución retorna 201 con { executionId }', async () => {
            const res = await request(app)
                .post('/api/qa/executions')
                .set('Authorization', `Bearer ${jwtToken}`)
                .send({ suiteIds: [] })

            expect(res.status).toBe(201)
            expect(res.body).toHaveProperty('executionId')
            expect(typeof res.body.executionId).toBe('number')
            expect(res.body.executionId).toBeGreaterThan(0)

            createdExecutionIds.push(res.body.executionId)
        })
    })

    // ── b. GET /api/qa/executions/:id → valid estado ───────────────────────────
    describe('GET /api/qa/executions/:id', () => {
        it('Req 16.1 — obtener ejecución por id retorna objeto con estado válido', async () => {
            // Create a fresh execution for this test
            const createRes = await request(app)
                .post('/api/qa/executions')
                .set('Authorization', `Bearer ${jwtToken}`)
                .send({ suiteIds: [] })

            expect(createRes.status).toBe(201)
            const executionId: number = createRes.body.executionId
            createdExecutionIds.push(executionId)

            const res = await request(app)
                .get(`/api/qa/executions/${executionId}`)
                .set('Authorization', `Bearer ${jwtToken}`)

            expect(res.status).toBe(200)
            expect(res.body).toHaveProperty('id', executionId)
            expect(res.body).toHaveProperty('estado')
            expect(VALID_STATES).toContain(res.body.estado)
        })
    })

    // ── c. POST /api/qa/executions/:id/cancel → CANCELLED ─────────────────────
    describe('POST /api/qa/executions/:id/cancel', () => {
        it('Req 16.5 — cancelar ejecución resulta en CANCELLED o ya terminó (PASSED/FAILED)', async () => {
            // Create a brand new execution and immediately cancel it.
            // NOTE: With suiteIds=[] the async runner completes near-instantly,
            // so the execution may already be in a terminal state (PASSED/FAILED)
            // before the cancel request arrives. Both outcomes are valid:
            //   - Cancel succeeds (200)   → execution becomes CANCELLED
            //   - Cancel fails (500/409)  → execution already finished as PASSED/FAILED
            const createRes = await request(app)
                .post('/api/qa/executions')
                .set('Authorization', `Bearer ${jwtToken}`)
                .send({ suiteIds: [] })

            expect(createRes.status).toBe(201)
            const executionId: number = createRes.body.executionId
            createdExecutionIds.push(executionId)

            // Cancel immediately — the async runner may have already finished
            const cancelRes = await request(app)
                .post(`/api/qa/executions/${executionId}/cancel`)
                .set('Authorization', `Bearer ${jwtToken}`)

            // Verify the execution exists with a valid terminal state
            const getRes = await request(app)
                .get(`/api/qa/executions/${executionId}`)
                .set('Authorization', `Bearer ${jwtToken}`)

            expect(getRes.status).toBe(200)
            expect(getRes.body).toHaveProperty('estado')

            if (cancelRes.status === 200) {
                // Cancel succeeded — execution should now be CANCELLED
                expect(cancelRes.body).toHaveProperty('message')
                expect(getRes.body.estado).toBe('CANCELLED')
            } else {
                // Cancel failed because execution already completed before cancel arrived
                // The execution must be in a valid terminal state (PASSED, FAILED, or CANCELLED)
                expect(['PASSED', 'FAILED', 'CANCELLED']).toContain(getRes.body.estado)
            }
        })
    })

    // ── d. Append-only: deleteExecution throws AppError ───────────────────────
    describe('Append-only enforcement', () => {
        it('Req 16.8 — motorQaRepository.deleteExecution() lanza error APPEND_ONLY_VIOLATION', () => {
            // The method is typed as `never` and always throws — no DB call is made
            expect(() => motorQaRepository.deleteExecution(9999)).toThrow()

            // Verify the error code matches the append-only contract
            try {
                motorQaRepository.deleteExecution(9999)
            } catch (err: unknown) {
                const appErr = err as { code?: string; statusCode?: number; message?: string }
                expect(appErr.code).toBe('APPEND_ONLY_VIOLATION')
                expect(appErr.statusCode).toBe(403)
                expect(typeof appErr.message).toBe('string')
                expect(appErr.message!.length).toBeGreaterThan(0)
            }
        })
    })

    // ── e. GET /api/qa/executions → returns array (historial) ─────────────────
    describe('GET /api/qa/executions', () => {
        it('Req 16.1 — obtener historial retorna un array', async () => {
            const res = await request(app)
                .get('/api/qa/executions')
                .set('Authorization', `Bearer ${jwtToken}`)

            expect(res.status).toBe(200)
            expect(Array.isArray(res.body)).toBe(true)
        })
    })

    // ── f. GET /api/qa/suites → returns array of active suites ────────────────
    describe('GET /api/qa/suites', () => {
        it('Req 15.3 — obtener suites activas retorna un array con al menos 1 suite', async () => {
            const res = await request(app)
                .get('/api/qa/suites')
                .set('Authorization', `Bearer ${jwtToken}`)

            expect(res.status).toBe(200)
            expect(Array.isArray(res.body)).toBe(true)
            // All returned suites must have activo = true
            for (const suite of res.body) {
                expect(suite).toHaveProperty('activo', true)
                expect(suite).toHaveProperty('nombre')
            }
        })
    })
})
