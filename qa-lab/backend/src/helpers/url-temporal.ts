/**
 * Temporary URL generation and verification using JWT.
 * Requirements: 11.2, 12.2
 *
 * Uses URL_TOKEN_SECRET env var (defaults to 'url-secret-local' for local dev).
 */
import * as jwt from 'jsonwebtoken'

const URL_SECRET = process.env.URL_TOKEN_SECRET ?? 'url-secret-local'

/**
 * Generates a signed temporary URL for accessing a local file.
 *
 * @param rutaRelativa - Relative file path (e.g. 'storage/correspondencia/uuid-file.pdf')
 * @param expiresInSeconds - Token expiration time in seconds (default: 300 = 5 minutes)
 * @returns Signed URL in the format `/api/files/serve?token=<jwt>`
 */
export function generarUrlTemporal(
    rutaRelativa: string,
    expiresInSeconds = 300
): string {
    const token = jwt.sign({ ruta: rutaRelativa }, URL_SECRET, {
        expiresIn: expiresInSeconds,
    })
    return `/api/files/serve?token=${token}`
}

/**
 * Verifies a temporary URL token and returns the associated route if valid.
 *
 * @param token - JWT token string to verify
 * @returns `{ valida: true, ruta }` if valid; `{ valida: false }` if expired or invalid
 */
export function verificarUrlTemporal(token: string): { valida: boolean; ruta?: string } {
    try {
        const payload = jwt.verify(token, URL_SECRET) as { ruta: string }
        return { valida: true, ruta: payload.ruta }
    } catch {
        return { valida: false }
    }
}
