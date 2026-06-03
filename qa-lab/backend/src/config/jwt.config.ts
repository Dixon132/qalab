import { env } from './env'

/**
 * Configuración JWT para el Backend simulado CDPLP.
 *
 * Req 5.9: El JWT SHALL tener una expiración de 8 horas desde su emisión.
 * El costo de bcrypt debe ser mínimo 10 rondas (ver auth.service.ts).
 */

/** Secreto para firmar y verificar JWT. Leído desde JWT_SECRET en .env. */
export const JWT_SECRET: string = env.JWT_SECRET

/** Tiempo de expiración del JWT. 8 horas en formato string para jsonwebtoken. */
export const JWT_EXPIRATION: string = '8h'

/** Factor de costo para bcrypt. Mínimo 10 según Req 5.3. */
export const BCRYPT_SALT_ROUNDS: number = 10
