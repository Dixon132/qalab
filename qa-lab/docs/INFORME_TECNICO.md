═══════════════════════════════════════════════════════════════════════════════
  INFORME TECNICO COMPLETO — QA-LAB CDPLP
  Laboratorio de Calidad de Software para el Colegio de Profesionales de La Paz
  Fecha: 12 de junio de 2026
═══════════════════════════════════════════════════════════════════════════════

                           1. STACK TECNOLOGICO
───────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────┐
│ CAPA              │ TECNOLOGIA              │ VERSION   │ PROPOSITO     │
├─────────────────────────────────────────────────────────────────────────┤
│ Frontend          │ React                   │ 18.2      │ UI SPA        │
│                   │ TypeScript              │ 5.3       │ Tipado        │
│                   │ Vite                    │ 5.0       │ Build/Dev     │
│                   │ React Router DOM        │ 6.21      │ Enrutamiento  │
│                   │ Zustand                 │ 4.4       │ State global  │
│                   │ Axios                   │ 1.6       │ Cliente HTTP  │
│                   │ Electron                │ 28.1      │ Desktop wrap  │
│                   │ electron-builder        │ 24.9      │ Empaquetado   │
├─────────────────────────────────────────────────────────────────────────┤
│ Backend           │ Node.js + Express       │ 4.18      │ API REST      │
│                   │ TypeScript              │ 5.3       │ Tipado        │
│                   │ Prisma ORM              │ 5.7       │ ORM PostgreSQL│
│                   │ PostgreSQL              │ local     │ Base de datos │
│                   │ JWT (jsonwebtoken)      │ 9.0       │ Autenticacion │
│                   │ bcryptjs                │ 2.4       │ Hash pass     │
│                   │ Multer                  │ 1.4       │ Upload files  │
│                   │ PDFKit                  │ 0.15      │ Reportes PDF  │
│                   │ Playwright              │ latest    │ UX Testing    │
│                   │ Ollama (opcional)       │ local     │ IA local      │
├─────────────────────────────────────────────────────────────────────────┤
│ Testing Backend   │ Jest                    │ 29.7      │ Test runner   │
│                   │ ts-jest                 │ 29.1      │ TS + Jest     │
│                   │ Supertest               │ 6.3       │ HTTP tests    │
│                   │ fast-check              │ 3.14      │ Property-based│
└─────────────────────────────────────────────────────────────────────────┘


                       2. ARQUITECTURA GENERAL
───────────────────────────────────────────────────────────────────────────────

  qa-lab/
  ├── backend/          ← Express API (port 3001)
  │   ├── src/modules/  ← 13 modulos de negocio + motor-qa + ux-testing
  │   ├── prisma/       ← Schema + migraciones PostgreSQL
  │   └── tests/        ← 78 tests Jest (unitarios + integracion)
  │
  ├── frontend/         ← React SPA + Electron (port 5173)
  │   └── src/
  │       ├── pages/    ← DashboardPage, HistorialPage, UxTestingPage
  │       ├── features/ ← Componentes por dominio (dashboard, historial,
  │       │                modal-detalle, ux-testing)
  │       ├── services/ ← Clientes API (qa, historial, ux-testing)
  │       └── hooks/    ← useSuites, useEjecucion, useHistorial
  │
  └── storage/          ← Archivos locales (correspondencia, documentos,
                          ux-screenshots/)


                     3. PRUEBAS FUNCIONALES (4 suites)
───────────────────────────────────────────────────────────────────────────────

  Total: 40 casos de prueba funcionales distribuidos en 4 suites.

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 3.1 SUITE: UNITARIAS (16 casos)                                     │
  │     Ejecutor: case-runner.ts — funciones nativas Node.js            │
  │     Modo: Secuencial, sin HTTP                                      │
  ├──────────────────────────────────────────────────────────────────────┤
  │ CODIGO         │ DESCRIPCION                          │ MODULO      │
  ├──────────────────────────────────────────────────────────────────────┤
  │ UNIT-JWT-01    │ JWT: generacion con payload correcto │ Auth        │
  │ UNIT-JWT-02    │ JWT: verificacion de token valido    │ Auth        │
  │ UNIT-JWT-03    │ JWT: expiracion en 8h (exp-iat=28800)│ Auth        │
  │ UNIT-BCR-01    │ bcrypt: hash generado es verificable │ Auth        │
  │ UNIT-BCR-02    │ bcrypt: comparacion incorrecta=false │ Auth        │
  │ UNIT-HAV-01    │ Haversine: coordenadas iguales = 0m  │ Helpers     │
  │ UNIT-HAV-02    │ Haversine: dentro del radio (100m)   │ Helpers     │
  │ UNIT-HAV-03    │ Haversine: fuera del radio (>100m)   │ Helpers     │
  │ UNIT-SAL-01    │ calcularSaldo: solo INGRESOS         │ Helpers     │
  │ UNIT-SAL-02    │ calcularSaldo: solo EGRESOS          │ Helpers     │
  │ UNIT-SAL-03    │ calcularSaldo: mixto INGRESO+EGRESO  │ Helpers     │
  │ UNIT-SAL-04    │ calcularSaldo: lista vacia           │ Helpers     │
  │ UNIT-URL-01    │ URL temporal: generacion+verificacion │ Helpers     │
  │ UNIT-URL-02    │ URL temporal: token invalido=false   │ Helpers     │
  │ UNIT-HRS-01    │ Horas ganadas: calculo normal (2h)   │ Helpers     │
  │ UNIT-HRS-02    │ Horas ganadas: misma hora = 0        │ Helpers     │
  └──────────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 3.2 SUITE: INTEGRACION (4 casos)                                    │
  │     Ejecutor: integration-cases.ts — Prisma transacciones reales    │
  │     Modo: Secuencial, con DB + transacciones                        │
  ├──────────────────────────────────────────────────────────────────────┤
  │ INT-AUTH-01    │ Flujo: signup → login → me (cleanup)  │ Auth        │
  │ INT-COL-01     │ Flujo: crear colegiado → auditoria    │ Colegiados  │
  │ INT-PAG-01     │ Flujo: pago → $transaction INGRESO    │ Pagos       │
  │ INT-DOC-01     │ Verifica bug CU-14 (sin authMiddleware)│ Documentos │
  └──────────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 3.3 SUITE: SISTEMA (15 casos) — E2E CDPLP                           │
  │     Ejecutor: system-cases.ts — Prisma + logica de negocio real     │
  ├──────────────────────────────────────────────────────────────────────┤
  │ CU-01 │ Signup completo → rol NO_DEFINIDO              │ Auth        │
  │ CU-02 │ Login con JWT + payload correcto               │ Auth        │
  │ CU-03 │ Crear colegiado → auditoria                    │ Colegiados  │
  │ CU-04 │ Pago → movimiento INGRESO atomico              │ Pagos       │
  │ CU-05 │ Anular pago → EGRESO, INGRESO intacto          │ Pagos       │
  │ CU-06 │ Act. social sin token → 201 (bug documentado)  │ A. Sociales │
  │ CU-07 │ Entrada GPS dentro del radio → hora_entrada    │ A. Sociales │
  │ CU-08 │ Registro act. institucional con costo → tx     │ A. Inst.    │
  │ CU-09 │ Crear act. institucional con SEC_GENERAL → 201 │ A. Inst.    │
  │ CU-10 │ Subir correspondencia → storage/               │ Corresp.    │
  │ CU-11 │ Movimientos → saldo calculado dinamico         │ Tesoreria   │
  │ CU-12 │ Generar reporte PDF → MIME correcto            │ Reportes    │
  │ CU-13 │ Auditoria con rol PRESIDENTE → lista completa  │ Auditoria   │
  │ CU-14 │ Subir documento sin token → 201 (bug doc.)     │ Documentos  │
  │ CU-15 │ Auditoria sin PRESIDENTE → 403 Forbidden       │ Auditoria   │
  └──────────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 3.4 SUITE: SMOKE (5 casos)                                          │
  │     Ejecutor: system-cases.ts — verifica rutas registradas          │
  ├──────────────────────────────────────────────────────────────────────┤
  │ SMOKE-01 │ POST /api/usuarios/auth/login existe        │ Auth        │
  │ SMOKE-02 │ GET  /api/usuarios/usuario/ existe          │ Usuarios    │
  │ SMOKE-03 │ GET  /api/colegiados/colegiado/ existe      │ Colegiados  │
  │ SMOKE-04 │ GET  /api/financiero/tesoreria/presupuestos │ Tesoreria   │
  │ SMOKE-05 │ GET  /api/auditorias/ sin token → 401       │ Auditoria   │
  └──────────────────────────────────────────────────────────────────────┘


                    4. PRUEBAS NO FUNCIONALES (3 suites)
───────────────────────────────────────────────────────────────────────────────

  Total: 8 casos de prueba no funcionales en 3 suites.

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 4.1 SUITE: RENDIMIENTO (3 casos)                                    │
  │     Ejecutor: performance-runner.ts — secuencial con Date.now()     │
  ├──────────────────────────────────────────────────────────────────────┤
  │ REND-01 │ Tiempo de respuesta login                   │ Auth        │
  │ REND-02 │ Tiempo de respuesta lista colegiados        │ Colegiados  │
  │ REND-03 │ Tiempo de respuesta presupuestos            │ Tesoreria   │
  └──────────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 4.2 SUITE: CARGA (3 casos)                                          │
  │     Ejecutor: load-runner.ts — Promise.all() concurrencia real      │
  ├──────────────────────────────────────────────────────────────────────┤
  │ CARGA-01 │ 10 usuarios simultaneos en login            │ Auth        │
  │ CARGA-02 │ 25 usuarios simultaneos en login            │ Auth        │
  │ CARGA-03 │ 50 usuarios simultaneos en login            │ Auth        │
  └──────────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────────┐
  │ 4.3 SUITE: ESTRES (2 casos)                                         │
  │     Ejecutor: stress-runner.ts — escalado 10→25→50→100→200          │
  ├──────────────────────────────────────────────────────────────────────┤
  │ ESTRES-01│ Escalado 10→200 usuarios en 5 niveles       │ Auth        │
  │ ESTRES-02│ Deteccion de degradacion al 10% error rate  │ Motor QA   │
  └──────────────────────────────────────────────────────────────────────┘


                      5. MOTOR DE EJECUCION QA
───────────────────────────────────────────────────────────────────────────────

  FLUJO DE EJECUCION:
  ┌──────────┐    ┌──────────┐    ┌──────────────┐    ┌─────────────┐
  │ Dashboard │───>│ POST     │───>│ suiteRunner   │───>│ executarCaso│
  │ selecciona│    │/executions│   │(setImmediate) │    │(por cada    │
  │ suites    │    │→ PENDING │    │→ RUNNING     │    │ test case)  │
  └──────────┘    └──────────┘    └──────────────┘    └─────────────┘
                                                             │
                      ┌──────────────────────────────────────┘
                      ▼
  ┌────────────────────────────────────────────────────────────────────┐
  │ POR CADA TEST CASE:                                                │
  │ 1. ejecutar() → mide Date.now()                                   │
  │ 2. registrarRequest() → metricas en memoria                       │
  │ 3. createExecutionDetail() → BD qa_execution_details              │
  │ 4. createLog() → BD qa_logs (INFO/WARN/ERROR)                     │
  │ 5. Si algun caso FAILED → estado final = FAILED                   │
  │ 6. finalizarCaptura() → calcularEstadisticas() → qa_metrics       │
  └────────────────────────────────────────────────────────────────────┘

  ESTADOS DE EJECUCION:
    PENDING → RUNNING → PASSED / FAILED / CANCELLED

  PERSISTENCIA (modelo append-only):
    - qa_executions: cabecera de cada corrida (estado, usuario, fechas)
    - qa_execution_details: resultado por cada test case
    - qa_metrics: metricas de rendimiento agregadas
    - qa_logs: bitacora de ejecucion (nivel INFO/WARN/ERROR/DEBUG)
    - qa_reports: reportes PDF/Excel/JSON generados

  CLEANUP AUTOMATICO (Req 16.7):
    Al iniciar el servidor, ejecuciones RUNNING/PENDING huerfanas
    → CANCELLED con observacion "Interrumpida por reinicio del servidor"


                     6. METRICAS Y MONITOREO
───────────────────────────────────────────────────────────────────────────────

  6.1 METRICAS DE SISTEMA (motor-metricas.service.ts)
  ┌────────────────────────────────────────────────────────────────────┐
  │ TIPO           │ HERRAMIENTA             │ FRECUENCIA              │
  ├────────────────────────────────────────────────────────────────────┤
  │ RAM            │ process.memoryUsage()   │ Cada 500ms (interval)   │
  │                │ .heapUsed (MB)          │                         │
  │ CPU            │ process.cpuUsage()      │ Cada 500ms (interval)   │
  │                │ % de 1 core             │                         │
  │ Tiempo resp.   │ Date.now() diff         │ Por cada test case      │
  │ Success count  │ Contador interno        │ Por cada test case      │
  │ Fail count     │ Contador interno        │ Por cada test case      │
  │ Total requests │ Contador interno        │ Por cada test case      │
  └────────────────────────────────────────────────────────────────────┘

  6.2 ESTADISTICAS AGREGADAS (calcularEstadisticas)
    Entrada: array de tiempos de respuesta (ms)
    Salida: { avg, max, min } — calculo puro sin dependencias

  6.3 PERSISTENCIA DE METRICAS (qa_metrics)
    - avg_response_time, max_response_time, min_response_time (Float)
    - avg_cpu, max_cpu, avg_ram, max_ram (Float)
    - success_count, fail_count, total_requests (Int)


                   7. TESTS DE BACKEND CON JEST
───────────────────────────────────────────────────────────────────────────────

  Total: 78 tests en 12 archivos (9 unitarios + 3 integracion + sistema vacio)

  Framework: Jest 29 + ts-jest + fast-check (property-based testing)

  7.1 TESTS UNITARIOS (8 archivos, 64+ tests)

  ┌────────────────────────────────────────────────────────────────────┐
  │ ARCHIVO                 │ QUE PRUEBA              │ TECNICA        │
  ├────────────────────────────────────────────────────────────────────┤
  │ jwt.test.ts             │ JWT sign/verify/exp     │ fast-check     │
  │                         │ - exp-iat = 28800 (8h)  │ 100 runs/prop  │
  │                         │ - payload userId + rol  │                │
  │                         │ - token malo → throw    │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ bcrypt.test.ts          │ Hash + verify roundtrip │ fast-check     │
  │                         │ - hash ≠ password       │ 100 runs/prop  │
  │                         │ - 2 hashes de misma     │                │
  │                         │   pass son diferentes   │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ haversine.test.ts       │ Formula Haversine       │ fast-check     │
  │                         │ - d ≥ 0 siempre         │ 100 runs/prop  │
  │                         │ - d(A,A) = 0            │                │
  │                         │ - d(A,B) = d(B,A)       │                │
  │                         │ - d ≤ 20015km           │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ saldo-presupuesto.test  │ calcularSaldo           │ fast-check     │
  │                         │ - vacio = monto_total    │ 100 runs/prop  │
  │                         │ - INGRESO suma          │                │
  │                         │ - EGRESO resta          │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ url-temporal.test.ts    │ URL temporales JWT      │ fast-check     │
  │                         │ - token valido inmediato│ 100 runs/prop  │
  │                         │ - token expirado → false│                │
  │                         │ - garbage token → false │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ horas-asistencia.test   │ Calculo horas           │ fast-check     │
  │                         │ - (salida-entrada)/36e5 │ 100 runs/prop  │
  │                         │ - linealidad 2x delta   │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ metrics-stats.test.ts   │ calcularEstadisticas    │ fast-check     │
  │                         │ - avg = sum/length       │ 100 runs/prop  │
  │                         │ - min ≤ avg ≤ max       │                │
  ├────────────────────────────────────────────────────────────────────┤
  │ execution-state.test.ts │ Estado final ejecucion  │ fast-check     │
  │                         │ - ningun FAILED → PASSED│ 100 runs/prop  │
  │                         │ - algun FAILED → FAILED │                │
  └────────────────────────────────────────────────────────────────────┘

  7.2 TESTS DE INTEGRACION (4 archivos, con Supertest + DB real)

  ┌────────────────────────────────────────────────────────────────────┐
  │ ARCHIVO               │ ENDPOINTS PROBADOS                         │
  ├────────────────────────────────────────────────────────────────────┤
  │ auth.test.ts          │ POST signup → 201 {user, token}            │
  │                       │ POST signup duplicado → 400 "Ya existe"    │
  │                       │ POST login exitoso → 200 + JWT 3 partes    │
  │                       │ POST login email no existe → 401           │
  │                       │ POST login password mal → 401              │
  ├────────────────────────────────────────────────────────────────────┤
  │ colegiados.test.ts    │ POST crear → 201 con campos correctos      │
  │                       │ POST crear → auditoria creada              │
  │                       │ POST CI duplicada → 400                    │
  │                       │ GET lista → 200 array                      │
  │                       │ Sin token → 401                            │
  ├────────────────────────────────────────────────────────────────────┤
  │ pagos.test.ts         │ POST registrar pago → 201 + INGRESO        │
  │                       │ POST anular → 200 + EGRESO                 │
  │                       │ POST anular ya cancelado → 409             │
  │                       │ INGRESO count no cambia al anular          │
  │                       │ Sin token → 401                            │
  ├────────────────────────────────────────────────────────────────────┤
  │ motor-qa.test.ts      │ POST /executions → 201 {executionId}       │
  │                       │ GET /executions/:id → estado valido        │
  │                       │ POST cancel → CANCELLED                    │
  │                       │ DELETE → 403 APPEND_ONLY_VIOLATION         │
  │                       │ GET /executions → array                    │
  │                       │ GET /suites → array suites activas         │
  └────────────────────────────────────────────────────────────────────┘


                     8. PRUEBAS UX CON PLAYWRIGHT
───────────────────────────────────────────────────────────────────────────────

  8.1 ARQUITECTURA DEL MODULO

  ┌──────────┐     ┌─────────────────┐     ┌──────────────────┐
  │ Frontend │────>│ Backend Express  │────>│ Playwright       │
  │ /ux-test │     │ /api/ux-testing  │     │ Chromium headless│
  │ (React)  │     │ (Node.js)        │     │                  │
  └──────────┘     └─────────────────┘     └──────────────────┘
        ▲                   │                       │
        │                   ▼                       ▼
        │           ┌──────────────┐     ┌──────────────────┐
        └───────────│ PostgreSQL   │     │ storage/         │
                    │ ux_test_*    │     │ ux-screenshots/  │
                    └──────────────┘     └──────────────────┘

  8.2 FLUJO DE EJECUCION UX

  1. Usuario crea un escenario (nombre + URL base + paths)
  2. Click en "Ejecutar pruebas"
  3. Backend lanza Chromium headless via Playwright
  4. Por cada path:
     a) Navega a {base_url}/{path} (networkidle, timeout 15s)
     b) Verifica HTTP status (< 400 = OK)
     c) Verifica contenido visible (body.innerText > 5 chars)
     d) Toma screenshot full-page → guarda PNG en storage/ux-screenshots/
     e) Mide duracion (Date.now())
     f) Registra: path, label, status (PASSED/FAILED), screenshot, error
  5. Resultado global: PASSED si todos pasan, FAILED si alguno falla
  6. Frontend hace polling cada 1s hasta que termine

  8.3 CRITERIOS DE APROBACION

  ┌──────────────────────────────────────────────────────────────────┐
  │ CRITERIO                    │ STATUS                             │
  ├──────────────────────────────────────────────────────────────────┤
  │ HTTP status < 400            │ ✓ PASSED                          │
  │ HTTP status >= 400           │ ✗ FAILED "HTTP {codigo}"          │
  │ body.innerText < 5 chars     │ ✗ FAILED "Pagina sin contenido"   │
  │ Timeout navegacion (15s)     │ ✗ FAILED + mensaje error          │
  │ Error de conexion            │ ✗ FAILED + mensaje error          │
  └──────────────────────────────────────────────────────────────────┘

  8.4 ENDPOINTS DEL MODULO

  ┌──────────────────────────────────────────────────────────────────┐
  │ METODO │ RUTA                              │ DESCRIPCION         │
  ├──────────────────────────────────────────────────────────────────┤
  │ GET    │ /api/ux-testing/scenarios          │ Listar escenarios   │
  │ GET    │ /api/ux-testing/scenarios/:id      │ Detalle escenario   │
  │ POST   │ /api/ux-testing/scenarios          │ Crear escenario     │
  │ PUT    │ /api/ux-testing/scenarios/:id      │ Editar escenario    │
  │ DELETE │ /api/ux-testing/scenarios/:id      │ Eliminar escenario  │
  │ POST   │ /api/ux-testing/scenarios/:id/run  │ Ejecutar tests UX   │
  │ GET    │ /api/ux-testing/executions         │ Listar ejecuciones  │
  │ GET    │ /api/ux-testing/executions/:id     │ Detalle ejecucion   │
  │ GET    │ /api/ux-testing/screenshots/:file  │ Servir PNG (public) │
  └──────────────────────────────────────────────────────────────────┘

  8.5 MODELO DE DATOS UX

  ux_test_scenarios:
    - name: nombre descriptivo del escenario
    - base_url: URL base cambiable (default: http://localhost:5174)
    - paths: JSON array [{path, label}]
    - active: boolean

  ux_test_executions:
    - scenarioId: FK al escenario
    - status: RUNNING | PASSED | FAILED
    - results: JSON array [{path, label, status, screenshot, error,
                            durationMs, statusCode, title}]
    - startedAt / completedAt

  8.6 ESCENARIO POR DEFECTO PRECARGADO

    base_url: http://localhost:5174
    paths:
      /            → Home
      /nosotros    → Nosotros
      /contacto    → Contacto
      /auth/login  → Login
      /acceso      → Acceso


                   9. ANALISIS CON IA (OLLAMA)
───────────────────────────────────────────────────────────────────────────────

  9.1 ARQUITECTURA

  ┌──────────┐     ┌─────────────────┐     ┌──────────────────┐
  │ Frontend │────>│ Backend Express  │────>│ Ollama (local)   │
  │ Tab IA   │     │ ia-analisis.svc  │     │ localhost:11434  │
  │ (Modal)  │     │                  │     │ Modelo: mistral  │
  └──────────┘     └─────────────────┘     └──────────────────┘

  9.2 CONFIGURACION

  - Endpoint: http://localhost:11434/api/generate
  - Modelo por defecto: mistral (configurable via OLLAMA_MODEL)
  - Temperature: 0.3 (respuestas precisas, no creativas)
  - num_predict: 512 tokens max
  - Timeout: 120s

  9.3 PROMPT DEL SISTEMA (System Prompt)

  "Eres un ingeniero de QA senior especializado en analisis de resultados
  de pruebas de software para el sistema CDPLP (Colegio de Profesionales
  de La Paz). Respondes en espanol con precision tecnica. Analizas
  ejecuciones de pruebas funcionales y no funcionales, identificas
  patrones de fallo, sugieres mejoras concretas y evaluas la salud
  general del sistema basandote en metricas de rendimiento y logs."

  9.4 CONTEXTO QUE RECIBE LA IA

  La funcion buildContexto() construye un prompt estructurado con:

  - executionId, estado, duracion_ms, observaciones
  - Lista de casos ejecutados [{codigo, nombre, estado, mensaje}]
  - Metricas: {avg/max/min response time, avg/max CPU, avg/max RAM,
               success_count, fail_count}
  - Logs relevantes: ultimos 50 logs [{nivel, mensaje}]

  9.5 TIPOS DE ANALISIS

  ┌──────────────────────────────────────────────────────────────────┐
  │ A) ANALISIS AUTOMATICO (POST /ia/analizar)                       │
  │    La IA devuelve un informe estructurado con:                   │
  │    1. Resumen ejecutivo del estado de la ejecucion               │
  │    2. Analisis de fallos (patrones, causas raiz)                 │
  │    3. Evaluacion de rendimiento (tiempos, CPU, RAM)              │
  │    4. Conclusion y salud general del sistema                     │
  ├──────────────────────────────────────────────────────────────────┤
  │ B) CHAT INTERACTIVO (POST /ia/chat)                              │
  │    El usuario puede hacer preguntas especificas:                  │
  │    Ej: "Por que fallo CU-04?"                                    │
  │    Ej: "Que metrica esta peor y como mejorarla?"                 │
  │    Ej: "Hay algun patron en los tiempos de respuesta?"            │
  │    La IA responde basandose en los datos reales de la ejecucion  │
  └──────────────────────────────────────────────────────────────────┘

  9.6 ENDPOINTS IA

  ┌──────────────────────────────────────────────────────────────────┐
  │ METODO │ RUTA                                  │ DESCRIPCION     │
  ├──────────────────────────────────────────────────────────────────┤
  │ GET    │ /api/qa/ia/status                     │ Verificar Ollama │
  │ POST   │ /api/qa/executions/:id/ia/analizar    │ Analisis auto   │
  │ POST   │ /api/qa/executions/:id/ia/chat        │ Pregunta libre  │
  └──────────────────────────────────────────────────────────────────┘

  9.7 FLUJO EN EL FRONTEND (Tab IA en ModalDetalle)

  1. Usuario abre detalle de una ejecucion
  2. Tab "IA" verifica primero /ia/status (disponible?)
  3. Si Ollama esta activo → muestra boton "Analizar"
  4. Al hacer clic → POST /ia/analizar → muestra resultado formateado
  5. Campo de texto para preguntar libremente → POST /ia/chat
  6. Historial de preguntas/respuestas en la misma sesion


                    10. BASE DE DATOS (PostgreSQL)
───────────────────────────────────────────────────────────────────────────────

  10.1 MODELOS DE DOMINIO CDPLP (13 tablas)

  usuarios, roles, colegiados, pagos_colegiados, movimientos_financieros,
  origen_movimiento, presupuestos, actividades_sociales,
  actividades_institucionales, colegiados_registrados_*, documentos_colegiados,
  correspondencia, convenio, invitados, pasantes, auditoria,
  colegiados_asignados_social, asistencia_social_diaria, asistencias_actividad

  10.2 MODELOS QA (8 tablas)

  qa_test_suites → qa_test_cases → qa_execution_details
  qa_executions → qa_metrics, qa_logs, qa_reports
  qa_settings

  10.3 MODELOS UX TESTING (2 tablas)

  ux_test_scenarios → ux_test_executions (CASCADE delete)

  10.4 TOTAL: 23+ tablas
  - Migraciones: autopilotadas al iniciar el servidor
    (execSync npx prisma migrate deploy)
  - Seed automatico si las tablas estan vacias


                         11. FRONTEND
───────────────────────────────────────────────────────────────────────────────

  11.1 PAGINAS (4)

  ┌──────────────────────────────────────────────────────────────────┐
  │ RUTA          │ PAGINA            │ DESCRIPCION                  │
  ├──────────────────────────────────────────────────────────────────┤
  │ /login        │ LoginPage         │ Login/Signup JWT             │
  │ /             │ DashboardPage     │ Seleccion y ejecucion QA     │
  │ /historial    │ HistorialPage     │ Historico + detalle (5 tabs) │
  │ /ux-testing   │ UxTestingPage     │ Pruebas visuales Playwright  │
  │ /error-rol    │ ErrorRolPage      │ Rol inactivo/expirado        │
  └──────────────────────────────────────────────────────────────────┘

  11.2 COMPONENTES POR FEATURE

  dashboard/ (7): PanelFuncional, PanelNoFuncional, SuiteAccordion,
                  SuiteCard, CasoItem, ProgresoEjecucion,
                  ModalEjecucionEnVivo

  historial/ (2): TablaEjecuciones, FilaEjecucion

  modal-detalle/ (6): ModalDetalle, TabResumen, TabResultado,
                      TabMetricas, TabLogs, TabIA

  ux-testing/ (3): ScenarioForm, ScenarioList, ExecutionResults

  11.3 STATE MANAGEMENT

  Zustand store (app/store.ts):
    - currentExecution: ejecucion activa
    - suites: lista de suites cargadas
    - isLoading: estado de carga global

  11.4 HOOKS PERSONALIZADOS

  useSuites()    → fetch suites + caching
  useEjecucion() → polling cada 1s a /executions/:id
  useHistorial() → fetch + reload del historial


                      12. REPORTES PDF
───────────────────────────────────────────────────────────────────────────────

  Generador: reporte-qa.service.ts (PDFKit, 227 lineas)

  Contenido del reporte:
  1. Portada: QA-LAB CDPLP + fecha + execution ID
  2. Resumen: estado, duracion, casos totales/pasados/fallados
  3. Resultados por suite con plantillas Gherkin:
     - 37 plantillas Gherkin predefinidas
     - Mapeo por codigo de caso (UNIT-*, INT-*, CU-*, SMOKE-*)
     - Palabras clave en negrita: Escenario/Dado/Cuando/Entonces
     - Texto Courier para pasos
  4. Metricas de rendimiento con tabla formateada
  5. Errores destacados (ultimos 10 logs ERROR)
  6. Pie de pagina

  Colores: Azul #1D4ED8, Verde #15803D, Rojo #DC2626, Gris #6B7280


                         13. RESUMEN GENERAL
───────────────────────────────────────────────────────────────────────────────

  ┌──────────────────────────────────────────────────────────────────────┐
  │ DIMENSION              │ CANTIDAD / HERRAMIENTA                      │
  ├──────────────────────────────────────────────────────────────────────┤
  │ Suites funcionales     │ 4 (Unitarias, Integracion, Sistema, Smoke)  │
  │ Casos funcionales      │ 40 (16 + 4 + 15 + 5)                       │
  │ Suites no funcionales  │ 3 (Rendimiento, Carga, Estres)              │
  │ Casos no funcionales   │ 8 (3 + 3 + 2)                              │
  │ TOTAL casos            │ 48                                         │
  │ Tests Jest backend     │ 78 (64+ unit props + ~14 integracion)       │
  │ Modulos backend        │ 15 (13 dominio + motor-qa + ux-testing)     │
  │ Endpoints API          │ 120+ (110 CDPLP + 9 QA + 9 UX)              │
  │ Tablas PostgreSQL      │ 23+                                        │
  │ Metricas medidas       │ 8 (cpu, ram, times, success, fail, total)   │
  │ IA                     │ Ollama + mistral (local, sin nube)          │
  │ UX Testing             │ Playwright + Chromium headless              │
  │ Reportes               │ PDFKit con 37 plantillas Gherkin            │
  │ Frontend               │ React 18 + Zustand + 3 hooks personalizados │
  │ Desktop                │ Electron 28 (Windows/Linux/Mac)             │
  │ Base de datos          │ PostgreSQL local (aislado)                  │
  │ Lenguaje unificado     │ TypeScript 5.3 (frontend + backend)         │
  └──────────────────────────────────────────────────────────────────────┘
