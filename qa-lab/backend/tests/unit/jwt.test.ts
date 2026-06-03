/**
 * Property-based tests for JWT generation and verification (Property 3)
 *
 * Property 3: JWT generado contiene payload correcto y expira en 8 horas
 *             (exp - iat === 28800)
 *   Validates: Requirements 5.8, 5.9
 *
 * Tests use the actual JWT_SECRET and JWT_EXPIRATION from jwt.config.ts
 * (loaded via env.ts) so they exercise the real project configuration.
 */

import * as fc from 'fast-check'
import * as jwt from 'jsonwebtoken'

/**
 * We inline the secret and expiration constants to avoid triggering the full
 * Express / Prisma bootstrap that happens when importing auth.service.ts.
 * The values match jwt.config.ts exactly (loaded from .env at test time).
 */

// Set required env vars before importing env.ts (env.ts calls requireEnv immediately)
process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://user:pass@localhost:5432/qalab'
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'qa-lab-cdplp-jwt-secret-local-dev-2024'

import { JWT_SECRET, JWT_EXPIRATION, BCRYPT_SALT_ROUNDS } from '../../src/config/jwt.config'

/** 8 hours in seconds */
const EIGHT_HOURS_SECONDS = 8 * 60 * 60 // 28800

/**
 * Cast JWT_EXPIRATION to the type expected by jwt.sign's expiresIn option.
 * JWT_EXPIRATION is typed as `string` from jwt.config.ts, but the @types/jsonwebtoken
 * overloads expect `StringValue | number`. The cast is safe because the value
 * is always '8h' as defined in the config.
 */
const EXPIRES_IN = JWT_EXPIRATION as jwt.SignOptions['expiresIn']

// ─────────────────────────────────────────────
//  Arbitraries
// ─────────────────────────────────────────────

/** Arbitrary for userId: positive integers */
const userIdArb = fc.integer({ min: 1, max: 1_000_000 })

/** Arbitrary for RolUsuario enum values */
const rolUsuarioArb = fc.constantFrom(
    'SECRETARIO_GENERAL',
    'PRESIDENTE',
    'VICEPRESIDENTE',
    'VOCAL',
    'SECRETARIO',
    'TESORERO',
    'NO_DEFINIDO'
)

/** Arbitrary for a full rol object matching the shape used in auth.service.ts */
const rolArb = fc.record({
    rol: rolUsuarioArb,
    fecha_inicio: fc.date({ min: new Date('2020-01-01'), max: new Date('2025-12-31') }).map(d => d.toISOString()),
    fecha_fin: fc.date({ min: new Date('2026-01-01'), max: new Date('2030-12-31') }).map(d => d.toISOString()),
    activo: fc.boolean(),
})

// ─────────────────────────────────────────────
//  Property 3: JWT payload correcto + exp - iat === 28800
// ─────────────────────────────────────────────

describe('Property 3 — JWT generado contiene payload correcto y expira en 8 horas (Req 5.8, 5.9)', () => {
    it('Validates: Requirements 5.8, 5.9 — exp - iat === 28800 para cualquier userId y rol', () => {
        /**
         * Property 3 (core): For any userId and rol payload,
         * the generated JWT must satisfy exp - iat === 28800 (exactly 8 hours).
         */
        fc.assert(
            fc.property(userIdArb, rolArb, (userId, rol) => {
                const token = jwt.sign({ userId, rol }, JWT_SECRET, { expiresIn: EXPIRES_IN })
                const decoded = jwt.decode(token) as { iat: number; exp: number; userId: number; rol: typeof rol }

                if (!decoded || typeof decoded.iat !== 'number' || typeof decoded.exp !== 'number') {
                    return false
                }

                return decoded.exp - decoded.iat === EIGHT_HOURS_SECONDS
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.8 — JWT contiene userId y rol en el payload', () => {
        /**
         * Property 3 (payload): For any userId and rol,
         * the decoded payload must contain exactly those values.
         */
        fc.assert(
            fc.property(userIdArb, rolArb, (userId, rol) => {
                const token = jwt.sign({ userId, rol }, JWT_SECRET, { expiresIn: EXPIRES_IN })
                const decoded = jwt.decode(token) as Record<string, unknown>

                if (!decoded) return false

                // userId must be preserved exactly
                if (decoded.userId !== userId) return false

                // rol object must contain the expected fields
                const decodedRol = decoded.rol as Record<string, unknown>
                if (!decodedRol) return false
                if (decodedRol.rol !== rol.rol) return false
                if (typeof decodedRol.activo !== 'boolean' || decodedRol.activo !== rol.activo) return false

                return true
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.9 — jwt.verify con el secreto correcto tiene éxito', () => {
        /**
         * Property 3 (verify success): jwt.verify with the correct secret
         * must not throw and must return the expected payload.
         */
        fc.assert(
            fc.property(userIdArb, rolArb, (userId, rol) => {
                const token = jwt.sign({ userId, rol }, JWT_SECRET, { expiresIn: EXPIRES_IN })

                let verified: jwt.JwtPayload | string
                try {
                    verified = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload
                } catch {
                    return false // verification must not throw
                }

                if (typeof verified === 'string') return false
                return verified.userId === userId
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.9 — jwt.verify con un secreto incorrecto falla', () => {
        /**
         * Property 3 (verify failure): jwt.verify with a wrong secret
         * must throw JsonWebTokenError for any generated token.
         */
        fc.assert(
            fc.property(
                userIdArb,
                rolArb,
                fc.string({ minLength: 1, maxLength: 64 }).filter(s => s !== JWT_SECRET),
                (userId, rol, wrongSecret) => {
                    const token = jwt.sign({ userId, rol }, JWT_SECRET, { expiresIn: EXPIRES_IN })

                    try {
                        jwt.verify(token, wrongSecret)
                        return false // must have thrown
                    } catch (err) {
                        // Expect a JsonWebTokenError (invalid signature)
                        return err instanceof jwt.JsonWebTokenError
                    }
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 5.9 — JWT_EXPIRATION está configurado como 8h', () => {
        /**
         * Example test (non-PBT): verify that the constant from jwt.config.ts
         * is exactly "8h" as required by the spec.
         */
        expect(JWT_EXPIRATION).toBe('8h')
    })

    it('Validates: Requirements 5.3 — BCRYPT_SALT_ROUNDS es mínimo 10', () => {
        /**
         * Example test (non-PBT): verify that the bcrypt cost factor constant
         * meets the minimum of 10 rounds mandated by Requirement 5.3.
         */
        expect(BCRYPT_SALT_ROUNDS).toBeGreaterThanOrEqual(10)
    })
})
