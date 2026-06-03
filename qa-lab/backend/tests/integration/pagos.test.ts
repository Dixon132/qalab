/**
 * Integration tests for Pagos endpoints (Task 8.3)
 *
 * Tests use Supertest against a minimal Express app with auth + colegiados + pagos routes
 * mounted, and a real test database configured via DATABASE_URL env var.
 *
 * Covered cases:
 *  - POST /api/colegiados/pagos/:id → 201, verifica movimiento INGRESO creado  (Req 8.1, 8.3)
 *  - PUT /api/colegiados/pagos/update/:id → 200, verifica EGRESO creado,       (Req 8.4, 8.5)
 *    INGRESO original intacto
 *  - PUT mismo pagoId ya anulado → 409 "Ya fue anulado"                         (Req 8.4)
 *
 * Requirements: 8.1, 8.3, 8.4, 8.5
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
import pagosRoutes from '../../src/modules/pagos/pagos.routes'
import prisma from '../../src/database/prisma.client'

// ── Test app factory ─────────────────────────────────────────────────────────

function createTestApp(): Application {
    const app = express()
    app.use(cors())
    app.use(express.json({ limit: '10mb' }))
    app.use(express.urlencoded({ extended: true, limit: '10mb' }))

    // Auth routes needed to obtain JWT tokens
    app.use('/api/usuarios/auth', authRoutes)

    // Colegiados routes (needed to create a colegiado in beforeAll)
    app.use('/api/colegiados/colegiado', colegiadosRoutes)

    // Pagos routes under test
    app.use('/api/colegiados/pagos', pagosRoutes)

    // Global error handler must be last
    app.use(errorHandler)
    return app
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Unique e-mail per test run */
function uniqueEmail(): string {
    return `pagos_test_${Date.now()}_${Math.random().toString(36).slice(2)}@qalab-integration.test`
}

/**
 * Unique carnet_identidad per test run.
 * Must fit within the VarChar(20) column limit.
 */
function uniqueCarnet(): string {
    const ts = String(Date.now()).slice(-8)
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase()
    return `P${ts}${rnd}` // "P" + 8 + 4 = 13 chars
}

/** Minimal signup payload */
function signupPayload(email: string) {
    return {
        nombre: 'Test',
        apellido: 'Tesorero',
        correo: email,
        contrasena: 'SecurePass123!',
        telefono: '70000001',
        direccion: 'Calle Pagos 456',
    }
}

/** Minimal pago payload */
function pagoPayload() {
    return {
        concepto: 'Colegiatura mensual integración',
        fecha_pago: new Date().toISOString().split('T')[0],
        monto: 150.00,
    }
}

/**
 * Creates a user via signup, assigns the given role directly in DB,
 * then logs in to obtain a valid JWT token.
 */
async function createUserWithRole(
    app: Application,
    role: 'TESORERO' | 'PRESIDENTE' | 'SECRETARIO'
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

describe('Pagos Integration Tests (Req 8.1, 8.3, 8.4, 8.5)', () => {
    let app: Application
    let tesoreroToken: string
    let tesoreroUserId: number
    let colegiadoId: number
    let pagoId: number

    /** Track created resources for cleanup */
    const createdEmails: string[] = []
    const createdCarnets: string[] = []
    let presupuestoCreated = false

    beforeAll(async () => {
        app = createTestApp()

        // 1. Create TESORERO user
        const { userId, token, email } = await createUserWithRole(app, 'TESORERO')
        tesoreroToken = token
        tesoreroUserId = userId
        createdEmails.push(email)

        // 2. Create a SECRETARIO user to register the colegiado
        const secretario = await createUserWithRole(app, 'SECRETARIO')
        createdEmails.push(secretario.email)

        // 3. Create a colegiado for payment tests
        const carnet = uniqueCarnet()
        createdCarnets.push(carnet)

        const colegiadoRes = await request(app)
            .post('/api/colegiados/colegiado/')
            .set('Authorization', `Bearer ${secretario.token}`)
            .send({
                carnet_identidad: carnet,
                nombre: 'Colegiado',
                apellido: 'PagosTest',
                correo: `colegiado_${carnet}@pagostest.test`,
                telefono: '72345678',
                especialidades: 'Ingeniería de Pruebas',
                fecha_inscripcion: new Date().toISOString().split('T')[0],
            })

        if (colegiadoRes.status !== 201) {
            throw new Error(`Crear colegiado fallido: ${JSON.stringify(colegiadoRes.body)}`)
        }
        colegiadoId = colegiadoRes.body.id_colegiado

        // 4. Ensure presupuesto with id=1 exists (required by pagos service)
        const existing = await prisma.presupuestos.findUnique({ where: { id_presupuesto: 1 } })
        if (!existing) {
            await prisma.presupuestos.create({
                data: {
                    id_presupuesto: 1,
                    nombre_presupuesto: 'Presupuesto General Test',
                    descripcion: 'Presupuesto creado automáticamente para tests de integración',
                    monto_total: 100000,
                    fecha_asignacion: new Date(),
                    saldo_restante: 100000,
                    estado: 'ACTIVO',
                },
            })
            presupuestoCreated = true
        }
    })

    afterAll(async () => {
        // Delete movimientos_financieros and origen_movimiento linked to pagos_colegiados of the test colegiado
        if (colegiadoId) {
            const pagos = await prisma.pagos_colegiados.findMany({
                where: { id_colegiado: colegiadoId },
                select: { id_pago: true },
            })
            const pagoIds = pagos.map((p) => p.id_pago)

            if (pagoIds.length > 0) {
                // Find all origenes linked to these pagos
                const origenes = await prisma.origen_movimiento.findMany({
                    where: { id_pago_colegiado: { in: pagoIds } },
                    select: { id_origen: true },
                })
                const origenIds = origenes.map((o) => o.id_origen)

                // Delete movimientos_financieros linked to those origenes
                if (origenIds.length > 0) {
                    await prisma.movimientos_financieros.deleteMany({
                        where: { id_origen: { in: origenIds } },
                    })
                    await prisma.origen_movimiento.deleteMany({
                        where: { id_origen: { in: origenIds } },
                    })
                }

                await prisma.pagos_colegiados.deleteMany({
                    where: { id_pago: { in: pagoIds } },
                })
            }
        }

        // Remove test colegiados
        if (createdCarnets.length > 0) {
            const cols = await prisma.colegiados.findMany({
                where: { carnet_identidad: { in: createdCarnets } },
                select: { id_colegiado: true },
            })
            const ids = cols.map((c) => c.id_colegiado)
            if (ids.length > 0) {
                await prisma.documentos_colegiados.deleteMany({ where: { id_colegiado: { in: ids } } })
                await prisma.pagos_colegiados.deleteMany({ where: { id_colegiado: { in: ids } } })
                await prisma.asistencias_actividad.deleteMany({ where: { id_colegiado: { in: ids } } })
                await prisma.colegiados.deleteMany({ where: { id_colegiado: { in: ids } } })
            }
        }

        // Remove presupuesto if we created it (only if no movimientos left)
        if (presupuestoCreated) {
            const movCount = await prisma.movimientos_financieros.count({
                where: { id_presupuesto: 1 },
            })
            if (movCount === 0) {
                await prisma.presupuestos.delete({ where: { id_presupuesto: 1 } }).catch(() => {
                    // ignore if it can't be deleted (other tests may depend on it)
                })
            }
        }

        // Remove audit records created during these tests
        const userIds: number[] = []
        if (tesoreroUserId) userIds.push(tesoreroUserId)
        if (userIds.length > 0) {
            await prisma.auditoria.deleteMany({ where: { id_usuario: { in: userIds } } })
        }

        // Remove test users
        if (createdEmails.length > 0) {
            const users = await prisma.usuarios.findMany({
                where: { correo: { in: createdEmails } },
                select: { id_usuario: true },
            })
            const ids = users.map((u) => u.id_usuario)
            if (ids.length > 0) {
                await prisma.auditoria.deleteMany({ where: { id_usuario: { in: ids } } })
                await prisma.roles.deleteMany({ where: { id_usuario: { in: ids } } })
            }
            await prisma.usuarios.deleteMany({ where: { correo: { in: createdEmails } } })
        }

        await prisma.$disconnect()
    })

    // ── POST /api/colegiados/pagos/:colegiadoId ───────────────────────────────

    describe('POST /api/colegiados/pagos/:id', () => {
        it('Req 8.1 — registrar pago exitoso retorna 201 con pago, origen y movimiento', async () => {
            const res = await request(app)
                .post(`/api/colegiados/pagos/${colegiadoId}`)
                .set('Authorization', `Bearer ${tesoreroToken}`)
                .send(pagoPayload())

            expect(res.status).toBe(201)
            expect(res.body).toHaveProperty('pago')
            expect(res.body).toHaveProperty('movimiento')
            expect(res.body.pago.estado_pago).toBe('REALIZADO')
            expect(res.body.pago.id_colegiado).toBe(colegiadoId)

            // Save pagoId for subsequent anular tests
            pagoId = res.body.pago.id_pago
        })

        it('Req 8.3 — registrar pago crea movimiento INGRESO en movimientos_financieros', async () => {
            // Verify the INGRESO movement was persisted in DB
            const movimiento = await prisma.movimientos_financieros.findFirst({
                where: {
                    id_presupuesto: 1,
                    tipo_movimiento: 'INGRESO',
                    categoria: 'Colegiatura',
                    descripcion: 'Colegiatura mensual integración',
                },
                orderBy: { fecha_movimiento: 'desc' },
            })

            expect(movimiento).not.toBeNull()
            expect(movimiento?.tipo_movimiento).toBe('INGRESO')
            expect(movimiento?.categoria).toBe('Colegiatura')
            expect(Number(movimiento?.monto)).toBe(150.00)
        })

        it('Req 8.1 — registrar pago sin token retorna 401', async () => {
            const res = await request(app)
                .post(`/api/colegiados/pagos/${colegiadoId}`)
                .send(pagoPayload())

            expect(res.status).toBe(401)
        })
    })

    // ── PUT /api/colegiados/pagos/update/:pagoId ──────────────────────────────

    describe('PUT /api/colegiados/pagos/update/:id', () => {
        it('Req 8.4, 8.5 — anular pago retorna 200, crea EGRESO y deja INGRESO original intacto', async () => {
            // Count existing INGRESOs before anulación
            const ingresoAntes = await prisma.movimientos_financieros.count({
                where: { id_presupuesto: 1, tipo_movimiento: 'INGRESO' },
            })

            const res = await request(app)
                .put(`/api/colegiados/pagos/update/${pagoId}`)
                .set('Authorization', `Bearer ${tesoreroToken}`)

            expect(res.status).toBe(200)
            expect(res.body).toHaveProperty('pago')
            expect(res.body).toHaveProperty('movimiento')
            expect(res.body.pago.estado_pago).toBe('ANULADO')
            expect(res.body.movimiento.tipo_movimiento).toBe('EGRESO')
            expect(res.body.movimiento.categoria).toBe('Anulación de Colegiatura')

            // Verify EGRESO was created in DB
            const egreso = await prisma.movimientos_financieros.findFirst({
                where: {
                    id_presupuesto: 1,
                    tipo_movimiento: 'EGRESO',
                    categoria: 'Anulación de Colegiatura',
                },
                orderBy: { fecha_movimiento: 'desc' },
            })
            expect(egreso).not.toBeNull()

            // Req 8.5: INGRESO original must still be present (count unchanged)
            const ingresoDespues = await prisma.movimientos_financieros.count({
                where: { id_presupuesto: 1, tipo_movimiento: 'INGRESO' },
            })
            expect(ingresoDespues).toBe(ingresoAntes)
        })

        it('Req 8.4 — anular pago ya anulado retorna 409 con mensaje "Ya fue anulado"', async () => {
            const res = await request(app)
                .put(`/api/colegiados/pagos/update/${pagoId}`)
                .set('Authorization', `Bearer ${tesoreroToken}`)

            expect(res.status).toBe(409)
            expect(res.body).toHaveProperty('error')
            expect(res.body.error).toMatch(/ya fue anulado/i)
        })

        it('Req 8.4 — anular pago sin token retorna 401', async () => {
            const res = await request(app)
                .put(`/api/colegiados/pagos/update/${pagoId}`)

            expect(res.status).toBe(401)
        })
    })
})
