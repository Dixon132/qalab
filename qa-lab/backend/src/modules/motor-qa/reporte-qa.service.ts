import prisma from '../../database/prisma.client'

/**
 * Genera un reporte PDF enterprise para una ejecución QA.
 * Incluye: resumen, resultados por suite con Gherkin de cada caso, métricas.
 */

// ── Gherkin templates per test case ──────────────────────────────────────────

const GHERKIN_MAP: Record<string, string> = {
    // Unitarias
    'UNIT-JWT-01': `Escenario: Generación de JWT con payload correcto\n  Dado un userId y un rol válido\n  Cuando se genera un token JWT\n  Entonces el payload decodificado contiene userId y rol correctos`,
    'UNIT-JWT-02': `Escenario: Verificación de token JWT válido\n  Dado un token JWT generado con el secreto correcto\n  Cuando se verifica el token\n  Entonces la verificación es exitosa y retorna el payload`,
    'UNIT-JWT-03': `Escenario: Expiración JWT en 8 horas\n  Dado un token JWT recién generado\n  Cuando se decodifica el token\n  Entonces exp - iat es exactamente 28800 segundos`,
    'UNIT-BCR-01': `Escenario: Hash bcrypt es verificable\n  Dado una contraseña en texto plano\n  Cuando se hashea con bcrypt y se compara con la misma contraseña\n  Entonces la comparación retorna verdadero`,
    'UNIT-BCR-02': `Escenario: Contraseña incorrecta no verifica\n  Dado una contraseña hasheada con bcrypt\n  Cuando se compara con una contraseña diferente\n  Entonces la comparación retorna falso`,
    'UNIT-HAV-01': `Escenario: Coordenadas iguales producen distancia 0\n  Dado dos puntos geográficos con mismas coordenadas\n  Cuando se calcula la distancia con Haversine\n  Entonces el resultado es 0 metros`,
    'UNIT-HAV-02': `Escenario: Punto dentro del radio de 100m\n  Dado un punto base y un punto cercano (< 100m)\n  Cuando se calcula la distancia con Haversine\n  Entonces la distancia es menor o igual a 100 metros`,
    'UNIT-HAV-03': `Escenario: Punto fuera del radio de 100m\n  Dado un punto base y un punto lejano (> 100m)\n  Cuando se calcula la distancia con Haversine\n  Entonces la distancia es mayor a 100 metros`,
    'UNIT-SAL-01': `Escenario: Saldo con solo ingresos\n  Dado un monto total de 1000 y un movimiento INGRESO de 500\n  Cuando se calcula el saldo\n  Entonces el resultado es 1500`,
    'UNIT-SAL-02': `Escenario: Saldo con solo egresos\n  Dado un monto total de 1000 y un movimiento EGRESO de 200\n  Cuando se calcula el saldo\n  Entonces el resultado es 800`,
    'UNIT-SAL-03': `Escenario: Saldo con movimientos mixtos\n  Dado un monto total y movimientos INGRESO y EGRESO\n  Cuando se calcula el saldo\n  Entonces el resultado es monto_total + ingresos - egresos`,
    'UNIT-SAL-04': `Escenario: Saldo sin movimientos\n  Dado un monto total de 1000 y lista de movimientos vacía\n  Cuando se calcula el saldo\n  Entonces el resultado es igual al monto total`,
    'UNIT-URL-01': `Escenario: URL temporal generada es verificable\n  Dado una ruta de archivo válida\n  Cuando se genera una URL temporal y se verifica inmediatamente\n  Entonces la verificación es exitosa y retorna la ruta original`,
    'UNIT-URL-02': `Escenario: Token inválido es rechazado\n  Dado un token manipulado o corrupto\n  Cuando se verifica la URL temporal\n  Entonces retorna valida=false`,
    'UNIT-HRS-01': `Escenario: Cálculo de horas ganadas (2 horas)\n  Dado una hora de entrada y una hora de salida con 2 horas de diferencia\n  Cuando se calcula horas_ganadas\n  Entonces el resultado es 2.0`,
    'UNIT-HRS-02': `Escenario: Misma hora produce 0 horas\n  Dado una hora de entrada igual a la hora de salida\n  Cuando se calcula horas_ganadas\n  Entonces el resultado es 0`,

    // Integración
    'INT-AUTH-01': `Escenario: Flujo completo de autenticación\n  Dado un correo y contraseña nuevos\n  Cuando se realiza signup, login y consulta de perfil\n  Entonces cada paso retorna datos correctos del usuario`,
    'INT-COL-01': `Escenario: Crear colegiado genera auditoría\n  Dado un usuario con rol SECRETARIO\n  Cuando se crea un nuevo colegiado\n  Entonces se registra una entrada en la tabla de auditoría`,
    'INT-PAG-01': `Escenario: Registrar pago genera movimiento INGRESO\n  Dado un colegiado y un presupuesto existente\n  Cuando se registra un pago de colegiatura\n  Entonces se crea un movimiento financiero de tipo INGRESO`,
    'INT-DOC-01': `Escenario: Upload de documento sin autenticación (Bug CU-14)\n  Dado el endpoint /api/colegiados/documentos/:id\n  Cuando se envía un archivo sin token JWT\n  Entonces el servidor acepta la solicitud (bug documentado)`,

    // Sistema
    'CU-01': `Escenario: Signup completo\n  Dado datos de registro válidos (nombre, correo, contraseña)\n  Cuando se envía POST /api/usuarios/auth/signup\n  Entonces se crea el usuario con estado ACTIVO y rol NO_DEFINIDO`,
    'CU-02': `Escenario: Login exitoso\n  Dado un usuario registrado con credenciales válidas\n  Cuando se envía POST /api/usuarios/auth/login\n  Entonces se retorna un JWT con el payload correcto`,
    'CU-03': `Escenario: Crear colegiado con auditoría\n  Dado un usuario con rol SECRETARIO\n  Cuando se crea un colegiado vía POST\n  Entonces se registra en auditoría "Se registró al colegiado X"`,
    'CU-04': `Escenario: Registrar pago atómico\n  Dado un colegiado y presupuesto válido\n  Cuando se registra un pago\n  Entonces se crean pago + origen + movimiento INGRESO en transacción atómica`,
    'CU-05': `Escenario: Anular pago\n  Dado un pago en estado REALIZADO\n  Cuando se anula el pago\n  Entonces se crea un movimiento EGRESO y el INGRESO original se mantiene`,
    'CU-06': `Escenario: Crear actividad social sin token (Bug CU-06)\n  Dado el endpoint /api/ac-sociales/ac-social/create sin authMiddleware\n  Cuando se envía un POST sin token\n  Entonces el servidor acepta la solicitud con código 201`,
    'CU-07': `Escenario: Entrada GPS dentro del radio\n  Dado una actividad con radio de 100m y coordenadas del colegiado dentro del radio\n  Cuando se marca entrada vía PATCH\n  Entonces se registra hora_entrada en asistencia_social_diaria`,
    'CU-08': `Escenario: Registro en actividad institucional con costo\n  Dado una actividad con costo > 0\n  Cuando se registra un colegiado\n  Entonces se ejecuta transacción atómica con movimiento INGRESO tipo "Curso"`,
    'CU-09': `Escenario: Crear actividad institucional con rol autorizado\n  Dado un usuario con rol SECRETARIO_GENERAL\n  Cuando se crea una actividad institucional\n  Entonces se retorna código 201`,
    'CU-10': `Escenario: Subir correspondencia\n  Dado un archivo y datos de correspondencia\n  Cuando se envía POST con multipart\n  Entonces el archivo se guarda en storage/correspondencia/{uuid}-{filename}`,
    'CU-11': `Escenario: Saldo calculado dinámicamente\n  Dado un presupuesto con movimientos INGRESO y EGRESO\n  Cuando se consultan los movimientos\n  Entonces el saldo_calculado es monto_total + ingresos - egresos`,
    'CU-12': `Escenario: Generar reporte PDF\n  Dado una solicitud de reporte\n  Cuando se genera el PDF\n  Entonces se retorna con tipo MIME application/pdf`,
    'CU-13': `Escenario: Auditoría solo PRESIDENTE\n  Dado un usuario con rol PRESIDENTE\n  Cuando se consulta GET /api/auditorias/\n  Entonces se retorna la lista completa de auditoría`,
    'CU-14': `Escenario: Subir documento sin token (Bug CU-14)\n  Dado el endpoint /api/colegiados/documentos/:id sin authMiddleware\n  Cuando se envía un archivo sin JWT\n  Entonces el servidor acepta con código 201`,
    'CU-15': `Escenario: Auditoría denegada a no-PRESIDENTE\n  Dado un usuario con rol TESORERO\n  Cuando se consulta GET /api/auditorias/\n  Entonces se retorna código 403`,

    // Smoke
    'SMOKE-01': `Escenario: Endpoint login accesible\n  Dado el servidor en ejecución\n  Cuando se envía POST /api/usuarios/auth/login\n  Entonces el servidor responde (no 404)`,
    'SMOKE-02': `Escenario: Endpoint usuarios accesible\n  Dado un token JWT válido\n  Cuando se envía GET /api/usuarios/usuario/\n  Entonces el servidor responde con código 200`,
    'SMOKE-03': `Escenario: Endpoint colegiados accesible\n  Dado un token JWT válido\n  Cuando se envía GET /api/colegiados/colegiado/\n  Entonces el servidor responde con código 200`,
    'SMOKE-04': `Escenario: Endpoint tesorería accesible\n  Dado un token JWT válido\n  Cuando se envía GET /api/financiero/tesoreria/presupuestos\n  Entonces el servidor responde con código 200`,
    'SMOKE-05': `Escenario: Auditoría protegida sin token\n  Dado que no se envía token JWT\n  Cuando se envía GET /api/auditorias/\n  Entonces el servidor responde con código 401`,
}

function getGherkin(codigo: string): string {
    return GHERKIN_MAP[codigo] ?? `Escenario: ${codigo}\n  Dado el caso de prueba ${codigo}\n  Cuando se ejecuta\n  Entonces se verifica el resultado`
}

// ── PDF generation ───────────────────────────────────────────────────────────

export async function generarReporteEjecucion(executionId: number): Promise<Buffer> {
    const exec = await prisma.qa_executions.findUnique({
        where: { id: executionId },
        include: {
            detalles: { include: { testCase: { include: { suite: true } } } },
            metricas: true,
            logs: { where: { nivel: 'ERROR' }, take: 10, orderBy: { timestamp: 'desc' } },
        },
    })

    if (!exec) throw new Error('Ejecución no encontrada')

    const PDFDocument = require('pdfkit')
    const metricas = Array.isArray(exec.metricas) ? exec.metricas[0] : null

    // Group details by suite
    const bySuite = new Map<string, typeof exec.detalles>()
    for (const d of exec.detalles) {
        const suiteName = d.testCase?.suite?.nombre ?? 'Sin suite'
        if (!bySuite.has(suiteName)) bySuite.set(suiteName, [])
        bySuite.get(suiteName)!.push(d)
    }

    return new Promise<Buffer>((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50, size: 'LETTER' })
        const chunks: Buffer[] = []
        doc.on('data', (c: Buffer) => chunks.push(c))
        doc.on('end', () => resolve(Buffer.concat(chunks)))
        doc.on('error', reject)

        const BLUE = '#1D4ED8'
        const GRAY = '#6B7280'
        const GREEN = '#15803D'
        const RED = '#DC2626'

        // ── Header ───────────────────────────────────────────────────────────
        doc.rect(50, 50, 512, 60).fill('#F9FAFB').stroke('#E5E7EB')
        doc.fillColor(BLUE).fontSize(20).font('Helvetica-Bold')
            .text('QA-LAB CDPLP', 70, 65)
        doc.fillColor(GRAY).fontSize(10).font('Helvetica')
            .text('Reporte de Ejecución de Pruebas', 70, 90)
        doc.fillColor('#374151').fontSize(10)
            .text(`Ejecución #${exec.id}`, 400, 65, { align: 'right' })
            .text(new Date(exec.fecha_inicio).toLocaleString('es-BO'), 400, 80, { align: 'right' })
            .text(`Estado: ${exec.estado === 'PASSED' ? 'APROBADO' : exec.estado === 'FAILED' ? 'FALLIDO' : exec.estado}`, 400, 95, { align: 'right' })

        doc.moveDown(4)

        // ── Resumen ─────────────────────────────────────────────────────────
        const passed = exec.detalles.filter(d => d.estado === 'PASSED').length
        const failed = exec.detalles.filter(d => d.estado === 'FAILED').length
        const total = exec.detalles.length

        doc.fillColor('#111827').fontSize(14).font('Helvetica-Bold')
            .text('Resumen', 50, undefined, { align: 'left' })
        doc.moveDown(0.5)
        doc.fillColor('#374151').fontSize(10).font('Helvetica')
            .text(`Duración total: ${exec.duracion_ms != null ? (exec.duracion_ms / 1000).toFixed(2) + 's' : 'N/A'}`, 50, undefined, { align: 'left' })
            .text(`Casos ejecutados: ${total}`, 50, undefined, { align: 'left' })
            .text(`Aprobados: ${passed}  |  Fallidos: ${failed}`, 50, undefined, { align: 'left' })
            .text(`Suites: ${exec.observaciones ?? 'No especificadas'}`, 50, undefined, { align: 'left' })
            .text(`Usuario: ${exec.usuario}`, 50, undefined, { align: 'left' })
        doc.moveDown(1.5)

        // ── Resultados ───────────────────────────────────────────────────────
        doc.fillColor('#111827').fontSize(14).font('Helvetica-Bold')
            .text('Resultados', 50, undefined, { align: 'left' })
        doc.moveDown(0.5)

        for (const [suiteName, details] of bySuite) {
            const sp = details.filter(d => d.estado === 'PASSED').length
            const sf = details.filter(d => d.estado === 'FAILED').length

            doc.fillColor(BLUE).fontSize(12).font('Helvetica-Bold')
                .text(`▪ ${suiteName} (${sp}/${details.length} aprobados)`, 50, undefined, { align: 'left' })
            doc.moveDown(0.3)

            for (const d of details) {
                const icon = d.estado === 'PASSED' ? '✓' : '✗'
                const color = d.estado === 'PASSED' ? GREEN : RED
                const codigo = d.testCase?.codigo ?? '—'
                const nombre = d.testCase?.nombre ?? '—'

                // Case name — left aligned
                doc.fillColor(color).fontSize(10).font('Helvetica-Bold')
                    .text(`  ${icon} [${codigo}] ${nombre}`, 50, undefined, { align: 'left' })

                // Gherkin with bold keywords
                const gherkin = getGherkin(codigo)
                const lines = gherkin.split('\n')
                for (const line of lines) {
                    const trimmed = line.trim()
                    const isKeyword = /^(Escenario|Dado|Cuando|Entonces|Y|Pero):?/.test(trimmed)
                    if (isKeyword) {
                        // Split at first space after keyword to bold only the keyword part
                        const match = trimmed.match(/^(Escenario|Dado|Cuando|Entonces|Y|Pero):?\s*(.*)/)
                        if (match) {
                            doc.font('Helvetica-Bold').fillColor('#111827').fontSize(9)
                                .text(`        ${match[1]}: `, 50, undefined, { continued: true, align: 'left' })
                            doc.font('Courier').fillColor(GRAY).fontSize(9)
                                .text(match[2] ?? '')
                        } else {
                            doc.font('Courier').fillColor(GRAY).fontSize(9)
                                .text(`        ${trimmed}`, 50, undefined, { align: 'left' })
                        }
                    } else {
                        doc.font('Courier').fillColor(GRAY).fontSize(9)
                            .text(`        ${trimmed}`, 50, undefined, { align: 'left' })
                    }
                }
                doc.moveDown(0.4)
            }

            doc.moveDown(0.8)
        }

        // ── Métricas de rendimiento ──────────────────────────────────────────
        if (metricas) {
            doc.addPage()
            doc.fillColor('#111827').fontSize(14).font('Helvetica-Bold')
                .text('Métricas de Rendimiento')
            doc.moveDown(0.5)

            const metricLines = [
                `Tiempo promedio de respuesta: ${metricas.avg_response_time?.toFixed(1) ?? 'N/A'} ms`,
                `Tiempo máximo de respuesta:   ${metricas.max_response_time?.toFixed(1) ?? 'N/A'} ms`,
                `Tiempo mínimo de respuesta:   ${metricas.min_response_time?.toFixed(1) ?? 'N/A'} ms`,
                `CPU promedio: ${metricas.avg_cpu?.toFixed(2) ?? 'N/A'}%`,
                `CPU máximo:   ${metricas.max_cpu?.toFixed(2) ?? 'N/A'}%`,
                `RAM promedio: ${metricas.avg_ram?.toFixed(1) ?? 'N/A'} MB`,
                `RAM máxima:   ${metricas.max_ram?.toFixed(1) ?? 'N/A'} MB`,
                `Solicitudes exitosas: ${metricas.success_count}`,
                `Solicitudes fallidas: ${metricas.fail_count}`,
                `Total solicitudes:    ${metricas.total_requests}`,
            ]

            doc.fillColor('#374151').fontSize(10).font('Courier')
            for (const l of metricLines) doc.text(l)
            doc.moveDown(1.5)
        }

        // ── Errores destacados ───────────────────────────────────────────────
        if (exec.logs.length > 0) {
            doc.fillColor('#111827').fontSize(14).font('Helvetica-Bold')
                .text('Errores Destacados')
            doc.moveDown(0.5)
            doc.fillColor(RED).fontSize(9).font('Courier')
            for (const log of exec.logs.slice(0, 5)) {
                doc.text(`[ERROR] ${log.mensaje}`)
            }
            doc.moveDown(1)
        }

        // ── Footer ───────────────────────────────────────────────────────────
        doc.fillColor(GRAY).fontSize(8).font('Helvetica')
            .text('—————————————————————————————————————————', { align: 'center' })
            .text('Generado por QA-LAB CDPLP — Laboratorio de Calidad', { align: 'center' })
            .text(`Fecha de generación: ${new Date().toLocaleString('es-BO')}`, { align: 'center' })

        doc.end()
    })
}
