/**
 * Integration tests for Auth endpoints (Task 4.6)
 *
 * Tests use Supertest against a real Express app with auth routes mounted
 * and a real test database (configured via DATABASE_URL env var).
 *
 * Covered cases:
 *  - Signup exitoso → 201 { user, token }
 *  - Signup correo duplicado → 400 "Ya existe"     (Req 5.2)
 *  - Login correo inexistente → 401                 (Req 5.6)
 *  - Login contraseña incorrecta → 401              (Req 5.7)
 *  - Login exitoso → 200 { user, token }            (Req 5.5, 5.10)
 *
 * Requirements: 5.1, 5.2, 5.5, 5.6, 5.7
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
import prisma from '../../src/database/prisma.client'

// ── Test app factory (auth routes only) ─────────────────────────────────────

function createTestApp(): Application {
    const app = express()
    app.use(cors())
    app.use(express.json({ limit: '10mb' }))
    app.use(express.urlencoded({ extended: true, limit: '10mb' }))

    // Mount auth routes at the same path used in production
    app.use('/api/usuarios/auth', authRoutes)

    // Global error handler must be last
    app.use(errorHandler)
    return app
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Generate a unique e-mail address per test run to avoid conflicts */
function uniqueEmail(): string {
    return `test_${Date.now()}_${Math.random().toString(36).slice(2)}@qalab-integration.test`
}

/** Minimal signup payload */
function signupPayload(email: string) {
    return {
        nombre: 'Test',
        apellido: 'User',
        correo: email,
        contrasena: 'SecurePass123!',
        telefono: '70000000',
        direccion: 'Calle Test 123',
    }
}

// ── Suite ────────────────────────────────────────────────────────────────────

describe('Auth Integration Tests (Req 5.1, 5.2, 5.5, 5.6, 5.7)', () => {
    let app: Application
    /** Emails created during the test run — cleaned up in afterAll */
    const createdEmails: string[] = []

    beforeAll(() => {
        app = createTestApp()
    })

    afterAll(async () => {
        // Clean up test users created during this run.
        // Delete roles first (FK → usuarios) before deleting the users themselves.
        if (createdEmails.length > 0) {
            const users = await prisma.usuarios.findMany({
                where: { correo: { in: createdEmails } },
                select: { id_usuario: true },
            })
            const userIds = users.map((u) => u.id_usuario)
            if (userIds.length > 0) {
                await prisma.roles.deleteMany({ where: { id_usuario: { in: userIds } } })
            }
            await prisma.usuarios.deleteMany({
                where: { correo: { in: createdEmails } },
            })
        }
        await prisma.$disconnect()
    })

    // ── Signup exitoso ─────────────────────────────────────────────────────────
    describe('POST /api/usuarios/auth/signup', () => {
        it('Req 5.1, 5.4 — signup exitoso retorna 201 con { user, token }', async () => {
            const email = uniqueEmail()
            createdEmails.push(email)

            const res = await request(app)
                .post('/api/usuarios/auth/signup')
                .send(signupPayload(email))

            expect(res.status).toBe(201)
            expect(res.body).toHaveProperty('user')
            expect(res.body).toHaveProperty('token')
            // User properties
            expect(res.body.user.correo).toBe(email)
            expect(res.body.user.estado).toBe('ACTIVO')
            // Password must NOT be exposed
            expect(res.body.user.contrase_a).toBeUndefined()
            expect(res.body.user.contrasena).toBeUndefined()
            // Token must be a non-empty string
            expect(typeof res.body.token).toBe('string')
            expect(res.body.token.length).toBeGreaterThan(0)
        })

        it('Req 5.2 — signup con correo duplicado retorna 400 con mensaje "Ya existe"', async () => {
            const email = uniqueEmail()
            createdEmails.push(email)

            // First signup — should succeed
            await request(app)
                .post('/api/usuarios/auth/signup')
                .send(signupPayload(email))
                .expect(201)

            // Second signup with the same email — should fail
            const res = await request(app)
                .post('/api/usuarios/auth/signup')
                .send(signupPayload(email))

            // Requirement 5.2 specifies HTTP 400
            expect(res.status).toBe(400)
            expect(res.body.error).toBe('Ya existe')
        })
    })

    // ── Login ──────────────────────────────────────────────────────────────────
    describe('POST /api/usuarios/auth/login', () => {
        it('Req 5.6 — login con correo inexistente retorna 401', async () => {
            const res = await request(app)
                .post('/api/usuarios/auth/login')
                .send({
                    correo: `nonexistent_${Date.now()}@qalab-integration.test`,
                    contrasena: 'AnyPassword123!',
                })

            expect(res.status).toBe(401)
        })

        it('Req 5.7 — login con contraseña incorrecta retorna 401', async () => {
            const email = uniqueEmail()
            createdEmails.push(email)

            // Create a user first
            await request(app)
                .post('/api/usuarios/auth/signup')
                .send(signupPayload(email))
                .expect(201)

            const res = await request(app)
                .post('/api/usuarios/auth/login')
                .send({
                    correo: email,
                    contrasena: 'WrongPassword999!',
                })

            expect(res.status).toBe(401)
        })

        it('Req 5.5, 5.10 — login exitoso retorna 200 con { user, token }', async () => {
            const email = uniqueEmail()
            createdEmails.push(email)
            const password = 'SecurePass123!'

            // Create a user first
            await request(app)
                .post('/api/usuarios/auth/signup')
                .send({ ...signupPayload(email), contrasena: password })
                .expect(201)

            const res = await request(app)
                .post('/api/usuarios/auth/login')
                .send({ correo: email, contrasena: password })

            expect(res.status).toBe(200)
            expect(res.body).toHaveProperty('user')
            expect(res.body).toHaveProperty('token')
            // User in login response must match the registered user
            expect(res.body.user.correo).toBe(email)
            // Password must NOT be exposed
            expect(res.body.user.contrase_a).toBeUndefined()
            expect(res.body.user.contrasena).toBeUndefined()
            // Token must be a non-empty JWT string
            expect(typeof res.body.token).toBe('string')
            expect(res.body.token.split('.').length).toBe(3) // header.payload.signature
        })
    })
})
