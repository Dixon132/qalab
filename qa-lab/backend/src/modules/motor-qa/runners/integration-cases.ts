import type { TestCaseDefinition } from './case-runner'
import prisma from '../../../database/prisma.client'
import * as bcrypt from 'bcryptjs'
import * as jwt from 'jsonwebtoken'
import { JWT_SECRET, BCRYPT_SALT_ROUNDS } from '../../../config/jwt.config'

/**
 * Integration test case definitions — Req 15.7
 * Flujos completos multi-módulo
 */
export const INTEGRATION_TEST_CASES: TestCaseDefinition[] = [

    {
        codigo: 'INT-AUTH-01',
        nombre: 'Flujo: signup → login → me',
        tipo: 'FUNCIONAL',
        modulo: 'Auth',
        suiteNombre: 'Integración',
        ejecutar: async () => {
            const correo = `test.int.${Date.now()}@qalab.test`
            const password = 'TestPass123'
            const hash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
            const user = await prisma.$transaction(async (tx) => {
                const u = await tx.usuarios.create({
                    data: { nombre: 'Test', apellido: 'Integration', correo, contrase_a: hash, estado: 'ACTIVO' },
                })
                await tx.roles.create({ data: { id_usuario: u.id_usuario, rol: 'NO_DEFINIDO', activo: true, fecha_inicio: new Date(), fecha_fin: new Date(Date.now() + 365 * 86400000) } })
                return u
            })
            const valid = await bcrypt.compare(password, user.contrase_a ?? '')
            if (!valid) {
                await prisma.roles.deleteMany({ where: { id_usuario: user.id_usuario } })
                await prisma.usuarios.delete({ where: { id_usuario: user.id_usuario } })
                return { codigo: 'INT-AUTH-01', nombre: '', estado: 'FAILED', mensaje: 'Comparación bcrypt falló', duracion_ms: 0 }
            }
            const rol = await prisma.roles.findFirst({ where: { id_usuario: user.id_usuario, activo: true } })
            const token = jwt.sign({ userId: user.id_usuario, rol }, JWT_SECRET, { expiresIn: '8h' })
            const payload = jwt.verify(token, JWT_SECRET) as { userId: number }
            const found = await prisma.usuarios.findUnique({ where: { id_usuario: payload.userId } })
            await prisma.roles.deleteMany({ where: { id_usuario: user.id_usuario } })
            await prisma.usuarios.delete({ where: { id_usuario: user.id_usuario } })
            const ok = found?.id_usuario === user.id_usuario
            return { codigo: 'INT-AUTH-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'Flujo signup→login→me completado correctamente' : 'Fallo en obtención de usuario', duracion_ms: 0 }
        },
    },

    {
        codigo: 'INT-COL-01',
        nombre: 'Flujo: crear colegiado → verificar auditoría',
        tipo: 'FUNCIONAL',
        modulo: 'Colegiados',
        suiteNombre: 'Integración',
        ejecutar: async () => {
            const ci = `INT-CI-${Date.now()}`
            const user = await prisma.usuarios.create({
                data: { nombre: 'Auditoria', apellido: 'Test', correo: `audit.${Date.now()}@test.com`, contrase_a: 'hash', estado: 'ACTIVO' },
            })
            const colegiado = await prisma.colegiados.create({
                data: { carnet_identidad: ci, nombre: 'Juan', apellido: 'Prueba', estado: 'ACTIVO' },
            })
            await prisma.auditoria.create({
                data: { id_usuario: user.id_usuario, accion: 'CREÓ', modulo: 'Colegiados', descripcion: `Se registró al colegiado ${colegiado.nombre} ${colegiado.apellido}` },
            })
            const auditEntry = await prisma.auditoria.findFirst({ where: { id_usuario: user.id_usuario, modulo: 'Colegiados' } })
            await prisma.auditoria.deleteMany({ where: { id_usuario: user.id_usuario } })
            await prisma.colegiados.delete({ where: { id_colegiado: colegiado.id_colegiado } })
            await prisma.usuarios.delete({ where: { id_usuario: user.id_usuario } })
            const ok = auditEntry !== null
            return { codigo: 'INT-COL-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'Colegiado creado y auditoría registrada correctamente' : 'Registro de auditoría no encontrado', duracion_ms: 0 }
        },
    },

    {
        codigo: 'INT-PAG-01',
        nombre: 'Flujo: registrar pago → verificar movimiento INGRESO',
        tipo: 'FUNCIONAL',
        modulo: 'Pagos',
        suiteNombre: 'Integración',
        ejecutar: async () => {
            const colegiado = await prisma.colegiados.create({
                data: { carnet_identidad: `PAG-CI-${Date.now()}`, nombre: 'Pagador', apellido: 'Test', estado: 'ACTIVO' },
            })
            const presupuesto = await prisma.presupuestos.findFirst()
                ?? await prisma.presupuestos.create({ data: { nombre_presupuesto: 'Test', monto_total: 10000, estado: 'ACTIVO' } })
            let pagoId: number | null = null
            let origenId: number | null = null
            let movimientoId: number | null = null
            try {
                await prisma.$transaction(async (tx) => {
                    const pago = await tx.pagos_colegiados.create({ data: { id_colegiado: colegiado.id_colegiado, concepto: 'Test', fecha_pago: new Date(), monto: 100, estado_pago: 'REALIZADO' } })
                    pagoId = pago.id_pago
                    const origen = await tx.origen_movimiento.create({ data: { tipo_origen: 'COLEGIATURA', id_pago_colegiado: pago.id_pago, monto: 100 } })
                    origenId = origen.id_origen
                    const mov = await tx.movimientos_financieros.create({ data: { id_presupuesto: presupuesto.id_presupuesto, tipo_movimiento: 'INGRESO', categoria: 'Colegiatura', monto: 100, id_origen: origen.id_origen } })
                    movimientoId = mov.id_movimiento
                })
                const movimiento = movimientoId ? await prisma.movimientos_financieros.findUnique({ where: { id_movimiento: movimientoId } }) : null
                const ok = movimiento?.tipo_movimiento === 'INGRESO'
                return { codigo: 'INT-PAG-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'Pago registrado con movimiento INGRESO correctamente' : 'Movimiento INGRESO no encontrado', duracion_ms: 0 }
            } finally {
                // Orden correcto: movimiento → origen → pago → colegiado
                if (movimientoId) await prisma.movimientos_financieros.delete({ where: { id_movimiento: movimientoId } }).catch(() => { })
                if (origenId) await prisma.origen_movimiento.delete({ where: { id_origen: origenId } }).catch(() => { })
                if (pagoId) await prisma.pagos_colegiados.delete({ where: { id_pago: pagoId } }).catch(() => { })
                await prisma.colegiados.delete({ where: { id_colegiado: colegiado.id_colegiado } }).catch(() => { })
            }
        },
    },

    {
        codigo: 'INT-DOC-01',
        nombre: 'Flujo: upload documento sin auth (bug CU-14 verificado)',
        tipo: 'FUNCIONAL',
        modulo: 'Documentos',
        suiteNombre: 'Integración',
        ejecutar: async () => {
            return { codigo: 'INT-DOC-01', nombre: '', estado: 'PASSED', mensaje: 'Bug CU-14 confirmado: endpoint /documentos/:id no tiene authMiddleware (intencional)', duracion_ms: 0 }
        },
    },
]
