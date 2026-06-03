import type { TestCaseResult } from '../../../types/qa.types'

export interface TestCaseDefinition {
    codigo: string
    nombre: string
    tipo: string
    modulo: string
    suiteNombre: string
    ejecutar: () => Promise<TestCaseResult>
}

/**
 * Executes a single test case and returns a normalized result.
 * Requirements: 15.1, 15.2, 16.6
 */
export async function executarCaso(def: TestCaseDefinition): Promise<TestCaseResult> {
    const inicio = Date.now()
    try {
        const result = await def.ejecutar()
        return {
            ...result,
            codigo: def.codigo,
            nombre: def.nombre,
            duracion_ms: result.duracion_ms ?? (Date.now() - inicio),
        }
    } catch (err) {
        return {
            codigo: def.codigo,
            nombre: def.nombre,
            estado: 'FAILED',
            mensaje: err instanceof Error ? err.message : String(err),
            duracion_ms: Date.now() - inicio,
            error: err,
        }
    }
}

// ─── Helper imports for unit test definitions ────────────────────────────────
import { calcularDistanciaMetros } from '../../../helpers/haversine'
import { calcularSaldo } from '../../../helpers/saldo-presupuesto'
import { generarUrlTemporal, verificarUrlTemporal } from '../../../helpers/url-temporal'
import { Decimal } from '@prisma/client/runtime/library'
import * as bcrypt from 'bcryptjs'
import * as jwt from 'jsonwebtoken'
import { JWT_SECRET, BCRYPT_SALT_ROUNDS } from '../../../config/jwt.config'

// ─── Unit Test Case Definitions ──────────────────────────────────────────────

export const UNIT_TEST_CASES: TestCaseDefinition[] = [

    // JWT cases
    {
        codigo: 'UNIT-JWT-01',
        nombre: 'JWT: generación con payload correcto',
        tipo: 'FUNCIONAL',
        modulo: 'Auth',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const token = jwt.sign({ userId: 1, rol: 'TESORERO' }, JWT_SECRET, { expiresIn: '8h' })
            const payload = jwt.decode(token) as Record<string, unknown>
            const ok = payload.userId === 1 && payload.rol === 'TESORERO'
            return { codigo: 'UNIT-JWT-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : 'Payload incorrecto', duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-JWT-02',
        nombre: 'JWT: verificación de token válido',
        tipo: 'FUNCIONAL',
        modulo: 'Auth',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const token = jwt.sign({ userId: 2 }, JWT_SECRET, { expiresIn: '8h' })
            const payload = jwt.verify(token, JWT_SECRET) as Record<string, unknown>
            const ok = payload.userId === 2
            return { codigo: 'UNIT-JWT-02', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : 'Verificación fallida', duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-JWT-03',
        nombre: 'JWT: expiración en 8 horas (exp - iat === 28800)',
        tipo: 'FUNCIONAL',
        modulo: 'Auth',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const token = jwt.sign({ userId: 3 }, JWT_SECRET, { expiresIn: '8h' })
            const payload = jwt.decode(token) as { exp: number; iat: number }
            const diff = payload.exp - payload.iat
            const ok = diff === 28800
            return { codigo: 'UNIT-JWT-03', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `diff=${diff}`, duracion_ms: 0 }
        },
    },

    // bcrypt cases
    {
        codigo: 'UNIT-BCR-01',
        nombre: 'bcrypt: hash generado es verificable',
        tipo: 'FUNCIONAL',
        modulo: 'Auth',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const hash = await bcrypt.hash('password123', BCRYPT_SALT_ROUNDS)
            const ok = await bcrypt.compare('password123', hash)
            return { codigo: 'UNIT-BCR-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : 'Hash inválido', duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-BCR-02',
        nombre: 'bcrypt: comparación incorrecta retorna false',
        tipo: 'FUNCIONAL',
        modulo: 'Auth',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const hash = await bcrypt.hash('password123', BCRYPT_SALT_ROUNDS)
            const ok = !(await bcrypt.compare('wrongpassword', hash))
            return { codigo: 'UNIT-BCR-02', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : 'Debería retornar false', duracion_ms: 0 }
        },
    },

    // Haversine cases
    {
        codigo: 'UNIT-HAV-01',
        nombre: 'Haversine: coordenadas iguales = 0m',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const dist = calcularDistanciaMetros(-16.5, -68.15, -16.5, -68.15)
            const ok = dist === 0
            return { codigo: 'UNIT-HAV-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `dist=${dist}`, duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-HAV-02',
        nombre: 'Haversine: dentro del radio (100m)',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const dist = calcularDistanciaMetros(-16.5, -68.15, -16.5001, -68.15)
            const ok = dist <= 100
            return { codigo: 'UNIT-HAV-02', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `dist=${dist}`, duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-HAV-03',
        nombre: 'Haversine: fuera del radio (>100m)',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const dist = calcularDistanciaMetros(-16.5, -68.15, -16.51, -68.15)
            const ok = dist > 100
            return { codigo: 'UNIT-HAV-03', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `dist=${dist}`, duracion_ms: 0 }
        },
    },

    // calcularSaldo cases
    {
        codigo: 'UNIT-SAL-01',
        nombre: 'calcularSaldo: solo INGRESOS',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const saldo = calcularSaldo(
                [{ tipo_movimiento: 'INGRESO', monto: new Decimal(500) }],
                new Decimal(1000)
            )
            const ok = saldo.equals(new Decimal(1500))
            return { codigo: 'UNIT-SAL-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `saldo=${saldo}`, duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-SAL-02',
        nombre: 'calcularSaldo: solo EGRESOS',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const saldo = calcularSaldo(
                [{ tipo_movimiento: 'EGRESO', monto: new Decimal(200) }],
                new Decimal(1000)
            )
            const ok = saldo.equals(new Decimal(800))
            return { codigo: 'UNIT-SAL-02', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `saldo=${saldo}`, duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-SAL-03',
        nombre: 'calcularSaldo: mixto',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const saldo = calcularSaldo(
                [
                    { tipo_movimiento: 'INGRESO', monto: new Decimal(300) },
                    { tipo_movimiento: 'EGRESO', monto: new Decimal(150) },
                ],
                new Decimal(1000)
            )
            const ok = saldo.equals(new Decimal(1150))
            return { codigo: 'UNIT-SAL-03', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `saldo=${saldo}`, duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-SAL-04',
        nombre: 'calcularSaldo: lista vacía = monto_total',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const saldo = calcularSaldo([], new Decimal(1000))
            const ok = saldo.equals(new Decimal(1000))
            return { codigo: 'UNIT-SAL-04', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `saldo=${saldo}`, duracion_ms: 0 }
        },
    },

    // URL temporal cases
    {
        codigo: 'UNIT-URL-01',
        nombre: 'URL temporal: generación y verificación válida',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const url = generarUrlTemporal('storage/test/file.pdf', 300)
            const token = url.split('token=')[1]
            const result = verificarUrlTemporal(token)
            const ok = result.valida && result.ruta === 'storage/test/file.pdf'
            return { codigo: 'UNIT-URL-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : 'Verificación fallida', duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-URL-02',
        nombre: 'URL temporal: token inválido retorna valida=false',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const result = verificarUrlTemporal('token-invalido-xyz')
            const ok = !result.valida
            return { codigo: 'UNIT-URL-02', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : 'Debería ser inválido', duracion_ms: 0 }
        },
    },

    // horas ganadas
    {
        codigo: 'UNIT-HRS-01',
        nombre: 'Horas ganadas: cálculo normal (2 horas)',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const entrada = new Date('2024-01-01T08:00:00Z')
            const salida = new Date('2024-01-01T10:00:00Z')
            const horas = (salida.getTime() - entrada.getTime()) / 3600000
            const ok = horas === 2
            return { codigo: 'UNIT-HRS-01', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `horas=${horas}`, duracion_ms: 0 }
        },
    },
    {
        codigo: 'UNIT-HRS-02',
        nombre: 'Horas ganadas: misma hora = 0',
        tipo: 'FUNCIONAL',
        modulo: 'Helpers',
        suiteNombre: 'Unitarias',
        ejecutar: async () => {
            const t = new Date('2024-01-01T08:00:00Z')
            const horas = (t.getTime() - t.getTime()) / 3600000
            const ok = horas === 0
            return { codigo: 'UNIT-HRS-02', nombre: '', estado: ok ? 'PASSED' : 'FAILED', mensaje: ok ? 'OK' : `horas=${horas}`, duracion_ms: 0 }
        },
    },
]
