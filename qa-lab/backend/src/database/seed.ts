import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const QA_SUITES = [
    { nombre: 'Unitarias', descripcion: 'Pruebas unitarias de funciones puras y helpers' },
    { nombre: 'Integración', descripcion: 'Pruebas de flujos completos multi-módulo' },
    { nombre: 'Sistema', descripcion: 'Pruebas E2E de los 15 casos de uso CDPLP' },
    { nombre: 'Smoke', descripcion: 'Verificación rápida de disponibilidad de módulos' },
    { nombre: 'Rendimiento', descripcion: 'Medición de tiempos de respuesta secuenciales' },
    { nombre: 'Carga', descripcion: 'Pruebas con 10/25/50 usuarios simultáneos' },
    { nombre: 'Estrés', descripcion: 'Pruebas escalonadas 10/25/50/100/200 usuarios' },
]

const QA_SETTINGS = [
    { clave: 'load_default_users', valor: '10', descripcion: 'Usuarios simultáneos por defecto en pruebas de carga' },
    { clave: 'stress_default_limit', valor: '200', descripcion: 'Límite máximo de usuarios en pruebas de estrés' },
    { clave: 'default_timeout', valor: '30000', descripcion: 'Timeout por defecto por caso de prueba (ms)' },
]

// ─── Test case definitions per suite ─────────────────────────────────────────

const UNIT_CASES = [
    { codigo: 'UNIT-JWT-01', nombre: 'JWT: generación con payload correcto', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'UNIT-JWT-02', nombre: 'JWT: verificación de token válido', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'UNIT-JWT-03', nombre: 'JWT: expiración en 8 horas (exp-iat=28800)', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'UNIT-BCR-01', nombre: 'bcrypt: hash generado es verificable', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'UNIT-BCR-02', nombre: 'bcrypt: comparación incorrecta retorna false', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'UNIT-HAV-01', nombre: 'Haversine: coordenadas iguales = 0m', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-HAV-02', nombre: 'Haversine: dentro del radio (100m)', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-HAV-03', nombre: 'Haversine: fuera del radio (>100m)', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-SAL-01', nombre: 'calcularSaldo: solo INGRESOS', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-SAL-02', nombre: 'calcularSaldo: solo EGRESOS', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-SAL-03', nombre: 'calcularSaldo: mixto INGRESO+EGRESO', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-SAL-04', nombre: 'calcularSaldo: lista vacía = monto_total', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-URL-01', nombre: 'URL temporal: generación y verificación', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-URL-02', nombre: 'URL temporal: token inválido → valida=false', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-HRS-01', nombre: 'Horas ganadas: cálculo normal (2 horas)', tipo: 'FUNCIONAL', modulo: 'Helpers' },
    { codigo: 'UNIT-HRS-02', nombre: 'Horas ganadas: misma hora = 0', tipo: 'FUNCIONAL', modulo: 'Helpers' },
]

const INTEGRATION_CASES = [
    { codigo: 'INT-AUTH-01', nombre: 'Flujo: signup → login → me', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'INT-COL-01', nombre: 'Flujo: crear colegiado → verificar auditoría', tipo: 'FUNCIONAL', modulo: 'Colegiados' },
    { codigo: 'INT-PAG-01', nombre: 'Flujo: registrar pago → verificar movimiento INGRESO', tipo: 'FUNCIONAL', modulo: 'Pagos' },
    { codigo: 'INT-DOC-01', nombre: 'Flujo: upload documento sin auth (bug CU-14 verificado)', tipo: 'FUNCIONAL', modulo: 'Documentos' },
]

const SYSTEM_CASES = [
    { codigo: 'CU-01', nombre: 'Signup completo → usuario creado con rol NO_DEFINIDO', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'CU-02', nombre: 'Login con credenciales válidas → JWT con payload correcto', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'CU-03', nombre: 'Crear colegiado con rol SECRETARIO → auditoría creada', tipo: 'FUNCIONAL', modulo: 'Colegiados' },
    { codigo: 'CU-04', nombre: 'Registrar pago → transacción atómica con movimiento INGRESO', tipo: 'FUNCIONAL', modulo: 'Pagos' },
    { codigo: 'CU-05', nombre: 'Anular pago → movimiento EGRESO creado, INGRESO intacto', tipo: 'FUNCIONAL', modulo: 'Pagos' },
    { codigo: 'CU-06', nombre: 'Crear actividad social sin token → 201 (bug documentado)', tipo: 'FUNCIONAL', modulo: 'Actividades Sociales' },
    { codigo: 'CU-07', nombre: 'Marcar entrada GPS dentro del radio → hora_entrada registrada', tipo: 'FUNCIONAL', modulo: 'Actividades Sociales' },
    { codigo: 'CU-08', nombre: 'Registrar en actividad institucional con costo → tx atómica', tipo: 'FUNCIONAL', modulo: 'Actividades Institucionales' },
    { codigo: 'CU-09', nombre: 'Crear actividad institucional con rol SEC_GENERAL → 201', tipo: 'FUNCIONAL', modulo: 'Actividades Institucionales' },
    { codigo: 'CU-10', nombre: 'Subir correspondencia → archivo en storage/correspondencia/', tipo: 'FUNCIONAL', modulo: 'Correspondencia' },
    { codigo: 'CU-11', nombre: 'Consultar movimientos → saldo_calculado dinámico', tipo: 'FUNCIONAL', modulo: 'Tesorería' },
    { codigo: 'CU-12', nombre: 'Generar reporte PDF → tipo MIME correcto', tipo: 'FUNCIONAL', modulo: 'Reportes' },
    { codigo: 'CU-13', nombre: 'Consultar auditoría con rol PRESIDENTE → lista completa', tipo: 'FUNCIONAL', modulo: 'Auditoría' },
    { codigo: 'CU-14', nombre: 'Subir documento sin token → 201 (bug documentado)', tipo: 'FUNCIONAL', modulo: 'Documentos' },
    { codigo: 'CU-15', nombre: 'Consultar auditoría sin rol PRESIDENTE → 403', tipo: 'FUNCIONAL', modulo: 'Auditoría' },
]

const SMOKE_CASES = [
    { codigo: 'SMOKE-01', nombre: 'Smoke: POST /api/usuarios/auth/login existe', tipo: 'FUNCIONAL', modulo: 'Auth' },
    { codigo: 'SMOKE-02', nombre: 'Smoke: GET /api/usuarios/usuario/ existe', tipo: 'FUNCIONAL', modulo: 'Usuarios' },
    { codigo: 'SMOKE-03', nombre: 'Smoke: GET /api/colegiados/colegiado/ existe', tipo: 'FUNCIONAL', modulo: 'Colegiados' },
    { codigo: 'SMOKE-04', nombre: 'Smoke: GET /api/financiero/tesoreria/presupuestos', tipo: 'FUNCIONAL', modulo: 'Tesorería' },
    { codigo: 'SMOKE-05', nombre: 'Smoke: GET /api/auditorias/ sin token → 401', tipo: 'FUNCIONAL', modulo: 'Auditoría' },
]

const RENDIMIENTO_CASES = [
    { codigo: 'REND-01', nombre: 'Rendimiento: tiempo de respuesta login', tipo: 'NO_FUNCIONAL', modulo: 'Auth' },
    { codigo: 'REND-02', nombre: 'Rendimiento: tiempo de respuesta lista colegiados', tipo: 'NO_FUNCIONAL', modulo: 'Colegiados' },
    { codigo: 'REND-03', nombre: 'Rendimiento: tiempo de respuesta presupuestos', tipo: 'NO_FUNCIONAL', modulo: 'Tesorería' },
]

const CARGA_CASES = [
    { codigo: 'CARGA-01', nombre: 'Carga: 10 usuarios simultáneos en login', tipo: 'NO_FUNCIONAL', modulo: 'Auth' },
    { codigo: 'CARGA-02', nombre: 'Carga: 25 usuarios simultáneos en login', tipo: 'NO_FUNCIONAL', modulo: 'Auth' },
    { codigo: 'CARGA-03', nombre: 'Carga: 50 usuarios simultáneos en login', tipo: 'NO_FUNCIONAL', modulo: 'Auth' },
]

const ESTRES_CASES = [
    { codigo: 'ESTRES-01', nombre: 'Estrés: escalado 10→200 usuarios', tipo: 'NO_FUNCIONAL', modulo: 'Auth' },
    { codigo: 'ESTRES-02', nombre: 'Estrés: detección de degradación al 10%', tipo: 'NO_FUNCIONAL', modulo: 'Motor QA' },
]

const CASES_BY_SUITE: Record<string, typeof UNIT_CASES> = {
    'Unitarias': UNIT_CASES,
    'Integración': INTEGRATION_CASES,
    'Sistema': SYSTEM_CASES,
    'Smoke': SMOKE_CASES,
    'Rendimiento': RENDIMIENTO_CASES,
    'Carga': CARGA_CASES,
    'Estrés': ESTRES_CASES,
}

export async function runSeedIfEmpty(): Promise<void> {
    try {
        // ── Suites ───────────────────────────────────────────────────────────────
        const suitesCount = await prisma.qa_test_suites.count()
        if (suitesCount === 0) {
            console.log('[SEED] Seeding qa_test_suites...')
            await prisma.qa_test_suites.createMany({
                data: QA_SUITES.map(s => ({ ...s, activo: true })),
                skipDuplicates: true,
            })
            console.log(`[SEED] Inserted ${QA_SUITES.length} test suites`)
        }

        // ── Test cases ───────────────────────────────────────────────────────────
        const casesCount = await prisma.qa_test_cases.count()
        if (casesCount === 0) {
            console.log('[SEED] Seeding qa_test_cases...')
            const suites = await prisma.qa_test_suites.findMany()
            const suiteMap = Object.fromEntries(suites.map(s => [s.nombre, s.id]))

            let total = 0
            for (const [suiteNombre, cases] of Object.entries(CASES_BY_SUITE)) {
                const suiteId = suiteMap[suiteNombre]
                if (!suiteId) continue
                await prisma.qa_test_cases.createMany({
                    data: cases.map(c => ({ ...c, suiteId, activo: true })),
                    skipDuplicates: true,
                })
                total += cases.length
            }
            console.log(`[SEED] Inserted ${total} test cases`)
        } else {
            console.log(`[SEED] qa_test_cases already has ${casesCount} records — skipping`)
        }

        // ── Settings ─────────────────────────────────────────────────────────────
        const settingsCount = await prisma.qa_settings.count()
        if (settingsCount === 0) {
            console.log('[SEED] Seeding qa_settings...')
            await prisma.qa_settings.createMany({
                data: QA_SETTINGS,
                skipDuplicates: true,
            })
            console.log(`[SEED] Inserted ${QA_SETTINGS.length} settings`)
        }
    } catch (error) {
        console.error('[SEED] Error running seed:', error)
    }
}

if (require.main === module) {
    runSeedIfEmpty()
        .then(() => { console.log('[SEED] Done'); process.exit(0) })
        .catch((err) => { console.error('[SEED] Fatal:', err); process.exit(1) })
}
