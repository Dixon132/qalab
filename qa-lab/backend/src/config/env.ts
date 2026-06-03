/**
 * Validación y exportación de variables de entorno requeridas.
 *
 * Este módulo falla con un error claro en tiempo de inicio si alguna
 * variable de entorno obligatoria está ausente, evitando errores silenciosos
 * en tiempo de ejecución.
 */

interface EnvConfig {
    DATABASE_URL: string
    JWT_SECRET: string
    PORT: number
    NODE_ENV: string
    URL_TOKEN_SECRET: string
}

function requireEnv(name: string): string {
    const value = process.env[name]
    if (!value) {
        throw new Error(
            `[ENV] Variable de entorno obligatoria no definida: "${name}". ` +
            'Revisa el archivo .env en la raíz de qa-lab/.'
        )
    }
    return value
}

function loadEnv(): EnvConfig {
    // Cargar .env si no estamos en producción
    if (process.env.NODE_ENV !== 'production') {
        try {
            // dotenv es opcional; si no está instalado se ignora
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') })
        } catch {
            // dotenv no instalado; las variables deben estar en el ambiente
        }
    }

    const DATABASE_URL = requireEnv('DATABASE_URL')
    const JWT_SECRET = requireEnv('JWT_SECRET')
    const PORT_RAW = process.env.PORT ?? '3001'
    const PORT = parseInt(PORT_RAW, 10)

    if (isNaN(PORT) || PORT < 1 || PORT > 65535) {
        throw new Error(`[ENV] El valor de PORT no es válido: "${PORT_RAW}"`)
    }

    return {
        DATABASE_URL,
        JWT_SECRET,
        PORT,
        NODE_ENV: process.env.NODE_ENV ?? 'development',
        URL_TOKEN_SECRET: process.env.URL_TOKEN_SECRET ?? 'url-secret-local'
    }
}

export const env: EnvConfig = loadEnv()
