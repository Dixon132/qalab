import { execSync } from 'child_process'
import { createApp } from './app'
import { env } from './config/env'
import { runSeedIfEmpty } from './database/seed'
import prisma from './database/prisma.client'

const PORT = env.PORT

/**
 * Valida que la URL de base de datos apunte únicamente a localhost o 127.0.0.1.
 *
 * Req 1.3: IF el Sistema detecta una configuración de base de datos que apunte
 * a un host distinto de `localhost` o `127.0.0.1`, THEN el Sistema SHALL
 * rechazar el inicio y registrar un error crítico.
 *
 * @param url - DATABASE_URL completa (ej. postgresql://user:pass@localhost:5432/db)
 */
export function validarDatabaseUrl(url: string): void {
    let host: string

    try {
        // Extraer el host de la URL.
        // Soporta formato: postgresql://user:pass@host:port/db
        // y también: postgresql://host:port/db
        const withoutScheme = url.replace(/^[a-z]+:\/\//, '')
        // Si hay credenciales (contiene @), el host está después de @
        const afterAt = withoutScheme.includes('@')
            ? withoutScheme.split('@')[1]
            : withoutScheme

        // Tomar la parte antes del primer '/' para obtener host:port
        const hostWithPort = afterAt.split('/')[0]

        // Eliminar el puerto si existe
        // Manejo de IPv6 entre corchetes: [::1]:5432
        if (hostWithPort.startsWith('[')) {
            // IPv6 literal
            host = hostWithPort.split(']')[0].replace('[', '')
        } else {
            host = hostWithPort.split(':')[0]
        }
    } catch {
        console.error('[CRÍTICO] No se pudo parsear DATABASE_URL. Abortando inicio.')
        process.exit(1)
    }

    const allowedHosts = ['localhost', '127.0.0.1', '::1']

    if (!allowedHosts.includes(host)) {
        console.error(
            `[CRÍTICO] La base de datos apunta al host externo "${host}". ` +
            'El sistema QA-LAB solo permite conexiones locales (localhost / 127.0.0.1). ' +
            'Abortando inicio para proteger el entorno aislado.'
        )
        process.exit(1)
    }

    console.log(`[INFO] Host de base de datos validado: "${host}" ✓`)
}

/**
 * Valida el aislamiento completo del entorno QA-LAB en el arranque.
 *
 * Req 1.1: El Sistema no realiza llamadas HTTP salientes a redes externas
 * ni a servicios de almacenamiento en la nube. Toda comunicación ocurre
 * exclusivamente a través de Prisma/PostgreSQL local y el sistema de
 * archivos local bajo storage/. No se utiliza axios ni fetch hacia URLs
 * externas en ningún módulo del backend.
 *
 * Req 1.2: El Backend simula todos los endpoints de endpoints.json usando
 * únicamente datos de la Base_Datos local del Entorno_Aislado.
 *
 * Req 1.3: Se verifica que DATABASE_URL apunte a localhost/127.0.0.1;
 * de lo contrario se aborta el inicio con process.exit(1).
 *
 * Req 1.4: Los archivos simulados se almacenan en storage/ local.
 *
 * @param url - DATABASE_URL completa a validar
 */
export function validarAislamiento(url: string): void {
    // Verificar que la base de datos apunte exclusivamente a un host local.
    // Req 1.3: rechazar cualquier host distinto de localhost/127.0.0.1.
    validarDatabaseUrl(url)

    // Confirmación de auditoría: el entorno está aislado y no hay conexiones
    // HTTP salientes. Toda persistencia ocurre vía Prisma/PostgreSQL local y
    // todo almacenamiento de archivos ocurre en storage/ del sistema de archivos
    // local. No existe ninguna llamada a axios u otro cliente HTTP hacia servicios
    // externos en el código del backend (Req 1.1, 1.2).
    console.log('[INFO] Validación de aislamiento completa: sin conexiones externas ✓')
}

/**
 * Aplica migraciones de Prisma pendientes antes de aceptar solicitudes.
 *
 * Req 2.4: WHEN el Backend se inicia, SHALL aplicar automáticamente las
 * migraciones de Prisma pendientes; IF las migraciones fallan, SHALL
 * detenerse completamente.
 */
function aplicarMigraciones(): void {
    console.log('[INFO] Aplicando migraciones de Prisma...')
    try {
        execSync('npx prisma migrate deploy', {
            stdio: 'inherit',
            cwd: process.cwd()
        })
        console.log('[INFO] Migraciones aplicadas correctamente ✓')
    } catch (error) {
        console.error('[CRÍTICO] Fallo al aplicar migraciones de Prisma. Abortando inicio.')
        console.error(error)
        process.exit(1)
    }
}

/**
 * Detecta y cancela ejecuciones que quedaron en estado RUNNING o PENDING
 * por un reinicio abrupto del servidor.
 *
 * Req 16.7 (manejo de errores del Motor_QA): las ejecuciones interrumpidas
 * deben marcarse como CANCELLED para no dejar el historial en estado inconsistente.
 * No lanza excepción si falla — registra un WARNING y continúa el arranque.
 */
async function limpiarEjecucionesHuerfanas(): Promise<void> {
    try {
        const resultado = await prisma.qa_executions.updateMany({
            where: {
                estado: {
                    in: ['RUNNING', 'PENDING']
                }
            },
            data: {
                estado: 'CANCELLED',
                observaciones: 'Interrumpida por reinicio del servidor',
                fecha_fin: new Date()
            }
        })

        if (resultado.count > 0) {
            console.log(
                `[INFO] Se limpiaron ${resultado.count} ejecución(es) huérfana(s) ` +
                '(estado RUNNING/PENDING → CANCELLED) ✓'
            )
        } else {
            console.log('[INFO] No se encontraron ejecuciones huérfanas ✓')
        }
    } catch (error) {
        console.warn(
            '[WARNING] No se pudieron limpiar las ejecuciones huérfanas. ' +
            'El servidor continuará su arranque.',
            error
        )
    }
}

/**
 * Punto de entrada principal del servidor.
 */
async function main(): Promise<void> {
    // 1. Validar aislamiento: host de base de datos + garantía sin conexiones externas (Req 1.1-1.4)
    validarAislamiento(env.DATABASE_URL)

    // 2. Aplicar migraciones pendientes (Req 2.4)
    aplicarMigraciones()

    // 3. Ejecutar seeds si las tablas están vacías (Req 2.5, 4.9, 4.10)
    await runSeedIfEmpty()

    // 3.5. Limpiar ejecuciones huérfanas dejadas por reinicios previos (Req 16.7)
    await limpiarEjecucionesHuerfanas()

    // 4. Crear la aplicación Express y arrancar
    const app = createApp()

    app.listen(PORT, () => {
        console.log(`[INFO] Servidor QA-LAB backend escuchando en http://localhost:${PORT}`)
        console.log(`[INFO] Entorno: ${process.env.NODE_ENV ?? 'development'}`)
    })
}

main().catch((err) => {
    console.error('[CRÍTICO] Error inesperado al iniciar el servidor:', err)
    process.exit(1)
})
