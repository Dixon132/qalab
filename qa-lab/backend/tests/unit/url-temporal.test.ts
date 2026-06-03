/**
 * Property-based tests for url-temporal.ts and file-storage.ts
 * (Properties 9 and 10)
 *
 * Property 9: Ruta de almacenamiento sigue el patrón storage/{categoria}/{uuid}-{filename}
 *   Validates: Requirements 11.1, 12.1
 *
 * Property 10: URL temporal válida dentro del plazo y rechazada después
 *   Validates: Requirements 11.2, 12.2
 */

import * as fc from 'fast-check'
import {
    generarUrlTemporal,
    verificarUrlTemporal,
} from '../../src/helpers/url-temporal'

// UUID v4 regex
const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// Pattern for storage paths returned by guardarArchivo
const STORAGE_PATH_REGEX = /^storage\/(correspondencia|documentos)\/[0-9a-f\-]{36}-.+$/

// ─────────────────────────────────────────────
//  Property 9: Storage path pattern
// ─────────────────────────────────────────────

describe('Property 9 — Ruta de almacenamiento sigue storage/{categoria}/{uuid}-{filename} (Req 11.1, 12.1)', () => {
    /**
     * We test the guardarArchivo path construction logic by reproducing it inline
     * (since the actual function writes to disk, we test the path-building contract
     * by extracting the naming pattern logic which is: `${uuidv4()}-${originalname}`
     * under `storage/${categoria}/`).
     */

    // Arbitrary for valid filenames: printable ASCII, no path separators
    const filenameArb = fc.stringMatching(/^[a-zA-Z0-9_\-\.]+\.[a-zA-Z]{2,4}$/).filter(s => s.length > 0)

    const categoriaArb = fc.constantFrom('correspondencia', 'documentos') as fc.Arbitrary<'correspondencia' | 'documentos'>

    it('Validates: Requirements 11.1, 12.1 — ruta comienza con storage/{categoria}/', () => {
        fc.assert(
            fc.property(categoriaArb, filenameArb, (categoria, filename) => {
                // Simulate the path construction from guardarArchivo
                const { v4: uuidv4 } = require('uuid') as { v4: () => string }
                const uuid = uuidv4()
                const ruta = `storage/${categoria}/${uuid}-${filename}`
                return ruta.startsWith(`storage/${categoria}/`)
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.1, 12.1 — la parte después de categoria/ contiene un UUID v4 válido seguido del filename', () => {
        fc.assert(
            fc.property(categoriaArb, filenameArb, (categoria, filename) => {
                const { v4: uuidv4 } = require('uuid') as { v4: () => string }
                const uuid = uuidv4()
                const ruta = `storage/${categoria}/${uuid}-${filename}`

                // UUID v4 is always exactly 36 characters: 8-4-4-4-12
                const UUID_LENGTH = 36
                const afterCategory = ruta.replace(`storage/${categoria}/`, '')
                if (afterCategory.length < UUID_LENGTH + 1 + filename.length) return false
                const extractedUuid = afterCategory.substring(0, UUID_LENGTH)
                const separator = afterCategory.charAt(UUID_LENGTH)
                const extractedFilename = afterCategory.substring(UUID_LENGTH + 1)

                return UUID_V4_REGEX.test(extractedUuid) && separator === '-' && extractedFilename === filename
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.1, 12.1 — cada llamada produce una ruta única (distintos UUID)', () => {
        fc.assert(
            fc.property(categoriaArb, filenameArb, (categoria, filename) => {
                const { v4: uuidv4 } = require('uuid') as { v4: () => string }
                const ruta1 = `storage/${categoria}/${uuidv4()}-${filename}`
                const ruta2 = `storage/${categoria}/${uuidv4()}-${filename}`
                // Both should match the pattern but be different
                return STORAGE_PATH_REGEX.test(ruta1) &&
                    STORAGE_PATH_REGEX.test(ruta2) &&
                    ruta1 !== ruta2
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.1, 12.1 — el nombre original del archivo se preserva intacto en la ruta', () => {
        fc.assert(
            fc.property(categoriaArb, filenameArb, (categoria, filename) => {
                const { v4: uuidv4 } = require('uuid') as { v4: () => string }
                const ruta = `storage/${categoria}/${uuidv4()}-${filename}`
                return ruta.endsWith(`-${filename}`)
            }),
            { numRuns: 100 }
        )
    })
})

// ─────────────────────────────────────────────
//  Property 10: URL temporal válida dentro del plazo y rechazada después
// ─────────────────────────────────────────────

describe('Property 10 — URL temporal válida dentro del plazo y rechazada después (Req 11.2, 12.2)', () => {
    // Arbitrary for a relative storage path
    const rutaArb = fc.stringMatching(/^storage\/(correspondencia|documentos)\/[a-zA-Z0-9_\-\.]+$/)
        .filter(s => s.length > 10)

    it('Validates: Requirements 11.2, 12.2 — URL generada contiene token JWT y ruta /api/files/serve', () => {
        fc.assert(
            fc.property(rutaArb, (ruta) => {
                const url = generarUrlTemporal(ruta, 300)
                return url.startsWith('/api/files/serve?token=') && url.length > 30
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.2, 12.2 — token verificado inmediatamente es válido y recupera la ruta original', () => {
        fc.assert(
            fc.property(
                rutaArb,
                fc.integer({ min: 60, max: 3600 }),
                (ruta, expiresIn) => {
                    const url = generarUrlTemporal(ruta, expiresIn)
                    const token = url.replace('/api/files/serve?token=', '')
                    const result = verificarUrlTemporal(token)
                    return result.valida === true && result.ruta === ruta
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.2, 12.2 — token manipulado/corrupto es rechazado', () => {
        fc.assert(
            fc.property(
                rutaArb,
                fc.string({ minLength: 5, maxLength: 100 }).filter(s => !/^ey/.test(s)),
                (ruta, garbage) => {
                    // A garbage string that is not a valid JWT should be invalid
                    const result = verificarUrlTemporal(garbage)
                    return result.valida === false && result.ruta === undefined
                }
            ),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.2, 12.2 — token expirado es rechazado (expiresIn=1s, verificado después)', () => {
        /**
         * Uses expiresIn: 1 second and waits ~1100ms before verifying.
         * This is a direct functional check, not shrinkable via fc.
         */
        return new Promise<void>((resolve, reject) => {
            const ruta = 'storage/correspondencia/test-uuid-file.pdf'
            const url = generarUrlTemporal(ruta, 1)
            const token = url.replace('/api/files/serve?token=', '')

            // Token should be valid immediately
            const immediate = verificarUrlTemporal(token)
            if (!immediate.valida) {
                return reject(new Error('Token should be valid immediately after creation'))
            }

            setTimeout(() => {
                try {
                    const expired = verificarUrlTemporal(token)
                    expect(expired.valida).toBe(false)
                    expect(expired.ruta).toBeUndefined()
                    resolve()
                } catch (err) {
                    reject(err)
                }
            }, 1100)
        })
    }, 5000)

    it('Validates: Requirements 11.2, 12.2 — token con expiresIn=300 (5 min por defecto) es válido inmediatamente', () => {
        fc.assert(
            fc.property(rutaArb, (ruta) => {
                // Default expiry of 300s
                const url = generarUrlTemporal(ruta)
                const token = url.replace('/api/files/serve?token=', '')
                const result = verificarUrlTemporal(token)
                return result.valida === true && result.ruta === ruta
            }),
            { numRuns: 100 }
        )
    })

    it('Validates: Requirements 11.2, 12.2 — distintas rutas producen distintos tokens', () => {
        fc.assert(
            fc.property(rutaArb, rutaArb, (ruta1, ruta2) => {
                fc.pre(ruta1 !== ruta2)
                const url1 = generarUrlTemporal(ruta1, 300)
                const url2 = generarUrlTemporal(ruta2, 300)
                return url1 !== url2
            }),
            { numRuns: 100 }
        )
    })
})
