
# Plan de Implementación: QA-LAB CDPLP

## Overview

Implementación secuencial en 23 fases de la plataforma QA-LAB CDPLP: laboratorio de escritorio Enterprise (Electron + React + Node.js + Express + PostgreSQL + Prisma) que simula el sistema CDPLP en entorno completamente aislado para ejecutar pruebas QA funcionales y no funcionales.

Lenguaje: **TypeScript** (frontend y backend).  
Testing: **Jest + Supertest + fast-check** (property-based testing).  
Las propiedades PBT referencian las 10 propiedades definidas en el documento de diseño.

---

## Tasks

- [x] 1. FASE 1 — Inicialización del proyecto: Electron + React + Vite + Express scaffold
  - [x] 1.1 Crear estructura raíz del monorepo `qa-lab/`
    - Crear directorios: `frontend/`, `backend/`, `database/migrations/`, `storage/correspondencia/`, `storage/documentos/`, `tests/`, `reports/`, `history/`, `docs/`
    - Crear `package.json` raíz con scripts `dev`, `build`, `test`
    - Copiar `schema.prisma`, `endpoints.json` y `test_cases.json` a la raíz
    - Crear `.env` con `DATABASE_URL=postgresql://user:pass@localhost:5432/qalab`
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 1.2 Configurar proyecto backend Node.js + Express + TypeScript
    - Crear `backend/package.json` con dependencias: express, typescript, ts-node, @prisma/client, bcryptjs, jsonwebtoken, multer, uuid, fast-check, jest, supertest, @types/*
    - Crear `backend/tsconfig.json` con `target: ES2020`, `moduleResolution: node`
    - Crear `backend/src/app.ts` (Express app factory con middlewares globales)
    - Crear `backend/src/server.ts` con validación de host DB y arranque en puerto 3001
    - Crear `backend/src/config/env.ts`, `jwt.config.ts`, `storage.config.ts`
    - _Requirements: 1.3, 2.4_

  - [x] 1.3 Configurar proyecto frontend React + Vite + TypeScript + Electron
    - Crear `frontend/package.json` con dependencias: react, react-dom, vite, electron, electron-builder, typescript, axios, zustand o Context API, @types/*
    - Crear `frontend/vite.config.ts` con dev server en puerto 5173
    - Crear `frontend/electron/main.ts`, `preload.ts`, `menu.ts`
    - Crear punto de entrada `frontend/src/main.tsx`, `App.tsx`, `pages/DashboardPage.tsx`, `pages/HistorialPage.tsx`, `pages/ErrorRolPage.tsx`
    - Crear `frontend/src/styles/globals.css` y `enterprise.css` (paleta Enterprise: fondo #FFFFFF, sin border-radius)
    - _Requirements: 21.1, 21.7, 2.1_

  - [x] 1.4 Crear middlewares globales del backend
    - Implementar `backend/src/middlewares/error.middleware.ts` (handler global, respuesta `{error, code, statusCode}`)
    - Implementar `backend/src/middlewares/upload.middleware.ts` (multer en memoria)
    - Implementar `backend/src/types/express.d.ts` (extensión Request con `user`) y `types/qa.types.ts`
    - _Requirements: 1.1, 2.4_

- [x] 2. FASE 2 — Base de Datos Principal: PostgreSQL + Prisma + schema.prisma + migraciones
  - [x] 2.1 Configurar Prisma y generar migración inicial del dominio CDPLP
    - Instalar `prisma` y `@prisma/client` en backend
    - Crear `backend/prisma/schema.prisma` con todas las tablas de dominio: `usuarios`, `roles`, `colegiados`, `pagos_colegiados`, `movimientos_financieros`, `origen_movimiento`, `presupuestos`, `actividades_sociales`, `actividades_institucionales`, `asistencias_actividad`, `colegiados_registrados_actividad_institucional`, `colegiados_asignados_social`, `asistencia_social_diaria`, `documentos_colegiados`, `correspondencia`, `convenio`, `invitados`, `pasantes`, `auditoria`
    - Definir enum `RolUsuario` con valores: SECRETARIO_GENERAL, PRESIDENTE, VICEPRESIDENTE, VOCAL, SECRETARIO, TESORERO, NO_DEFINIDO
    - Aplicar `@unique` a `colegiados.carnet_identidad`, `pasantes.carnet_identidad`, y restricción `onDelete: NoAction` en FK `movimientos_financieros → origen_movimiento`
    - Ejecutar `prisma migrate dev --name init-domain`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6_

  - [x] 2.2 Implementar PrismaClient singleton y lógica de arranque con migraciones automáticas
    - Crear `backend/src/database/prisma.client.ts` (singleton PrismaClient)
    - Implementar en `server.ts`: función `validarDatabaseUrl(url)` que rechaza hosts distintos de `localhost`/`127.0.0.1` con `process.exit(1)`, y llamada a `prisma.$executeRaw` o `prisma migrate deploy` antes de `app.listen`
    - _Requirements: 1.3, 2.4_

- [x] 3. FASE 2.5 — Subsistema QA: tablas qa_* + seeds + validación append-only
  - [x] 3.1 Agregar tablas QA al schema Prisma y generar migración
    - Agregar al `schema.prisma` los enums QA: `QaEstadoEjecucion`, `QaNivelLog`, `QaTipoReporte`
    - Agregar modelos: `qa_test_suites`, `qa_test_cases`, `qa_executions`, `qa_execution_details`, `qa_metrics`, `qa_logs`, `qa_reports`, `qa_settings`
    - Configurar `onDelete: NoAction` en todas las FK de tablas QA
    - Ejecutar `prisma migrate dev --name add-qa-subsystem`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

  - [x] 3.2 Implementar seed de tablas QA con valores por defecto
    - Crear `backend/src/database/seed.ts`
    - Insertar 7 registros en `qa_test_suites`: Unitarias, Integración, Sistema, Smoke, Rendimiento, Carga, Estrés (todos con `activo = true`)
    - Insertar 3 registros en `qa_settings`: `load_default_users=10`, `stress_default_limit=200`, `default_timeout=30000`
    - Ejecutar seed desde `server.ts` al iniciar si las tablas están vacías
    - _Requirements: 2.5, 4.9, 4.10_

  - [x] 3.3 Implementar restricción append-only en repositorios QA
    - En `motor-qa.repository.ts` lanzar excepción si se invoca cualquier operación DELETE o UPDATE masivo sobre `qa_executions`, `qa_execution_details`, `qa_metrics`, `qa_logs`
    - No exponer endpoints DELETE ni PUT de purga para esas tablas
    - _Requirements: 4.11, 16.8, 22.3_

- [x] 4. FASE 3 — Autenticación: bcrypt + JWT + authMiddleware + validación de roles
  - [x] 4.1 Implementar helpers puros: `haversine.ts`, `saldo-presupuesto.ts`, `url-temporal.ts`, `pdf-generator.ts`, `file-storage.ts`
    - Crear `backend/src/helpers/haversine.ts`: función `calcularDistanciaMetros(lat1,lon1,lat2,lon2): number` usando fórmula Haversine con R=6371000
    - Crear `backend/src/helpers/saldo-presupuesto.ts`: función `calcularSaldo(movimientos, montoTotal): Decimal` — nunca leer campo `saldo_restante`
    - Crear `backend/src/helpers/url-temporal.ts`: `generarUrlTemporal(ruta, expiresInSeconds=300): string` y `verificarUrlTemporal(token): {valida, ruta?}`
    - Crear `backend/src/helpers/pdf-generator.ts`: generación PDF local sin Puppeteer
    - Crear `backend/src/helpers/file-storage.ts`: `guardarArchivo(categoria, filename, buffer)` y `generarUrlTemporal`
    - _Requirements: 1.4, 8.7, 9.2, 11.1, 11.2, 12.1, 12.2, 14.1_

  - [x] 4.2 Escribir property tests para helpers puros (fast-check)
    - **Property 1: Validación de host de DB rechaza cualquier host no local**
    - **Validates: Requirements 1.3**
    - **Property 4: Cálculo de saldo es la suma algebraica de movimientos**
    - **Validates: Requirements 8.7**
    - **Property 5: Haversine acepta IFF distancia ≤ radio**
    - **Validates: Requirements 9.2, 9.3**
    - **Property 6: Cálculo de horas ganadas es diferencia exacta en horas decimales**
    - **Validates: Requirements 9.6**
    - **Property 9: Ruta de almacenamiento sigue el patrón `storage/{categoria}/{uuid}-{filename}`**
    - **Validates: Requirements 11.1, 12.1**
    - **Property 10: URL temporal válida dentro del plazo y rechazada después**
    - **Validates: Requirements 11.2, 12.2**
    - Crear `backend/tests/unit/haversine.test.ts`, `saldo-presupuesto.test.ts`, `url-temporal.test.ts`, `horas-asistencia.test.ts`
    - Configurar `numRuns: 100` en `fc.assert`

  - [x] 4.3 Implementar módulo Auth: `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`
    - Implementar `signup`: verificar correo único → bcrypt.hash (cost ≥ 10) → INSERT usuarios con `estado=ACTIVO` + INSERT roles con `NO_DEFINIDO` → JWT 8h → responder 201 `{user, token}` / 400 "Ya existe"
    - Implementar `login`: buscar por correo (401 si no existe) → bcrypt.compare (401 si no coincide) → buscar rol activo → jwt.sign `{userId, rol:{rol,fecha_inicio,fecha_fin,activo}}` con `expiresIn:'8h'` → responder 200 `{user, token}`
    - Implementar `loginCampo`: POST `/api/usuarios/auth/campo/login` autenticando Colegiado/Pasante
    - Implementar `me`: GET con JWT → retornar usuario + rol
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.12_

  - [x] 4.4 Implementar `auth.middleware.ts`: verificación JWT + consulta de rol en DB
    - Verificar header `Authorization: Bearer <token>` (401 "Token requerido" si ausente)
    - `jwt.verify` (401 "Token inválido" si falla)
    - Consultar rol activo del `userId` en tabla `roles` (1 query por request)
    - Adjuntar `req.user` con usuario y rol
    - _Requirements: 5.11, 6.4, 6.5_

  - [x] 4.5 Escribir property tests para JWT y bcrypt
    - **Property 2: Hash bcrypt es verificable — round trip**
    - **Validates: Requirements 5.3**
    - **Property 3: JWT generado contiene payload correcto y expira en 8 horas (`exp - iat === 28800`)**
    - **Validates: Requirements 5.8, 5.9**
    - Crear `backend/tests/unit/jwt.test.ts`, `backend/tests/unit/bcrypt.test.ts`
    - Configurar `numRuns: 100` en `fc.assert`

  - [x] 4.6 Escribir tests de integración para autenticación
    - Crear `backend/tests/integration/auth.test.ts` con Supertest
    - Casos: signup exitoso, signup correo duplicado (400 "Ya existe"), login correo inexistente (401), login contraseña incorrecta (401), login exitoso (200 + token)
    - _Requirements: 5.1, 5.2, 5.5, 5.6, 5.7_

  - [x] 4.7 Checkpoint — Fase 3 completa
    - Asegurar que todos los tests de JWT, bcrypt, auth pasen. Verificar que `validarDatabaseUrl` rechace hosts externos. Preguntar al usuario si hay dudas.

- [x] 5. FASE 4 — Módulo Usuarios: CRUD completo con autenticación
  - [x] 5.1 Implementar `usuarios.repository.ts`, `usuarios.service.ts`, `usuarios.controller.ts`, `usuarios.routes.ts`
    - GET `/api/usuarios/usuario/` — lista todos (JWT)
    - GET `/api/usuarios/usuario/:id` — detalle (JWT)
    - PUT `/api/usuarios/usuario/:id` — actualiza (JWT); excluir campo `contrasena` de toda respuesta
    - DELETE `/api/usuarios/usuario/:id/desactivar` — desactiva (JWT)
    - POST `/api/usuarios/usuario/:id/activar` — activa (JWT)
    - _Requirements: 6.1_

- [x] 6. FASE 5 — Módulo Roles: asignación y consulta
  - [x] 6.1 Implementar `roles.repository.ts`, `roles.service.ts`, `roles.controller.ts`, `roles.routes.ts`
    - POST `/api/usuarios/roles/` — asignar rol con `{id_usuario, rol, fecha_inicio, fecha_fin, activo:true}` (JWT, solo SECRETARIO_GENERAL/PRESIDENTE) → 201
    - GET `/api/usuarios/roles/` — lista todos (JWT)
    - PUT `/api/usuarios/roles/update/:id` — actualiza rol (JWT)
    - _Requirements: 6.2, 6.3_

- [x] 7. FASE 6 — Módulo Colegiados: CRUD + auditoría
  - [x] 7.1 Implementar `colegiados.repository.ts`, `colegiados.service.ts`, `colegiados.controller.ts`, `colegiados.routes.ts`
    - POST `/api/colegiados/colegiado/` — crear con `estado=ACTIVO`, verificar `carnet_identidad` único (400 si existe), insertar auditoría "Se registró al colegiado X" (JWT, SECRETARIO/SEC_GENERAL/PRESIDENTE)
    - GET `/api/colegiados/colegiado/` — lista todos (JWT)
    - GET `/api/colegiados/colegiado/getSimple` — lista simplificada (JWT)
    - GET `/api/colegiados/colegiado/getInvitados` — lista invitados (JWT)
    - GET `/api/colegiados/colegiado/getOne/:id` — detalle completo (JWT)
    - PUT `/api/colegiados/colegiado/update/:id` — actualiza (JWT)
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 7.2 Escribir tests de integración para colegiados
    - Crear `backend/tests/integration/colegiados.test.ts` con Supertest
    - Casos: crear colegiado exitoso + auditoría creada, crear colegiado con CI duplicado (400), obtener lista
    - _Requirements: 7.1, 7.2, 7.3_

- [x] 8. FASE 7 — Módulo Pagos y Tesorería: transacciones atómicas + saldo dinámico
  - [x] 8.1 Implementar módulo Pagos: `pagos.service.ts` con `prisma.$transaction`
    - POST `/api/colegiados/pagos/:id` — transacción atómica: INSERT `pagos_colegiados` (`estado_pago=REALIZADO`) + INSERT `origen_movimiento` (`tipo=COLEGIATURA`) + INSERT `movimientos_financieros` (`tipo=INGRESO`, `id_presupuesto=1`) → 201; rollback total + 500 si falla cualquier paso
    - PUT `/api/colegiados/pagos/update/:id` — anular pago: verificar que no esté ya ANULADO (409 "Ya fue anulado") → cambiar estado + transacción atómica INSERT `movimientos_financieros` (`tipo=EGRESO`, `categoria="Anulación de Colegiatura"`) sin eliminar INGRESO original → auditoría
    - Insertar auditoría en ambas operaciones (registrar y anular)
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [x] 8.2 Implementar módulo Tesorería: `tesoreria.service.ts` con cálculo dinámico de saldo
    - GET `/api/financiero/tesoreria/presupuestos` — lista presupuestos (JWT)
    - POST `/api/financiero/tesoreria/presupuestos` — crear presupuesto (JWT, TESORERO/PRESIDENTE)
    - GET `/api/financiero/tesoreria/presupuestos/:id/movimientos` — retornar `{presupuesto, movimientos, saldo_calculado}` donde `saldo_calculado = monto_total - SUM(EGRESOS) + SUM(INGRESOS)` usando `calcularSaldo()` de `helpers/saldo-presupuesto.ts`; **nunca leer campo `saldo_restante` almacenado**
    - POST `/api/financiero/tesoreria/movimientos` — movimiento manual (JWT)
    - _Requirements: 8.7, 8.8_

  - [x] 8.3 Escribir tests de integración para pagos
    - Crear `backend/tests/integration/pagos.test.ts`
    - Casos: registrar pago + verificar movimiento INGRESO creado, anular pago + verificar egreso de reversión, anular pago ya anulado (409)
    - _Requirements: 8.1, 8.3, 8.4, 8.5_

  - [x] 8.4 Checkpoint — Fases 4-7 completas
    - Asegurar que tests de integración de auth, colegiados y pagos pasen. Verificar transacciones atómicas y cálculo dinámico de saldo. Preguntar al usuario si hay dudas.

- [x] 9. FASE 8 — Módulo Actividades Sociales: GPS Haversine + asistencia
  - [x] 9.1 Implementar `ac-sociales.service.ts`, `ac-sociales.controller.ts`, `ac-sociales.routes.ts`
    - POST `/api/ac-sociales/ac-social/create` — crear actividad con `estado=PROGRAMADA`; **sin authMiddleware** (bug CU-06 intencional)
    - PATCH `/api/ac-sociales/ac-social/asignacion/:id/entrada` — calcular distancia con `calcularDistanciaMetros()` del helper Haversine; si `distancia > radio_metros` → 400 "Estás a {X}m, debes estar a menos de {Y}m"; si ya existe marcaje hoy → 409; si ok → INSERT `asistencia_social_diaria` con `hora_entrada=now()`
    - PATCH `/api/ac-sociales/ac-social/asignacion/:id/salida` — registrar `hora_salida`, calcular `horas_ganadas=(hora_salida-hora_entrada)/3600000`, UPDATE `total_horas` en `colegiados_asignados_social`; si ya registró salida hoy → 409; almacenar valor calculado aunque sea 0 o negativo
    - GET y POST `/api/ac-sociales/convenios/` — gestión de convenios (JWT)
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8_

- [x] 10. FASE 9 — Módulo Actividades Institucionales: registro con pago opcional
  - [x] 10.1 Implementar `ac-institucionales.service.ts`, `ac-institucionales.controller.ts`, `ac-institucionales.routes.ts`
    - POST `/api/ac-institucionales/ac-ins/` — crear actividad institucional (JWT, SEC_GENERAL/PRESIDENTE)
    - POST `/api/ac-institucionales/ac-ins/registrarColegiado` — si `costo > 0`: transacción atómica INSERT `colegiados_registrados_actividad_institucional` (`estado_registro=REGISTRADO`) + INSERT `origen_movimiento` + INSERT `movimientos_financieros` (`tipo=INGRESO`, `categoria="Curso"`) + INSERT `auditoria`; rollback total + 500 si cualquier paso falla
    - GET y PATCH `/api/ac-institucionales/ac-ins/:id` — consulta y actualización
    - Endpoints de asistencias para actividades institucionales
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 11. FASE 10 — Módulo Correspondencia: almacenamiento local + URL temporal
  - [x] 11.1 Implementar `correspondencia.service.ts`, `correspondencia.controller.ts`, `correspondencia.repository.ts`, `correspondencia.routes.ts`
    - POST `/api/correspondencia/crsp/` — multipart upload; guardar con `guardarArchivo('correspondencia', filename, buffer)` → ruta `storage/correspondencia/{uuid}-{filename}`; INSERT `correspondencia` con `contenido=rutaLocal` (JWT, SECRETARIO/SEC_GENERAL/PRESIDENTE)
    - GET `/api/correspondencia/crsp/ver/:id` — generar URL temporal con `generarUrlTemporal(ruta, 300)`; usar valor de `qa_settings.default_timeout` si está configurado
    - PUT `/api/correspondencia/crsp/marcarVisto/:id` — actualizar estado a "VISTO"
    - PUT `/api/correspondencia/crsp/cambiarEstado/:id` — actualizar estado dinámicamente
    - GET `/api/correspondencia/crsp/` y `getAll` — buzón del destinatario
    - Implementar endpoint `/api/files/serve?token=...` que verifica URL temporal y sirve el archivo
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 12. FASE 11 — Módulo Auditoría: solo lectura, solo PRESIDENTE, append-only
  - [x] 12.1 Implementar `auditoria.service.ts`, `auditoria.repository.ts`, `auditoria.controller.ts`, `auditoria.routes.ts`
    - GET `/api/auditorias/` — solo PRESIDENTE (403 para cualquier otro rol); lista completa ordenada por `fecha` DESC
    - Implementar interfaz `IAuditoria.registrar({id_usuario, accion, modulo, descripcion})` usada por todos los módulos
    - Prohibir UPDATE y DELETE en `auditoria`; no exponer endpoints de escritura
    - _Requirements: 13.1, 13.2, 13.3, 13.4_

- [x] 13. FASE 11b — Módulo Documentos (CU-14): almacenamiento local + bug documentado
  - [x] 13.1 Implementar `documentos.controller.ts`, `documentos.service.ts`, `documentos.routes.ts`
    - POST `/api/colegiados/documentos/:id` — multipart upload; guardar con `guardarArchivo('documentos', filename, buffer)` → ruta `storage/documentos/{uuid}-{filename}`; INSERT `documentos_colegiados`; **NO aplicar `authMiddleware`** (bug CU-14 simulado intencionalmente)
    - GET `/api/colegiados/documentos/ver/:id` — generar URL temporal 5 min
    - PUT `/api/colegiados/documentos/update/:id` — actualizar estado; si solicita mismo estado → procesar y retornar éxito sin error
    - _Requirements: 12.1, 12.2, 12.3, 12.4_

  - [x] 13.2 Checkpoint — Fases 8-11 completas
    - Asegurar que endpoints de actividades sociales, institucionales, correspondencia, documentos y auditoría respondan correctamente. Verificar que CU-06 y CU-14 aceptan requests sin token. Preguntar al usuario si hay dudas.

- [x] 14. FASE 12 — Suite Unitarias: 25-40 casos de prueba
  - [x] 14.1 Implementar definiciones de casos de prueba unitarios en el Motor_QA
    - Crear `backend/src/modules/motor-qa/runners/case-runner.ts` con interfaz `TestCaseDefinition` (codigo, nombre, tipo, modulo, ejecutar)
    - Definir casos para JWT: generación con payload correcto, verificación, expiración
    - Definir casos para bcrypt: hash generado, comparación correcta, comparación incorrecta
    - Definir casos para Haversine: dentro del radio, fuera del radio, coordenadas iguales (0m)
    - Definir casos para calcularSaldo: solo INGRESOS, solo EGRESOS, mixto, vacío
    - Definir casos para horasGanadas: cálculo normal, misma hora (0), valores límite
    - Definir casos para validadores: correo formato, campos requeridos
    - Definir casos para urlTemporal: generación y verificación, expiración
    - Asociar cada caso a suite "Unitarias" en `qa_test_cases`
    - _Requirements: 15.1, 15.2, 15.6_

  - [x] 14.2 Escribir property tests de estado de ejecución y estadísticas de métricas
    - **Property 7: Estado final es PASSED IFF todos los casos pasan**
    - **Validates: Requirements 16.3, 16.4**
    - **Property 8: Cálculo de estadísticas avg/max/min es matemáticamente correcto**
    - **Validates: Requirements 17.4, 18.2, 19.3**
    - Crear `backend/tests/unit/execution-state.test.ts` y `metrics-stats.test.ts`
    - Configurar `numRuns: 100` en `fc.assert`

- [x] 15. FASE 13 — Suite Integración: 15-25 casos de flujos completos
  - [x] 15.1 Implementar Motor_QA base: `motor-qa.service.ts`, `motor-qa.repository.ts`, `motor-qa.controller.ts`, `motor-qa.routes.ts`, `suite-runner.ts`
    - Crear `backend/src/modules/motor-qa/motor-qa.service.ts` con interfaz `IMotorQA`: `iniciarEjecucion`, `cancelarEjecucion`, `getEstadoEjecucion`, `getHistorial`
    - Crear `motor-qa.repository.ts` con lógica append-only (sin DELETE en tablas QA)
    - Crear `suite-runner.ts`: itera casos, llama `caseRunner`, persiste `qa_execution_details` y `qa_logs`
    - GET `/api/qa/suites` — lista suites activas con casos
    - POST `/api/qa/executions` — crea ejecución PENDING → ejecuta async → retorna `{executionId}`
    - GET `/api/qa/executions` — historial completo (desc)
    - GET `/api/qa/executions/:id` — detalle con details + logs + metrics
    - POST `/api/qa/executions/:id/cancel` — cancela RUNNING → CANCELLED
    - _Requirements: 15.3, 15.4, 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7_

  - [x] 15.2 Definir casos de prueba de integración en el Motor_QA
    - Flujo: signup → login → me
    - Flujo: crear colegiado → verificar auditoría
    - Flujo: registrar pago → verificar movimiento financiero INGRESO
    - Flujo: anular pago → verificar egreso de reversión
    - Flujo: upload documento sin auth (bug CU-14 verificado: 201 sin token)
    - Flujo: login campo (Colegiado/Pasante)
    - Asociar cada caso a suite "Integración" en `qa_test_cases`
    - _Requirements: 15.7_

  - [x] 15.3 Escribir tests de integración Jest + Supertest para flujos multi-módulo
    - Crear `backend/tests/integration/motor-qa.test.ts`
    - Casos: iniciar ejecución (PENDING→RUNNING→PASSED/FAILED), cancelar ejecución (CANCELLED), verificar append-only
    - _Requirements: 16.1, 16.5, 16.8_

- [x] 16. FASE 14 — Suite Sistema: 15 casos CU-01..CU-15
  - [x] 16.1 Definir e implementar los 15 casos de prueba de sistema (CU-01 a CU-15)
    - CU-01: signup completo → usuario creado con rol NO_DEFINIDO
    - CU-02: login con credenciales válidas → JWT con payload correcto
    - CU-03: crear colegiado con rol SECRETARIO → auditoría creada
    - CU-04: registrar pago de colegiatura → transacción atómica con movimiento INGRESO
    - CU-05: anular pago → movimiento EGRESO creado, INGRESO original intacto
    - CU-06: crear actividad social **sin token** → 201 (bug documentado, sin authMiddleware)
    - CU-07: marcar entrada GPS dentro del radio → `hora_entrada` registrada
    - CU-08: registrar colegiado en actividad institucional con costo → transacción atómica
    - CU-09: crear actividad institucional con rol SEC_GENERAL → 201
    - CU-10: subir correspondencia → archivo en `storage/correspondencia/`
    - CU-11: consultar movimientos de presupuesto → `saldo_calculado` dinámico (nunca leer campo almacenado)
    - CU-12: generar reporte PDF → respuesta descarga con tipo MIME correcto
    - CU-13: consultar auditoría con rol PRESIDENTE → lista completa
    - CU-14: subir documento **sin token** → 201 (bug documentado, sin authMiddleware)
    - CU-15: consultar auditoría sin rol PRESIDENTE → 403
    - Crear `backend/tests/system/cu-01-to-cu-15.test.ts`
    - Asociar cada caso a suite "Sistema" en `qa_test_cases`
    - _Requirements: 15.1, 15.8_

- [x] 17. FASE 15 — Suite Smoke: 5 casos de disponibilidad
  - [x] 17.1 Definir los 5 casos Smoke y wiring en el Motor_QA
    - Smoke-01: POST `/api/usuarios/auth/login` con usuario válido → 200
    - Smoke-02: GET `/api/usuarios/usuario/` con token → 200
    - Smoke-03: GET `/api/colegiados/colegiado/` con token → 200
    - Smoke-04: GET `/api/financiero/tesoreria/presupuestos` con token → 200
    - Smoke-05: GET `/api/auditorias/` sin token → 401 (módulo activo y protegido)
    - Asociar cada caso a suite "Smoke" en `qa_test_cases`
    - _Requirements: 15.1, 15.9_

  - [x] 17.2 Checkpoint — Fases 12-15 completas
    - Asegurar que todas las suites (Unitarias, Integración, Sistema, Smoke) definidas en Motor_QA ejecuten sin errores y los casos se persistan en `qa_execution_details`. Preguntar al usuario si hay dudas.

- [x] 18. FASE 16 — Motor de Métricas: captura CPU + RAM + tiempos
  - [x] 18.1 Implementar `motor-metricas.service.ts` con captura en tiempo real
    - Implementar `iniciarCaptura(executionId)`: crear `MetricsCaptureState` con arrays vacíos, `setInterval` cada 500ms capturando `process.memoryUsage()` (RAM en MB) y `process.cpuUsage()` (CPU en ms)
    - Implementar `registrarRequest(executionId, duracion_ms, exito)`: push a `responseTimes`, incrementar `successCount`/`failCount`
    - Implementar `finalizarCaptura(executionId)`: `clearInterval`, calcular avg/max/min de `responseTimes`, avg/max de CPU y RAM, INSERT `qa_metrics`; si falla → INSERT `qa_logs` con ERROR, no bloquear ejecución
    - Integrar `Motor_Metricas` en `suite-runner.ts`: llamar `iniciarCaptura` al inicio y `finalizarCaptura` al fin de cada ejecución
    - Implementar `calcularEstadisticas(tiempos: number[])` como función pura exportada
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

  - [x] 18.2 Implementar Módulo Reportes (CU-12/CU-13): endpoints placeholder y generación PDF
    - GET `/api/colegiados/colegiado/:id/report` — generar PDF con librería local (sin Puppeteer), responder como descarga
    - GET `/api/financiero/tesoreria/report` — PDF de tesorería
    - GET `/api/correspondencia/crsp/report` — PDF de correspondencia
    - Registrar cada reporte en `qa_reports`; si falla el registro → retornar reporte igualmente (no bloquear)
    - Exponer endpoints QA de reportes placeholder retornando 501 hasta implementación formal
    - _Requirements: 14.1, 14.2, 14.3, 24.2_

- [x] 19. FASE 17 — Suite Rendimiento: medición secuencial de tiempos
  - [x] 19.1 Implementar lógica de suite Rendimiento en el Motor_QA
    - Crear lógica en `suite-runner.ts` para modo Rendimiento: ejecutar cada caso funcional seleccionado de forma secuencial, medir tiempo individual con `Date.now()` antes/después
    - Registrar métricas de rendimiento al finalizar: `avg_response_time`, `max_response_time`, `min_response_time`, `avg_cpu`, `max_cpu`, `avg_ram`, `max_ram`
    - Asociar casos de Rendimiento a suite "Rendimiento" en `qa_test_cases`
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [x] 20. FASE 18 — Suite Carga: 10/25/50 usuarios simultáneos
  - [x] 20.1 Implementar `load-runner.ts` con concurrencia `Promise.all`
    - Crear `backend/src/modules/motor-qa/runners/load-runner.ts`
    - Para N usuarios: `Promise.all(Array.from({length: N}, () => caseRunner.execute(testCase, executionId)))`
    - Soportar niveles [10, 25, 50] configurables desde `qa_settings.load_default_users`
    - Registrar errores y degradación en `qa_logs`
    - Persistir métricas con success_count, fail_count, tiempos, CPU y RAM; almacenar 0 si no hay solicitudes reales
    - _Requirements: 19.1, 19.2, 19.3, 19.4_

- [x] 21. FASE 19 — Suite Estrés: 10/25/50/100/200 usuarios escalonados
  - [x] 21.1 Implementar `stress-runner.ts` con niveles escalonados y detección de degradación
    - Crear `backend/src/modules/motor-qa/runners/stress-runner.ts`
    - Iterar niveles [10, 25, 50, 100, 200]; para cada nivel ejecutar `loadRunner.execute(testCases, nivel, executionId)`
    - Continuar aunque haya errores en niveles previos; registrar todos los errores en `qa_logs`
    - Detectar primer nivel donde `error_rate > 10%` (umbral configurable)
    - Registrar en `qa_executions.observaciones` el nivel de primera degradación significativa; si no puede determinarse → registrar observación parcial indicando degradación detectada sin especificar nivel
    - _Requirements: 20.1, 20.2, 20.3, 20.4_

  - [x] 21.2 Checkpoint — Fases 16-19 completas
    - Asegurar que Motor_Metricas persista `qa_metrics` correctamente y que load-runner/stress-runner ejecuten sin excepciones no controladas. Preguntar al usuario si hay dudas.

- [x] 22. FASE 20 — Dashboard: PanelFuncional + PanelNoFuncional + progreso en tiempo real
  - [x] 22.1 Implementar servicios y hooks del frontend
    - Crear `frontend/src/services/api.client.ts` — axios instance con `baseURL: http://localhost:3001`
    - Crear `frontend/src/services/qa.service.ts` — llamadas: getSuites, postExecution, getExecution, cancelExecution
    - Crear `frontend/src/hooks/useSuites.ts` — carga suites activas con casos
    - Crear `frontend/src/hooks/useEjecucion.ts` — polling `GET /api/qa/executions/:id` cada 1000ms mientras estado=RUNNING; detener al llegar a PASSED/FAILED/CANCELLED
    - Crear `frontend/src/app/store.ts` — estado global con Context API o Zustand
    - _Requirements: 21.2, 21.6_

  - [x] 22.2 Implementar componentes Enterprise del Dashboard
    - Crear `frontend/src/components/Badge.tsx` — badge de estado con colores Enterprise (PENDING: #F3F4F6/#374151, RUNNING: #EFF6FF/#1D4ED8 pulsante, PASSED: #F0FDF4/#15803D, FAILED: #FEF2F2/#DC2626, CANCELLED: #F9FAFB/#9CA3AF)
    - Crear `frontend/src/components/Table.tsx`, `Card.tsx`, `LoadingSpinner.tsx`
    - Crear `frontend/src/layouts/MainLayout.tsx` — sidebar + topbar Enterprise; sin border-radius, fondo #FFFFFF
    - _Requirements: 21.1_

  - [x] 22.3 Implementar PanelFuncional con SuiteAccordion y CasoItem
    - Crear `frontend/src/features/dashboard/PanelFuncional.tsx` — lista suites funcionales: Unitarias, Integración, Sistema, Smoke
    - Crear `SuiteAccordion.tsx` — accordion expandible por suite con casos de prueba
    - Crear `CasoItem.tsx` — checkbox + código + nombre de cada caso; todos marcados por defecto
    - _Requirements: 21.2, 21.3_

  - [x] 22.4 Implementar PanelNoFuncional y ProgresoEjecucion
    - Crear `frontend/src/features/dashboard/PanelNoFuncional.tsx` — listado Rendimiento, Carga, Estrés con checkbox de selección múltiple y `ConfigSelector` para N usuarios en Carga/Estrés
    - Crear `ProgresoEjecucion.tsx` — barra de progreso visible solo en estado RUNNING; muestra `casosCompletados/total` + nombre del caso actual + logs recientes; oculto en PENDING
    - Validar antes de ejecutar: al menos 1 caso activo en suite funcional con configuración válida
    - Integrar en `DashboardPage.tsx`: flujo completo POST execution → polling → mostrar estado final
    - _Requirements: 21.2, 21.4, 21.5, 21.6_

- [x] 23. FASE 21 — Historial de Ejecuciones: lista append-only con estado visual
  - [x] 23.1 Implementar página y componentes de Historial
    - Crear `frontend/src/services/historial.service.ts` — `getHistorial(): Promise<QaExecution[]>`
    - Crear `frontend/src/hooks/useHistorial.ts` — carga historial ordenado por fecha desc
    - Crear `frontend/src/features/historial/TablaEjecuciones.tsx` — tabla con columnas: fecha_inicio, fecha_fin, duracion_ms, estado (Badge), suite
    - Crear `frontend/src/features/historial/FilaEjecucion.tsx` — fila clickeable que abre ModalDetalle; **sin botón de eliminar** (append-only enforced en UI)
    - Integrar en `HistorialPage.tsx`
    - _Requirements: 22.1, 22.2, 22.3, 22.4_

- [x] 24. FASE 22 — Modal de Detalle: 4 tabs (Resumen / Resultado / Logs / Métricas)
  - [x] 24.1 Implementar ModalDetalle con sus 4 tabs
    - Crear `frontend/src/features/modal-detalle/ModalDetalle.tsx` — modal con header (Ejecución #id + Badge estado + botón cerrar) y 4 tabs
    - Crear `TabResumen.tsx` — estado, fecha_inicio, fecha_fin, duracion_ms, usuario, observaciones, conteo pasados/fallidos/total
    - Crear `TabResultado.tsx` — lista `qa_execution_details` con estado, mensaje, duracion_ms por caso
    - Crear `TabLogs.tsx` — lista `qa_logs` con filtros por nivel (INFO/WARN/ERROR/DEBUG) e indicadores de color por nivel
    - Crear `TabMetricas.tsx` — tarjetas con avg/max/min response_time, avg/max CPU, avg/max RAM, success_count, fail_count, total_requests
    - _Requirements: 23.1, 23.2, 23.3, 23.4, 23.5_

  - [x] 24.2 Checkpoint — Fases 20-22 completas
    - Asegurar que Dashboard, Historial y Modal se renderizan sin errores, el polling funciona y el Modal muestra datos reales de `qa_executions`. Preguntar al usuario si hay dudas.

- [x] 25. FASE 23 — Integración Final: validación completa E2E desde Electron
  - [x] 25.1 Implementar detección y limpieza de ejecuciones huérfanas al arrancar
    - En `server.ts` (al inicio, tras migraciones): consultar ejecuciones con estado RUNNING en `qa_executions` y marcarlas como CANCELLED con `observaciones="Interrumpida por reinicio del servidor"`
    - _Requirements: 16.7 (manejo de errores del Motor_QA)_

  - [x] 25.2 Implementar validación de aislamiento en arranque
    - Verificar que `DATABASE_URL` apunte a localhost/127.0.0.1; de lo contrario `process.exit(1)` con mensaje de error crítico en logs
    - Verificar que no haya llamadas HTTP salientes (no axios a URLs externas, no fetch a servicios en la nube)
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [x] 25.3 Implementar rol de validación en Frontend (ErrorRolPage)
    - En `App.tsx`: decodificar JWT al cargar la app; si `fecha_actual < fecha_inicio` o `fecha_actual > fecha_fin` → redirigir a `ErrorRolPage` con mensaje "rol expirado"
    - Si `activo === false` → redirigir a `ErrorRolPage` con mensaje "rol inactivo"
    - Si ambas condiciones → mostrar mensaje del primer estado detectado
    - _Requirements: 6.4, 6.5, 6.6_

  - [x] 25.4 Wiring final: registrar todas las rutas en Express app y verificar estructura de archivos
    - En `app.ts`: registrar todos los routers de módulos bajo sus rutas base correctas
    - Verificar que `storage/correspondencia/` y `storage/documentos/` existan y sean escribibles
    - Verificar que `reports/` y `history/` existan
    - Exponer `frontend/src/types/qa.types.ts` con tipos QA compartidos entre frontend y backend
    - _Requirements: 1.4, 2.1, 24.1, 24.3_

  - [x] 25.5 Checkpoint final — Validación completa del sistema
    - Asegurar que todos los tests pasen (unit, integration, system), que la app Electron abre el Dashboard, que una ejecución completa (PENDING→RUNNING→PASSED/FAILED) funcione E2E y que el Modal muestre datos reales. Preguntar al usuario si hay dudas antes de cerrar.

---

## Notes

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido, pero se recomienda ejecutarlas para garantizar la cobertura de propiedades universales definidas en el diseño.
- Las fases son **estrictamente secuenciales**: no avanzar a la siguiente fase con errores críticos no resueltos en la fase actual (Requirement 25.2).
- Los bugs CU-06 y CU-14 son **intencionales y documentados**: el endpoint de actividades sociales (POST create) y el de documentos (POST upload) no deben tener `authMiddleware`. Las suites de Sistema verifican explícitamente este comportamiento.
- El saldo de presupuesto **nunca debe leerse del campo `saldo_restante` almacenado**; siempre se calcula dinámicamente con `calcularSaldo()`.
- El historial de ejecuciones es **append-only**: ningún registro en `qa_executions`, `qa_execution_details`, `qa_metrics`, `qa_logs` ni `auditoria` debe poder eliminarse.
- Las propiedades PBT usan **fast-check con `numRuns: 100`** y la etiqueta `// Feature: qa-lab-cdplp, Property N: <texto>` en cada test.
- El campo `contrasena` de `usuarios` y `pin_acceso` de `colegiados`/`pasantes` **nunca deben retornarse** en respuestas de la API.


## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["1.4", "2.1"] },
    { "id": 3, "tasks": ["2.2", "3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["4.2", "4.3"] },
    { "id": 7, "tasks": ["4.4", "4.5"] },
    { "id": 8, "tasks": ["4.6"] },
    { "id": 9, "tasks": ["5.1", "6.1"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["7.2", "8.1"] },
    { "id": 12, "tasks": ["8.2", "8.3"] },
    { "id": 13, "tasks": ["9.1", "10.1"] },
    { "id": 14, "tasks": ["11.1", "12.1"] },
    { "id": 15, "tasks": ["13.1"] },
    { "id": 16, "tasks": ["14.1"] },
    { "id": 17, "tasks": ["14.2", "15.1"] },
    { "id": 18, "tasks": ["15.2", "15.3"] },
    { "id": 19, "tasks": ["16.1"] },
    { "id": 20, "tasks": ["17.1"] },
    { "id": 21, "tasks": ["18.1", "18.2"] },
    { "id": 22, "tasks": ["19.1"] },
    { "id": 23, "tasks": ["20.1"] },
    { "id": 24, "tasks": ["21.1"] },
    { "id": 25, "tasks": ["22.1"] },
    { "id": 26, "tasks": ["22.2"] },
    { "id": 27, "tasks": ["22.3", "22.4"] },
    { "id": 28, "tasks": ["23.1"] },
    { "id": 29, "tasks": ["24.1"] },
    { "id": 30, "tasks": ["25.1", "25.2", "25.3"] },
    { "id": 31, "tasks": ["25.4"] }
  ]
}
```
