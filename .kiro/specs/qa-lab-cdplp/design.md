# Documento de Diseño Técnico — QA-LAB CDPLP

## Overview

QA-LAB CDPLP es una plataforma de escritorio Enterprise construida con Electron + React + TypeScript (frontend), Node.js + Express + TypeScript (backend) y PostgreSQL + Prisma (persistencia). Opera como laboratorio QA completamente aislado: simula el comportamiento del sistema CDPLP real sin conectarse nunca a sus recursos de producción.

### Objetivos del diseño

- Simular fielmente los 15 casos de uso del CDPLP (CU-01..CU-15) como API REST local
- Proveer un Motor_QA que orqueste suites de pruebas funcionales y no funcionales
- Capturar métricas en tiempo real de CPU, RAM y tiempos de respuesta durante cada ejecución
- Mantener historial append-only e inmutable de todas las ejecuciones
- Garantizar el aislamiento total: sin red externa, sin BD de producción

### Restricciones clave

| Restricción | Valor |
|---|---|
| Base de datos | Solo `localhost` / `127.0.0.1` |
| Almacenamiento de archivos | `storage/` local (sin S3) |
| Reportes | Librería PDF local (sin Puppeteer headless externo) |
| JWT expiration | 8 horas |
| Bcrypt cost factor | mínimo 10 rondas |
| Historial QA | Append-only, nunca se elimina |

---

## Architecture

### Diagrama de arquitectura general

```mermaid
graph TB
    subgraph "Electron Shell"
        UI["React + TypeScript\nVite Dev Server / Prod Bundle"]
    end

    subgraph "Backend (Node.js + Express)"
        API["REST API\n:3001"]
        AuthMW["authMiddleware\n(JWT + DB role check)"]
        MotorQA["Motor_QA\nOrquestador de suites"]
        MotorMetricas["Motor_Metricas\nCPU / RAM / Tiempos"]
        FileStore["FileStorage\nstorage/ local"]
        PDFGen["PDF Generator\n(librería local)"]
    end

    subgraph "Base de Datos"
        PG["PostgreSQL\n:5432"]
        Prisma["Prisma ORM"]
        DomainTables["Tablas de Dominio\n(CDPLP simulado)"]
        QATables["Tablas QA\n(suites, ejecuciones,\nmétricas, logs)"]
    end

    UI -->|"HTTP / IPC"| API
    API --> AuthMW
    API --> MotorQA
    API --> MotorMetricas
    API --> FileStore
    API --> PDFGen
    Prisma --> PG
    PG --> DomainTables
    PG --> QATables
    API --> Prisma
    MotorQA --> Prisma
    MotorMetricas --> Prisma
```

### Diagrama de capas

```mermaid
graph LR
    subgraph Frontend
        Pages --> Components
        Components --> Hooks
        Hooks --> Services["API Services\n(axios)"]
    end

    subgraph Backend
        Routes --> Controllers
        Controllers --> Services2["Business Services"]
        Services2 --> Repositories
        Repositories --> Prisma2["Prisma Client"]
    end

    Services -->|HTTP REST| Routes
```

### Comunicación Electron ↔ React

El frontend React corre embebido dentro de la ventana Electron. Durante desarrollo usa Vite dev server en puerto 5173; en producción usa el bundle compilado. El proceso renderer se comunica con el backend Express en `http://localhost:3001` directamente mediante HTTP (no IPC), simplificando el diseño y facilitando las pruebas.

---

## Components and Interfaces

### Backend — Módulos

| Módulo | Responsabilidad | Ruta base |
|---|---|---|
| `auth` | Signup, login, login campo, me | `/api/usuarios/auth` |
| `usuarios` | CRUD usuarios, activar/desactivar | `/api/usuarios/usuario` |
| `roles` | Asignación y consulta de roles | `/api/usuarios/roles` |
| `colegiados` | CRUD colegiados, pagos, documentos, invitados, pasantes | `/api/colegiados` |
| `tesoreria` | Presupuestos y movimientos financieros | `/api/financiero/tesoreria` |
| `ac-sociales` | Actividades sociales, convenios, asistencia GPS | `/api/ac-sociales` |
| `ac-institucionales` | Actividades institucionales, registros, asistencias | `/api/ac-institucionales` |
| `correspondencia` | Correspondencia y almacenamiento local | `/api/correspondencia/crsp` |
| `auditoria` | Consulta de logs de auditoría (solo PRESIDENTE) | `/api/auditorias` |
| `motor-qa` | Suites, casos, ejecuciones, control de estado | `/api/qa` |
| `metricas` | Captura y cálculo de métricas | Interno + `/api/qa/metrics` |
| `reportes` | Generación PDF local | Endpoints por módulo |

### Backend — Interfaces de servicio clave

```typescript
// Motor QA
interface IMotorQA {
  iniciarEjecucion(suiteIds: number[], usuario: string): Promise<QaExecution>
  cancelarEjecucion(executionId: number): Promise<void>
  getEstadoEjecucion(executionId: number): Promise<QaExecution>
  getHistorial(): Promise<QaExecution[]>
}

// Motor Métricas
interface IMotorMetricas {
  iniciarCaptura(executionId: number): void
  registrarRequest(executionId: number, duracion_ms: number, exito: boolean): void
  finalizarCaptura(executionId: number): Promise<QaMetrics>
}

// Almacenamiento local
interface IFileStorage {
  guardar(categoria: 'correspondencia' | 'documentos', filename: string, buffer: Buffer): Promise<string>
  generarUrlTemporal(ruta: string, expiresInSeconds?: number): string
  verificarUrl(token: string): { valida: boolean; ruta?: string }
}

// Auditoría
interface IAuditoria {
  registrar(params: {
    id_usuario: number
    accion: string
    modulo: string
    descripcion: string
  }): Promise<void>
}
```

### Frontend — Componentes principales

```
Dashboard
├── PanelFuncional
│   ├── SuiteAccordion (Unitarias / Integración / Sistema / Smoke)
│   │   └── CasoItem (código, nombre, checkbox)
│   └── BotonEjecutar
├── PanelNoFuncional
│   ├── SuiteCard (Rendimiento / Carga / Estrés)
│   │   ├── Checkbox selección
│   │   └── ConfigSelector (N usuarios para Carga/Estrés)
│   └── ProgresoEjecucion (visible solo en RUNNING)
└── StatusBar

HistorialPage
├── TablaEjecuciones (ordenada por fecha desc)
└── FilaEjecucion → abre ModalDetalle

ModalDetalle
├── TabResumen
├── TabResultado (qa_execution_details)
├── TabLogs (qa_logs con filtro por nivel)
└── TabMetricas (qa_metrics en tarjetas)
```

---

## Data Models

### Tablas QA — Schema Prisma (extensión sin modificar originales)

```prisma
// Enums QA
enum QaEstadoEjecucion {
  PENDING
  RUNNING
  PASSED
  FAILED
  CANCELLED
}

enum QaNivelLog {
  INFO
  WARN
  ERROR
  DEBUG
}

enum QaTipoReporte {
  PDF
  EXCEL
  JSON
}

// Suites de prueba
model qa_test_suites {
  id          Int             @id @default(autoincrement())
  nombre      String          @db.VarChar(100)
  descripcion String?
  activo      Boolean         @default(true)
  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt
  test_cases  qa_test_cases[]
}

// Casos de prueba
model qa_test_cases {
  id          Int                    @id @default(autoincrement())
  codigo      String                 @unique @db.VarChar(20)
  nombre      String                 @db.VarChar(200)
  descripcion String?
  tipo        String                 @db.VarChar(50)  // FUNCIONAL | NO_FUNCIONAL
  modulo      String                 @db.VarChar(100)
  activo      Boolean                @default(true)
  suiteId     Int
  suite       qa_test_suites         @relation(fields: [suiteId], references: [id])
  detalles    qa_execution_details[]
  createdAt   DateTime               @default(now())
  updatedAt   DateTime               @updatedAt
}

// Ejecuciones (append-only)
model qa_executions {
  id           Int                    @id @default(autoincrement())
  fecha_inicio DateTime               @default(now())
  fecha_fin    DateTime?
  duracion_ms  Int?
  estado       QaEstadoEjecucion      @default(PENDING)
  usuario      String                 @db.VarChar(100)
  observaciones String?
  detalles     qa_execution_details[]
  metricas     qa_metrics[]
  logs         qa_logs[]
  reportes     qa_reports[]
  createdAt    DateTime               @default(now())
  updatedAt    DateTime               @updatedAt
}

// Detalles por caso (append-only)
model qa_execution_details {
  id          Int            @id @default(autoincrement())
  executionId Int
  testCaseId  Int
  estado      String         @db.VarChar(20)  // PASSED | FAILED | SKIPPED
  mensaje     String?
  duracion_ms Int?
  execution   qa_executions  @relation(fields: [executionId], references: [id], onDelete: NoAction)
  testCase    qa_test_cases  @relation(fields: [testCaseId], references: [id], onDelete: NoAction)
  createdAt   DateTime       @default(now())
}

// Métricas por ejecución
model qa_metrics {
  id                Int           @id @default(autoincrement())
  executionId       Int           @unique
  avg_response_time Float?
  max_response_time Float?
  min_response_time Float?
  avg_cpu           Float?
  max_cpu           Float?
  avg_ram           Float?
  max_ram           Float?
  success_count     Int           @default(0)
  fail_count        Int           @default(0)
  total_requests    Int           @default(0)
  execution         qa_executions @relation(fields: [executionId], references: [id], onDelete: NoAction)
  createdAt         DateTime      @default(now())
}

// Logs de ejecución (append-only)
model qa_logs {
  id          Int           @id @default(autoincrement())
  executionId Int
  nivel       QaNivelLog
  mensaje     String
  timestamp   DateTime      @default(now())
  execution   qa_executions @relation(fields: [executionId], references: [id], onDelete: NoAction)
}

// Reportes generados
model qa_reports {
  id             Int           @id @default(autoincrement())
  executionId    Int
  tipo           QaTipoReporte
  nombre_archivo String        @db.VarChar(200)
  ruta           String        @db.VarChar(500)
  execution      qa_executions @relation(fields: [executionId], references: [id], onDelete: NoAction)
  createdAt      DateTime      @default(now())
}

// Configuración del sistema QA
model qa_settings {
  id          Int     @id @default(autoincrement())
  clave       String  @unique @db.VarChar(100)
  valor       String  @db.VarChar(500)
  descripcion String?
}
```

### Seeds

```typescript
// qa_test_suites
const suites = [
  { nombre: 'Unitarias',     descripcion: 'Pruebas unitarias de funciones puras y helpers' },
  { nombre: 'Integración',   descripcion: 'Pruebas de flujos completos multi-módulo' },
  { nombre: 'Sistema',       descripcion: 'Pruebas E2E de los 15 casos de uso CDPLP' },
  { nombre: 'Smoke',         descripcion: 'Verificación rápida de disponibilidad de módulos' },
  { nombre: 'Rendimiento',   descripcion: 'Medición de tiempos de respuesta secuenciales' },
  { nombre: 'Carga',         descripcion: 'Pruebas con 10/25/50 usuarios simultáneos' },
  { nombre: 'Estrés',        descripcion: 'Pruebas escalonadas 10/25/50/100/200 usuarios' },
]

// qa_settings
const settings = [
  { clave: 'load_default_users',   valor: '10',    descripcion: 'Usuarios simultáneos por defecto en pruebas de carga' },
  { clave: 'stress_default_limit', valor: '200',   descripcion: 'Límite máximo de usuarios en pruebas de estrés' },
  { clave: 'default_timeout',      valor: '30000', descripcion: 'Timeout por defecto por caso de prueba (ms)' },
]
```

### Modelo de datos de dominio — relaciones clave

```mermaid
erDiagram
    usuarios ||--o{ roles : "tiene"
    usuarios ||--o{ correspondencia : "destinatario"
    usuarios ||--o{ auditoria : "genera"
    usuarios ||--o{ actividades_institucionales : "responsable"

    colegiados ||--o{ pagos_colegiados : "realiza"
    colegiados ||--o{ documentos_colegiados : "posee"
    colegiados ||--o{ colegiados_asignados_social : "asignado a"
    colegiados ||--o{ colegiados_registrados_actividad_institucional : "registrado en"

    pagos_colegiados ||--o{ origen_movimiento : "origina"
    origen_movimiento ||--o{ movimientos_financieros : "genera"
    movimientos_financieros }o--|| presupuestos : "afecta"

    actividades_sociales ||--o{ colegiados_asignados_social : "contiene"
    colegiados_asignados_social ||--o{ asistencia_social_diaria : "tiene"
    actividades_sociales }o--|| convenio : "pertenece"

    actividades_institucionales ||--o{ colegiados_registrados_actividad_institucional : "contiene"

    qa_executions ||--o{ qa_execution_details : "contiene"
    qa_executions ||--o| qa_metrics : "tiene"
    qa_executions ||--o{ qa_logs : "genera"
    qa_executions ||--o{ qa_reports : "produce"
    qa_test_suites ||--o{ qa_test_cases : "agrupa"
    qa_test_cases ||--o{ qa_execution_details : "referenciado en"
```

---

## Estructura de Directorios Detallada

### Raíz del proyecto

```
qa-lab/
├── schema.prisma               ← fuente de verdad del dominio (ORIGINAL + QA)
├── endpoints.json              ← endpoints a simular
├── casos-prueba.json           ← casos de uso funcionales (CU-01..CU-15)
├── .env                        ← DATABASE_URL (solo localhost)
├── frontend/
├── backend/
├── database/
│   └── migrations/             ← migraciones Prisma
├── storage/
│   ├── correspondencia/        ← archivos de correspondencia {uuid}-{filename}
│   └── documentos/             ← documentos de colegiados {uuid}-{filename}
├── tests/                      ← tests E2E / integración transversales
├── reports/                    ← reportes PDF/Excel/JSON generados
├── history/                    ← snapshots históricos de ejecuciones (JSON)
└── docs/                       ← documentación técnica adicional
```

### Backend

```
backend/
├── package.json
├── tsconfig.json
├── src/
│   ├── app.ts                  ← Express app factory + middlewares globales
│   ├── server.ts               ← arranque, validación DB host, migraciones
│   ├── config/
│   │   ├── env.ts              ← validación de variables de entorno
│   │   ├── jwt.config.ts       ← secret, expiración 8h
│   │   └── storage.config.ts   ← rutas base de storage/
│   ├── database/
│   │   ├── prisma.client.ts    ← singleton PrismaClient
│   │   └── seed.ts             ← seeds de qa_test_suites y qa_settings
│   ├── middlewares/
│   │   ├── auth.middleware.ts  ← verificación JWT + rol en DB
│   │   ├── error.middleware.ts ← manejador global de errores
│   │   └── upload.middleware.ts← multer (memoria)
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts     ← signup, login, loginCampo, me
│   │   │   └── auth.routes.ts
│   │   ├── usuarios/
│   │   │   ├── usuarios.controller.ts
│   │   │   ├── usuarios.service.ts
│   │   │   ├── usuarios.repository.ts
│   │   │   └── usuarios.routes.ts
│   │   ├── roles/
│   │   │   ├── roles.controller.ts
│   │   │   ├── roles.service.ts
│   │   │   ├── roles.repository.ts
│   │   │   └── roles.routes.ts
│   │   ├── colegiados/
│   │   │   ├── colegiados.controller.ts
│   │   │   ├── colegiados.service.ts
│   │   │   ├── colegiados.repository.ts
│   │   │   └── colegiados.routes.ts
│   │   ├── pagos/
│   │   │   ├── pagos.controller.ts
│   │   │   ├── pagos.service.ts    ← transacción atómica pago/anulación
│   │   │   ├── pagos.repository.ts
│   │   │   └── pagos.routes.ts
│   │   ├── tesoreria/
│   │   │   ├── tesoreria.controller.ts
│   │   │   ├── tesoreria.service.ts    ← cálculo dinámico de saldo
│   │   │   ├── tesoreria.repository.ts
│   │   │   └── tesoreria.routes.ts
│   │   ├── actividades-sociales/
│   │   │   ├── ac-sociales.controller.ts
│   │   │   ├── ac-sociales.service.ts  ← haversine + asistencia GPS
│   │   │   ├── ac-sociales.repository.ts
│   │   │   └── ac-sociales.routes.ts
│   │   ├── actividades-institucionales/
│   │   │   ├── ac-institucionales.controller.ts
│   │   │   ├── ac-institucionales.service.ts
│   │   │   ├── ac-institucionales.repository.ts
│   │   │   └── ac-institucionales.routes.ts
│   │   ├── correspondencia/
│   │   │   ├── correspondencia.controller.ts
│   │   │   ├── correspondencia.service.ts
│   │   │   ├── correspondencia.repository.ts
│   │   │   └── correspondencia.routes.ts
│   │   ├── documentos/
│   │   │   ├── documentos.controller.ts
│   │   │   ├── documentos.service.ts
│   │   │   └── documentos.routes.ts    ← SIN authMiddleware (bug CU-14)
│   │   ├── auditoria/
│   │   │   ├── auditoria.controller.ts
│   │   │   ├── auditoria.service.ts    ← append-only, solo PRESIDENTE
│   │   │   ├── auditoria.repository.ts
│   │   │   └── auditoria.routes.ts
│   │   └── motor-qa/
│   │       ├── motor-qa.controller.ts
│   │       ├── motor-qa.service.ts     ← orquestador principal
│   │       ├── motor-qa.repository.ts
│   │       ├── motor-qa.routes.ts
│   │       ├── motor-metricas.service.ts
│   │       └── runners/
│   │           ├── suite-runner.ts         ← ejecuta una suite completa
│   │           ├── case-runner.ts          ← ejecuta un caso individual
│   │           ├── load-runner.ts          ← concurrencia N usuarios
│   │           └── stress-runner.ts        ← escalonado 10..200
│   ├── helpers/
│   │   ├── haversine.ts            ← fórmula Haversine pura
│   │   ├── saldo-presupuesto.ts    ← cálculo dinámico de saldo
│   │   ├── url-temporal.ts         ← firma/verifica URLs temporales
│   │   ├── pdf-generator.ts        ← generación PDF sin Puppeteer
│   │   └── file-storage.ts         ← guardado/lectura storage/ local
│   └── types/
│       ├── express.d.ts            ← extensión Request con user
│       └── qa.types.ts             ← tipos QA compartidos
└── tests/
    ├── unit/
    │   ├── haversine.test.ts
    │   ├── jwt.test.ts
    │   ├── bcrypt.test.ts
    │   ├── saldo-presupuesto.test.ts
    │   ├── url-temporal.test.ts
    │   └── horas-asistencia.test.ts
    ├── integration/
    │   ├── auth.test.ts
    │   ├── colegiados.test.ts
    │   ├── pagos.test.ts
    │   └── motor-qa.test.ts
    └── system/
        └── cu-01-to-cu-15.test.ts
```

### Frontend

```
frontend/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── electron/
│   ├── main.ts             ← proceso principal Electron
│   ├── preload.ts          ← contextBridge mínimo
│   └── menu.ts             ← menú nativo de escritorio
└── src/
    ├── main.tsx            ← punto de entrada React
    ├── App.tsx             ← router principal
    ├── app/
    │   └── store.ts        ← estado global (Context API o Zustand)
    ├── pages/
    │   ├── DashboardPage.tsx
    │   ├── HistorialPage.tsx
    │   └── ErrorRolPage.tsx
    ├── layouts/
    │   └── MainLayout.tsx  ← sidebar + topbar Enterprise
    ├── features/
    │   ├── dashboard/
    │   │   ├── PanelFuncional.tsx
    │   │   ├── SuiteAccordion.tsx
    │   │   ├── CasoItem.tsx
    │   │   ├── PanelNoFuncional.tsx
    │   │   ├── SuiteCard.tsx
    │   │   └── ProgresoEjecucion.tsx
    │   ├── historial/
    │   │   ├── TablaEjecuciones.tsx
    │   │   └── FilaEjecucion.tsx
    │   └── modal-detalle/
    │       ├── ModalDetalle.tsx
    │       ├── TabResumen.tsx
    │       ├── TabResultado.tsx
    │       ├── TabLogs.tsx
    │       └── TabMetricas.tsx
    ├── components/
    │   ├── Badge.tsx           ← badge de estado con color
    │   ├── Table.tsx
    │   ├── Card.tsx
    │   └── LoadingSpinner.tsx
    ├── services/
    │   ├── api.client.ts       ← axios instance con baseURL :3001
    │   ├── qa.service.ts       ← llamadas al Motor_QA
    │   └── historial.service.ts
    ├── hooks/
    │   ├── useEjecucion.ts     ← polling de estado RUNNING
    │   ├── useSuites.ts
    │   └── useHistorial.ts
    ├── types/
    │   └── qa.types.ts
    └── styles/
        ├── globals.css         ← variables CSS Enterprise
        └── enterprise.css      ← sin bordes redondeados, paleta corporativa
```

## Flujo de Datos — Procesos Críticos

### 1. Flujo de Autenticación (CU-01 y CU-02)

```mermaid
sequenceDiagram
    participant C as Cliente (Frontend)
    participant A as AuthController
    participant S as AuthService
    participant R as UsersRepository
    participant DB as PostgreSQL

    Note over C,DB: SIGNUP
    C->>A: POST /api/usuarios/auth/signup {nombre,apellido,correo,contrasena,telefono,direccion}
    A->>S: signup(dto)
    S->>R: findByCorreo(correo)
    R->>DB: SELECT FROM usuarios WHERE correo=?
    alt correo ya existe
        DB-->>R: usuario encontrado
        R-->>S: usuario
        S-->>A: throw ConflictException
        A-->>C: 400 "Ya existe"
    else correo libre
        S->>S: bcrypt.hash(contrasena, 10)
        S->>R: createUsuario(data)
        R->>DB: INSERT INTO usuarios + INSERT INTO roles (NO_DEFINIDO)
        DB-->>R: nuevo usuario
        S->>AuditoriaService: registrar("CREÓ","Usuarios","Se registró usuario X")
        A-->>C: 201 { user, token }
    end

    Note over C,DB: LOGIN
    C->>A: POST /api/usuarios/auth/login {correo, contrasena}
    A->>S: login(dto)
    S->>R: findByCorreo(correo)
    alt no existe
        S-->>A: throw UnauthorizedException
        A-->>C: 401
    else existe
        S->>S: bcrypt.compare(contrasena, hash)
        alt no coincide
            S-->>A: throw UnauthorizedException
            A-->>C: 401
        else coincide
            S->>R: findRolActivo(userId)
            R->>DB: SELECT FROM roles WHERE id_usuario=? AND activo=true
            S->>S: jwt.sign({userId, rol:{...}}, secret, {expiresIn:'8h'})
            A-->>C: 200 { user, token }
        end
    end
```

**Decisión de diseño**: El `authMiddleware` verifica el rol en la BD en cada request protegido, no confía solo en el JWT. Esto tiene un costo de 1 query extra por request protegido, que es aceptable para un entorno de pruebas.

### 2. Flujo de Pago con Transacción Atómica (CU-04)

```mermaid
sequenceDiagram
    participant C as Cliente
    participant P as PagosController
    participant S as PagosService
    participant DB as PostgreSQL (Prisma $transaction)

    C->>P: POST /api/colegiados/pagos/:id {concepto,fecha_pago,monto}
    P->>S: registrarPago(colegiadoId, dto)
    S->>DB: BEGIN TRANSACTION
    S->>DB: INSERT INTO pagos_colegiados (estado="REALIZADO")
    S->>DB: INSERT INTO origen_movimiento (tipo="COLEGIATURA")
    S->>DB: INSERT INTO movimientos_financieros (tipo="INGRESO", presupuesto=1)
    alt ÉXITO
        DB-->>S: commit OK
        S->>DB: INSERT INTO auditoria
        P-->>C: 201 { pago, movimiento }
    else FALLO en cualquier paso
        DB-->>S: rollback
        P-->>C: 500 "Error en transacción"
    end
```

**Implementación con Prisma**:
```typescript
await prisma.$transaction(async (tx) => {
  const pago = await tx.pagos_colegiados.create({ data: { ...dto, estado_pago: 'REALIZADO' } })
  const origen = await tx.origen_movimiento.create({
    data: { tipo_origen: 'COLEGIATURA', id_pago_colegiado: pago.id_pago, monto: dto.monto }
  })
  await tx.movimientos_financieros.create({
    data: {
      id_presupuesto: 1,
      tipo_movimiento: 'INGRESO',
      categoria: 'Colegiatura',
      monto: dto.monto,
      id_origen: origen.id_origen
    }
  })
})
```

### 3. Flujo GPS Haversine (CU-07)

```mermaid
sequenceDiagram
    participant C as Colegiado (App campo)
    participant AC as AcSocialesController
    participant S as AcSocialesService
    participant H as haversine.ts
    participant DB as PostgreSQL

    C->>AC: PATCH /api/ac-sociales/ac-social/asignacion/:id/entrada {lat, lon}
    AC->>S: marcarEntrada(asignacionId, lat, lon)
    S->>DB: SELECT actividad (latitud, longitud, radio_metros)
    S->>H: calcularDistancia(latColegiado,lonColegiado,latActividad,lonActividad)
    H-->>S: distanciaMetros

    alt distancia > radio_metros
        S-->>AC: throw BadRequest
        AC-->>C: 400 "Estás a {X}m, debes estar a menos de {Y}m"
    else dentro del radio
        S->>DB: SELECT asistencia_social_diaria WHERE fecha=hoy
        alt ya existe marcaje hoy
            S-->>AC: throw Conflict
            AC-->>C: 409 "Ya existe marcaje para hoy"
        else primer marcaje
            S->>DB: INSERT INTO asistencia_social_diaria (hora_entrada=now())
            AC-->>C: 200 { asistencia }
        end
    end
```

**Fórmula Haversine** — implementación en `helpers/haversine.ts`:
```typescript
export function calcularDistanciaMetros(
  lat1: number, lon1: number,
  lat2: number, lon2: number
): number {
  const R = 6371000 // Radio de la Tierra en metros
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}
```

### 4. Flujo del Motor QA

```mermaid
stateDiagram-v2
    [*] --> PENDING: iniciarEjecucion()
    PENDING --> RUNNING: primeraIteracion()
    RUNNING --> PASSED: todosPasaron()
    RUNNING --> FAILED: algunoFallo()
    RUNNING --> CANCELLED: cancelarEjecucion()
    PASSED --> [*]
    FAILED --> [*]
    CANCELLED --> [*]
```

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant MQA as MotorQA Service
    participant MET as MotorMetricas
    participant DB as PostgreSQL

    UI->>MQA: POST /api/qa/executions {suiteIds, usuario}
    MQA->>DB: INSERT qa_executions (estado=PENDING)
    MQA-->>UI: 201 { executionId }

    MQA->>MQA: [async] ejecutarSuites(executionId, suiteIds)
    MQA->>DB: UPDATE qa_executions SET estado=RUNNING
    MET->>MET: iniciarCaptura(executionId) ← interval CPU/RAM

    loop Para cada caso de prueba
        MQA->>MQA: ejecutarCaso(testCase)
        Note right of MQA: Date.now() antes/después
        MQA->>DB: INSERT qa_execution_details (estado, mensaje, duracion_ms)
        MQA->>DB: INSERT qa_logs (nivel, mensaje)
        MET->>MET: registrarRequest(duracion_ms, exito)
    end

    MET->>MET: finalizarCaptura(executionId)
    MET->>DB: INSERT qa_metrics (avg/max/min CPU/RAM/tiempo)
    MQA->>DB: UPDATE qa_executions SET estado=PASSED|FAILED, fecha_fin, duracion_ms

    UI->>MQA: GET /api/qa/executions/:id (polling cada 1s)
    MQA-->>UI: { estado, progreso, logsRecientes }
```

### 5. Flujo del Motor de Métricas

```typescript
// motor-metricas.service.ts
class MotorMetricasService {
  private captures = new Map<number, MetricsCaptureState>()

  iniciarCaptura(executionId: number): void {
    const state: MetricsCaptureState = {
      cpuSamples: [],
      ramSamples: [],
      responseTimes: [],
      successCount: 0,
      failCount: 0,
      startCpuUsage: process.cpuUsage(),
      intervalId: setInterval(() => this.capturarMuestra(executionId), 500)
    }
    this.captures.set(executionId, state)
  }

  private capturarMuestra(executionId: number): void {
    const state = this.captures.get(executionId)
    if (!state) return
    const mem = process.memoryUsage()
    const cpu = process.cpuUsage(state.startCpuUsage)
    state.ramSamples.push(mem.heapUsed / 1024 / 1024) // MB
    state.cpuSamples.push((cpu.user + cpu.system) / 1000) // ms
  }

  registrarRequest(executionId: number, duracion_ms: number, exito: boolean): void {
    const state = this.captures.get(executionId)
    if (!state) return
    state.responseTimes.push(duracion_ms)
    exito ? state.successCount++ : state.failCount++
  }

  async finalizarCaptura(executionId: number): Promise<void> {
    const state = this.captures.get(executionId)
    if (!state) return
    clearInterval(state.intervalId)
    this.captures.delete(executionId)

    const times = state.responseTimes
    const metrics = {
      executionId,
      avg_response_time: times.length ? avg(times) : 0,
      max_response_time: times.length ? Math.max(...times) : 0,
      min_response_time: times.length ? Math.min(...times) : 0,
      avg_cpu: avg(state.cpuSamples),
      max_cpu: Math.max(...state.cpuSamples, 0),
      avg_ram: avg(state.ramSamples),
      max_ram: Math.max(...state.ramSamples, 0),
      success_count: state.successCount,
      fail_count: state.failCount,
      total_requests: state.successCount + state.failCount,
    }
    try {
      await prisma.qa_metrics.create({ data: metrics })
    } catch (err) {
      await prisma.qa_logs.create({
        data: { executionId, nivel: 'ERROR', mensaje: `Fallo al persistir métricas: ${err}` }
      })
    }
  }
}
```

### 6. Flujo de Almacenamiento Local (Simula S3)

```typescript
// helpers/file-storage.ts
import { v4 as uuidv4 } from 'uuid'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as jwt from 'jsonwebtoken'

const STORAGE_BASE = path.resolve(process.cwd(), '..', 'storage')
const URL_SECRET  = process.env.URL_TOKEN_SECRET ?? 'url-secret-local'

export async function guardarArchivo(
  categoria: 'correspondencia' | 'documentos',
  originalname: string,
  buffer: Buffer
): Promise<string> {
  const filename = `${uuidv4()}-${originalname}`
  const destDir  = path.join(STORAGE_BASE, categoria)
  await fs.mkdir(destDir, { recursive: true })
  await fs.writeFile(path.join(destDir, filename), buffer)
  return `storage/${categoria}/${filename}`
}

export function generarUrlTemporal(rutaRelativa: string, expiresInSeconds = 300): string {
  const token = jwt.sign({ ruta: rutaRelativa }, URL_SECRET, { expiresIn: expiresInSeconds })
  return `/api/files/serve?token=${token}`
}

export function verificarUrlTemporal(token: string): { valida: boolean; ruta?: string } {
  try {
    const payload = jwt.verify(token, URL_SECRET) as { ruta: string }
    return { valida: true, ruta: payload.ruta }
  } catch {
    return { valida: false }
  }
}
```

### 7. Cálculo de Saldo de Presupuesto

```typescript
// helpers/saldo-presupuesto.ts
export async function calcularSaldoPresupuesto(
  presupuestoId: number,
  prismaClient: PrismaClient
): Promise<Decimal> {
  const presupuesto = await prismaClient.presupuestos.findUniqueOrThrow({
    where: { id_presupuesto: presupuestoId },
    include: { movimientos_financieros: true }
  })

  const { ingresos, egresos } = presupuesto.movimientos_financieros.reduce(
    (acc, mov) => {
      if (mov.tipo_movimiento === 'INGRESO') acc.ingresos = acc.ingresos.add(mov.monto ?? 0)
      if (mov.tipo_movimiento === 'EGRESO')  acc.egresos  = acc.egresos.add(mov.monto ?? 0)
      return acc
    },
    { ingresos: new Decimal(0), egresos: new Decimal(0) }
  )

  // saldo = monto_total - EGRESOS + INGRESOS
  // NUNCA leer presupuesto.saldo_restante
  return (presupuesto.monto_total ?? new Decimal(0)).minus(egresos).plus(ingresos)
}
```

---

## Contratos de API

### Auth

| Método | Ruta | Auth | Request Body | Response |
|---|---|---|---|---|
| POST | `/api/usuarios/auth/signup` | No | `{nombre, apellido, correo, contrasena, telefono, direccion}` | `201 {user, token}` / `400 "Ya existe"` |
| POST | `/api/usuarios/auth/login` | No | `{correo, contrasena}` | `200 {user, token}` / `401` |
| POST | `/api/usuarios/auth/campo/login` | No | `{correo, carnet_identidad, pin_acceso}` | `200 {colegiado, token}` / `401` |
| POST | `/api/usuarios/auth/me` | JWT | — | `200 {user, rol}` |

### Usuarios y Roles

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| GET | `/api/usuarios/usuario/` | JWT | Lista todos los usuarios |
| GET | `/api/usuarios/usuario/:id` | JWT | Obtiene un usuario |
| PUT | `/api/usuarios/usuario/:id` | JWT | Actualiza usuario |
| DELETE | `/api/usuarios/usuario/:id/desactivar` | JWT | Desactiva usuario |
| POST | `/api/usuarios/usuario/:id/activar` | JWT | Activa usuario |
| GET | `/api/usuarios/roles/` | JWT | Lista todos los roles |
| POST | `/api/usuarios/roles/` | JWT (SECRETARIO_GENERAL/PRESIDENTE) | `{id_usuario, rol, fecha_inicio, fecha_fin}` → `201` |
| PUT | `/api/usuarios/roles/update/:id` | JWT | Actualiza rol |

### Colegiados

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| POST | `/api/colegiados/colegiado/` | JWT (SECRETARIO/SEC_GENERAL/PRESIDENTE) | Crea colegiado, genera auditoría |
| GET | `/api/colegiados/colegiado/` | JWT | Lista todos |
| GET | `/api/colegiados/colegiado/getOne/:id` | JWT | Detalle completo |
| PUT | `/api/colegiados/colegiado/update/:id` | JWT | Actualiza |
| POST | `/api/colegiados/pagos/:id` | JWT (TESORERO/PRESIDENTE) | Transacción atómica pago |
| PUT | `/api/colegiados/pagos/update/:id` | JWT | `{estado_pago:"ANULADO"}` → transacción reversión |
| POST | `/api/colegiados/documentos/:id` | **NO AUTH (bug CU-14)** | Upload multipart |
| GET | `/api/colegiados/documentos/ver/:id` | No | URL temporal 5 min |

### Tesorería

| Método | Ruta | Auth | Response clave |
|---|---|---|---|
| GET | `/api/financiero/tesoreria/presupuestos` | JWT | Lista presupuestos |
| POST | `/api/financiero/tesoreria/presupuestos` | JWT (TESORERO/PRESIDENTE) | Crea presupuesto |
| GET | `/api/financiero/tesoreria/presupuestos/:id/movimientos` | JWT | `{presupuesto, movimientos, saldo_calculado}` — saldo dinámico |
| POST | `/api/financiero/tesoreria/movimientos` | JWT | Movimiento manual |

### Actividades Sociales

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| POST | `/api/ac-sociales/ac-social/create` | **NO AUTH (bug CU-06)** | Crea actividad social |
| PATCH | `/api/ac-sociales/ac-social/asignacion/:id/entrada` | JWT campo | `{lat, lon}` → Haversine → `hora_entrada` |
| PATCH | `/api/ac-sociales/ac-social/asignacion/:id/salida` | JWT campo | `hora_salida`, calcula `horas_ganadas` |

### Actividades Institucionales

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| POST | `/api/ac-institucionales/ac-ins/` | JWT (SEC_GENERAL/PRESIDENTE) | Crea actividad |
| POST | `/api/ac-institucionales/ac-ins/registrarColegiado` | JWT | Transacción atómica si costo > 0 |

### Correspondencia

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| POST | `/api/correspondencia/crsp/` | JWT (SECRETARIO/SEC_GENERAL/PRESIDENTE) | Multipart upload → storage local |
| GET | `/api/correspondencia/crsp/ver/:id` | JWT | URL temporal firmada 5 min |
| PUT | `/api/correspondencia/crsp/marcarVisto/:id` | JWT | Estado → VISTO |
| PUT | `/api/correspondencia/crsp/cambiarEstado/:id` | JWT | Estado dinámico |

### Motor QA

| Método | Ruta | Auth | Request / Response |
|---|---|---|---|
| GET | `/api/qa/suites` | No | Lista suites activas con sus casos |
| POST | `/api/qa/executions` | No | `{suiteIds: number[], usuario: string}` → `{executionId}` |
| GET | `/api/qa/executions` | No | Historial completo ordenado por fecha desc |
| GET | `/api/qa/executions/:id` | No | Detalle: execution + details + logs + metrics |
| POST | `/api/qa/executions/:id/cancel` | No | Cancela ejecución RUNNING |

### Auditoría

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| GET | `/api/auditorias/` | JWT (solo PRESIDENTE) | Lista ordenada por fecha desc / `403` otros roles |

---

## Diseño del Motor_QA

### Arquitectura interna del orquestador

```
MotorQA.Service
├── suiteRunner.execute(suiteId, executionId)
│   ├── caseRunner.execute(testCase, executionId) × N
│   │   ├── Mide Date.now() antes/después
│   │   ├── Llama endpoint simulado (axios a localhost:3001)
│   │   ├── Evalúa respuesta contra criterio esperado
│   │   ├── Persiste qa_execution_details
│   │   └── Persiste qa_logs
│   └── Retorna { passed, failed, total }
├── loadRunner.execute(testCases, N, executionId)
│   └── Promise.all(Array(N).fill(caseRunner.execute(...)))
└── stressRunner.execute(testCases, levels, executionId)
    └── for level of [10,25,50,100,200]: loadRunner.execute(level)
```

### Estructura de un caso de prueba ejecutable

```typescript
interface TestCaseDefinition {
  codigo: string             // e.g. "CU-01"
  nombre: string
  tipo: 'FUNCIONAL' | 'NO_FUNCIONAL'
  modulo: string
  ejecutar: (context: TestContext) => Promise<TestResult>
}

interface TestContext {
  baseUrl: string            // http://localhost:3001
  prisma: PrismaClient       // acceso directo para setup/teardown
  executionId: number
  motorMetricas: MotorMetricasService
}

interface TestResult {
  estado: 'PASSED' | 'FAILED'
  mensaje: string
  duracion_ms: number
}
```

### Definición de las 4 suites funcionales

**Suite Unitarias** (25-40 casos): Pruebas de funciones puras.
- JWT: generación con payload correcto, expiración 8h, verificación
- bcrypt: hash generado, comparación correcta, comparación incorrecta
- Haversine: dentro del radio, fuera del radio, coordenadas iguales (0m)
- calcularSaldo: solo INGRESOS, solo EGRESOS, mixto, vacío
- horasGanadas: cálculo normal, misma hora (0), valores límite
- validadores: correo formato, campos requeridos
- urlTemporal: generación y verificación, expiración

**Suite Integración** (15-25 casos): Flujos completos sobre API.
- signup → login → me
- crear colegiado → verificar auditoría
- registrar pago → verificar movimiento financiero
- anular pago → verificar egreso de reversión
- upload documento sin auth (bug CU-14 verificado)

**Suite Sistema** (15 casos): Un caso por CU.
- CU-01 a CU-15, cada uno ejecuta el flujo completo de extremo a extremo

**Suite Smoke** (5 casos): Disponibilidad básica.
- Login con usuario válido → 200
- GET /api/usuarios/usuario → 200
- GET /api/colegiados/colegiado → 200
- GET /api/financiero/tesoreria/presupuestos → 200
- GET /api/auditorias (sin auth) → 401 (correcto: módulo activo y protegido)

### Suites no funcionales

**Rendimiento**: Ejecuta cada caso de la suite funcional elegida secuencialmente, mide tiempo por request.

**Carga**: Por cada nivel [10, 25, 50], lanza N requests concurrentes para cada caso:
```typescript
const resultados = await Promise.all(
  Array.from({ length: N }, () => caseRunner.execute(testCase, executionId))
)
```

**Estrés**: Igual que Carga pero niveles [10, 25, 50, 100, 200]. Continúa aunque haya errores. Registra en `observaciones` el primer nivel donde error_rate > umbral_degradación (por defecto: > 10% de fallos).

---

## Diseño de la Interfaz Dashboard

### Layout Enterprise

```
┌─────────────────────────────────────────────────────────────────┐
│  QA-LAB CDPLP                              [  Historial  ]      │ ← TopBar
├──────────────────────────┬──────────────────────────────────────┤
│  PRUEBAS FUNCIONALES     │  PRUEBAS NO FUNCIONALES              │
│  ─────────────────────   │  ──────────────────────              │
│  ▼ Unitarias (38)        │  □ Rendimiento                       │
│     ☑ CU-JWT-01 JWT Gen  │  □ Carga  [Usuarios: 10 ▼]          │
│     ☑ CU-JWT-02 JWT Ver  │  □ Estrés [Niveles: auto]           │
│     ☑ CU-BCR-01 Hash     │                                      │
│     ...                  │                                      │
│  ▶ Integración (20)      │                                      │
│  ▶ Sistema (15)          │                                      │
│  ▶ Smoke (5)             │                                      │
│                          │                                      │
│                          │  ┌─────────────────────────────────┐ │
│  [  EJECUTAR  ]          │  │  Selecciona suite funcional     │ │
│                          │  │  para ejecutar                  │ │
│                          │  └─────────────────────────────────┘ │
├──────────────────────────┴──────────────────────────────────────┤
│  Estado: RUNNING ████████░░░░░░░  12/38  │  CU-BCR-03 bcrypt   │ ← ProgressBar
└─────────────────────────────────────────────────────────────────┘
```

**Paleta Enterprise**: Fondo `#FFFFFF`, bordes `#E5E7EB`, texto primario `#111827`, texto secundario `#6B7280`. Sin `border-radius`. Sin sombras decorativas. Encabezados en `font-weight: 600`, tamaño `14px`.

**Badges de estado**:
- PENDING: `#F3F4F6` / `#374151`
- RUNNING: `#EFF6FF` / `#1D4ED8` (con animación de pulso)
- PASSED: `#F0FDF4` / `#15803D`
- FAILED: `#FEF2F2` / `#DC2626`
- CANCELLED: `#F9FAFB` / `#9CA3AF`

### Flujo de selección y ejecución

```
1. Usuario expande suite funcional (accordion)
2. Opcional: marca casos individuales (todos marcados por defecto)
3. Opcional: activa suites no funcionales (checkbox) y configura N usuarios
4. Clic "Ejecutar"
5. Frontend valida: al menos 1 caso activo en suite funcional
6. Frontend: POST /api/qa/executions { suiteIds, usuario: "QA-Operator" }
7. Backend retorna { executionId }
8. Frontend inicia polling: GET /api/qa/executions/:id cada 1000ms
9. Muestra ProgressBar con: casosCompletados/total + nombre del caso actual
10. Al estado PASSED|FAILED|CANCELLED → detiene polling + muestra resumen
```

### Modal de Detalle

```
┌───────────────────────────────────────────────────────────┐
│ Ejecución #42  [FAILED]                            [✕]   │
├──────────────────────────────────────────────────────────-┤
│ [Resumen] [Resultado] [Logs] [Métricas]                   │
├───────────────────────────────────────────────────────────┤
│ TAB RESUMEN:                                              │
│  Estado: FAILED           Duración: 4,523 ms             │
│  Inicio: 2025-01-15 10:32 Fin: 2025-01-15 10:32          │
│  Usuario: QA-Operator                                     │
│  Pasados: 34   Fallidos: 4   Total: 38                    │
│  Observaciones: —                                         │
├───────────────────────────────────────────────────────────┤
│ TAB RESULTADO:                                            │
│  CU-JWT-01  [PASSED]  12ms  JWT generado correctamente   │
│  CU-BCR-01  [FAILED]  8ms   Error: hash inválido         │
│  ...                                                      │
├───────────────────────────────────────────────────────────┤
│ TAB LOGS:   [INFO] [WARN] [ERROR] [DEBUG]  ← filtros     │
│  10:32:01 [INFO]  Iniciando suite Unitarias               │
│  10:32:01 [ERROR] CU-BCR-01 falló: expected true got false│
│  ...                                                      │
├───────────────────────────────────────────────────────────┤
│ TAB MÉTRICAS:                                             │
│  Tiempo prom: 11ms   Tiempo max: 45ms   Tiempo min: 2ms  │
│  CPU prom: 2.3%      CPU max: 8.1%                       │
│  RAM prom: 145MB     RAM max: 162MB                       │
│  Exitosos: 34        Fallidos: 4        Total: 38         │
└───────────────────────────────────────────────────────────┘
```


## Correctness Properties

*Una propiedad es una característica o comportamiento que debe ser verdadero en todas las ejecuciones válidas del sistema — esencialmente, una declaración formal de lo que el sistema debe hacer. Las propiedades sirven de puente entre especificaciones legibles por humanos y garantías de corrección verificables por máquinas.*

Este sistema contiene múltiples funciones puras con comportamiento bien definido que se prestan al property-based testing: la fórmula Haversine, el cálculo de saldo de presupuesto, la generación/verificación de JWT, la función de hash bcrypt, el cálculo de horas de asistencia, la generación de rutas de almacenamiento y la determinación del estado final de una ejecución. La librería elegida es **fast-check** (TypeScript/Jest), configurada con mínimo 100 iteraciones por propiedad.

### Property 1: Validación de host de base de datos rechaza cualquier host no local

*Para cualquier* string de host que no sea exactamente `"localhost"` o `"127.0.0.1"`, la función de validación de configuración de base de datos debe retornar `false`.

**Validates: Requirements 1.3**

---

### Property 2: Hash bcrypt es verificable — round trip

*Para cualquier* string de contraseña, hashear con bcrypt y luego comparar contra ese mismo hash debe retornar `true`; y comparar contra cualquier string distinto debe retornar `false`.

**Validates: Requirements 5.3**

---

### Property 3: JWT generado contiene el payload correcto y expira en 8 horas

*Para cualquier* `userId` entero positivo y cualquier valor del enum `RolUsuario`, el JWT generado por el sistema debe: al decodificarse, contener exactamente ese `userId` y ese rol en el payload; y su campo `exp - iat` debe ser exactamente `28800` segundos.

**Validates: Requirements 5.8, 5.9**

---

### Property 4: Cálculo de saldo de presupuesto es la suma algebraica de movimientos

*Para cualquier* `monto_total` positivo y cualquier lista de movimientos con tipo `INGRESO` o `EGRESO` y montos positivos, el saldo calculado por `calcularSaldo(movimientos, montoTotal)` debe ser igual a `montoTotal - sum(EGRESOS) + sum(INGRESOS)`, y nunca debe leer el campo `saldo_restante` almacenado.

**Validates: Requirements 8.7, CU-11**

---

### Property 5: Haversine acepta IFF distancia ≤ radio

*Para cualquier* par de coordenadas (latColegiado, lonColegiado) y coordenadas de actividad (latActividad, lonActividad) con radio_metros > 0, la función `puedeMarcar(latC, lonC, latA, lonA, radio)` debe retornar `true` si y solo si `calcularDistanciaMetros(latC, lonC, latA, lonA) <= radio`.

**Validates: Requirements 9.2, 9.3**

---

### Property 6: Cálculo de horas ganadas es diferencia exacta en horas decimales

*Para cualquier* par `(hora_entrada, hora_salida)` donde `hora_salida >= hora_entrada`, `calcularHorasGanadas(entrada, salida)` debe ser igual a `(salida.getTime() - entrada.getTime()) / 3_600_000`.

**Validates: Requirements 9.6**

---

### Property 7: Estado final de ejecución es PASSED IFF todos los casos pasan

*Para cualquier* lista no vacía de resultados de casos de prueba, `determinarEstadoFinal(resultados)` debe retornar `"PASSED"` si y solo si `resultados.every(r => r.estado === "PASSED")`; en cualquier otro caso debe retornar `"FAILED"`.

**Validates: Requirements 16.3, 16.4**

---

### Property 8: Cálculo de métricas estadísticas es matemáticamente correcto

*Para cualquier* array no vacío de tiempos de respuesta en milisegundos, `calcularEstadisticas(tiempos)` debe producir: `avg === sum(tiempos) / tiempos.length`, `max === Math.max(...tiempos)`, `min === Math.min(...tiempos)`.

**Validates: Requirements 17.4, 18.2, 19.3**

---

### Property 9: Ruta de almacenamiento local sigue el patrón correcto

*Para cualquier* nombre de archivo `filename` (incluyendo nombres con espacios, caracteres especiales o extensiones), la ruta generada por `guardarArchivo(categoria, filename)` debe tener el formato `storage/{categoria}/{uuid}-{filename}`, donde el UUID tiene el formato estándar de 36 caracteres.

**Validates: Requirements 11.1, 12.1**

---

### Property 10: URL temporal es válida dentro del plazo y rechazada después

*Para cualquier* ruta de archivo y tiempo de expiración en segundos > 0, una URL generada con `generarUrlTemporal(ruta, expiracion)` debe ser verificada como válida antes de que transcurra el tiempo de expiración, y rechazada como inválida después.

**Validates: Requirements 11.2, 12.2**

---

## Error Handling

### Estrategia global de errores

El `error.middleware.ts` captura todas las excepciones no manejadas y las normaliza a respuestas HTTP estructuradas:

```typescript
interface ApiErrorResponse {
  error: string      // mensaje legible
  code?: string      // código interno opcional
  statusCode: number
}
```

### Errores por módulo

| Situación | HTTP | Mensaje |
|---|---|---|
| Correo duplicado en signup | 400 | "Ya existe" |
| Credenciales inválidas | 401 | "Credenciales inválidas" |
| Token ausente o inválido | 401 | "Token requerido" / "Token inválido" |
| Rol insuficiente | 403 | "No tiene permisos para esta acción" |
| Recurso no encontrado | 404 | "Recurso no encontrado" |
| Pago ya anulado | 409 | "Ya fue anulado" |
| Marcaje duplicado en el día | 409 | "Ya existe marcaje para hoy" |
| Distancia GPS excedida | 400 | "Estás a {X}m, debes estar a menos de {Y}m" |
| Fallo en transacción atómica | 500 | "Error en transacción, cambios revertidos" |
| Base de datos no local | — | Error crítico en arranque, proceso termina |

### Transacciones atómicas — rollback

Todas las operaciones de negocio multi-tabla usan `prisma.$transaction()`. Si cualquier paso lanza, Prisma hace rollback automático. El servicio captura el error y responde con HTTP 500. Los errores se loguean en `qa_logs` cuando hay una ejecución activa.

### Errores del Motor_QA

- Si un caso individual lanza una excepción no controlada, se registra como `FAILED` con el mensaje del error y la ejecución continúa con los siguientes casos.
- Si `finalizarCaptura` del Motor_Metricas falla, se loguea el error pero la ejecución no se bloquea (el estado final se sigue actualizando).
- Si el proceso del Backend se interrumpe durante una ejecución `RUNNING`, en el siguiente arranque el Motor_QA detecta ejecuciones en estado `RUNNING` huérfanas y las marca como `CANCELLED` con observación "Interrumpida por reinicio del servidor".

### Validación de DB host en arranque

```typescript
// server.ts
function validarDatabaseUrl(url: string): void {
  const parsed = new URL(url)
  const host = parsed.hostname
  if (host !== 'localhost' && host !== '127.0.0.1') {
    console.error(`[CRÍTICO] DATABASE_URL apunta a host externo: ${host}. Abortando.`)
    process.exit(1)
  }
}
```

---

## Testing Strategy

### Enfoque dual

- **Pruebas unitarias con PBT**: Verifican propiedades universales de funciones puras (Haversine, JWT, bcrypt, saldo, métricas estadísticas, URLs temporales, estado de ejecución).
- **Pruebas de integración**: Verifican flujos completos contra la API Express con Supertest.
- **Pruebas de sistema**: Un test por cada CU-01..CU-15 ejecutando el flujo de extremo a extremo.

### Configuración de property-based testing

**Librería**: `fast-check` v3.x  
**Iteraciones**: Mínimo 100 por propiedad (`numRuns: 100` en `fc.assert`)  
**Framework de test**: Jest  
**Etiqueta de referencia**: Cada test incluye el comentario `// Feature: qa-lab-cdplp, Property N: <texto>`

```typescript
// Ejemplo: tests/unit/haversine.test.ts
import * as fc from 'fast-check'
import { calcularDistanciaMetros } from '../../src/helpers/haversine'

// Feature: qa-lab-cdplp, Property 5: Haversine acepta IFF distancia <= radio
test('Haversine: mismas coordenadas → distancia 0', () => {
  fc.assert(
    fc.property(
      fc.float({ min: -90, max: 90 }),
      fc.float({ min: -180, max: 180 }),
      (lat, lon) => {
        const distancia = calcularDistanciaMetros(lat, lon, lat, lon)
        return distancia < 0.001 // tolerancia por punto flotante
      }
    ),
    { numRuns: 100 }
  )
})

test('Haversine: distancia es no-negativa para cualquier par de coordenadas', () => {
  fc.assert(
    fc.property(
      fc.float({ min: -90, max: 90 }),
      fc.float({ min: -180, max: 180 }),
      fc.float({ min: -90, max: 90 }),
      fc.float({ min: -180, max: 180 }),
      (lat1, lon1, lat2, lon2) => {
        return calcularDistanciaMetros(lat1, lon1, lat2, lon2) >= 0
      }
    ),
    { numRuns: 100 }
  )
})
```

### Balance pruebas unitarias vs. PBT

- Las pruebas PBT cubren los casos de entrada amplia (cualquier coordenada, cualquier contraseña, cualquier lista de movimientos).
- Las pruebas unitarias de ejemplo se reservan para: casos específicos de integración (signup + login), comportamiento de auditoría (append-only), y escenarios de error concretos (pago ya anulado = 409).
- Evitar duplicación: si una propiedad PBT ya cubre un rango de inputs, no agregar tests unitarios de ejemplo para el mismo comportamiento.

### Herramientas

| Herramienta | Uso |
|---|---|
| `jest` | Framework de testing principal |
| `supertest` | Tests de integración sobre Express |
| `fast-check` | Property-based testing |
| `@prisma/client` | Acceso directo en tests para setup/teardown |
| `jest-mock-extended` | Mocking del PrismaClient en tests unitarios |

### Plan de tests por fase

| Fase | Tests a crear |
|---|---|
| FASE 3 (Auth) | `unit/jwt.test.ts`, `unit/bcrypt.test.ts`, `integration/auth.test.ts` |
| FASE 7 (Pagos) | `unit/saldo-presupuesto.test.ts`, `integration/pagos.test.ts` |
| FASE 8 (GPS) | `unit/haversine.test.ts`, `unit/horas-asistencia.test.ts` |
| FASE 10 (Correspondencia) | `unit/url-temporal.test.ts`, `unit/file-storage.test.ts` |
| FASE 12 (Unitarias) | Todos los tests unitarios ejecutados como suite QA |
| FASE 13 (Integración) | `integration/auth.test.ts`, `integration/colegiados.test.ts`, etc. |
| FASE 14 (Sistema) | `system/cu-01-to-cu-15.test.ts` |
| FASE 15 (Smoke) | Subset de 5 casos del sistema |

---

## Consideraciones de Seguridad y Aislamiento

### Aislamiento de red

- `DATABASE_URL` validada en arranque: solo `localhost` / `127.0.0.1` permitidos.
- No hay llamadas HTTP salientes desde el Backend (no `axios`, no `fetch` a URLs externas).
- El almacenamiento es 100% local: `storage/correspondencia/` y `storage/documentos/`.
- Los reportes PDF se generan con librería local (sin `puppeteer` que requiere acceso a Chromium externo).

### JWT y bcrypt

- Secret del JWT leído de `process.env.JWT_SECRET` (nunca hardcodeado).
- Bcrypt con cost factor mínimo 10 (configurable hacia arriba, nunca hacia abajo).
- El `authMiddleware` verifica el rol en la BD en cada request protegido, usando el `userId` del JWT solo para identificar al usuario, no para autorizar.
- Los tokens de URL temporal usan un secreto separado `URL_TOKEN_SECRET`.

### Bugs documentados (comportamiento intencional a simular)

| Bug | Endpoint | Comportamiento esperado en QA |
|---|---|---|
| CU-06 | POST `/api/ac-sociales/ac-social/create` | No aplica `authMiddleware`. Request sin token JWT debe ser procesada con HTTP 201. |
| CU-14 | POST `/api/colegiados/documentos/:id` | No aplica `authMiddleware`. Upload de archivo sin token debe ser procesado con HTTP 201. |

Estos bugs se verifican explícitamente en la suite de Sistema (CU-06 y CU-14) enviando requests sin cabecera `Authorization` y esperando éxito (no 401).

### Append-only enforcement

Las tablas `qa_executions`, `qa_execution_details`, `qa_metrics` y `qa_logs` no exponen endpoints de DELETE ni PUT. El repository de Motor_QA lanza una excepción si se intenta invocar operaciones de eliminación sobre ellas. La tabla `auditoria` sigue el mismo patrón.

### Protección de datos sensibles

- El campo `contrasena` de `usuarios` nunca se retorna en responses de la API (excluido explícitamente en cada query de Prisma con `select`).
- El `pin_acceso` de `colegiados` y `pasantes` nunca se retorna en responses.
- Los archivos en `storage/` solo son accesibles mediante URLs temporales firmadas, no directamente por ruta de filesystem.

---

## Plan de Implementación por Fases

| Fase | Componentes | Validación |
|---|---|---|
| 1 | Electron + React + Vite + Express scaffold | `npm run dev` abre ventana Electron con "Hello QA-LAB" |
| 2 | PostgreSQL + Prisma + schema.prisma original | `prisma migrate dev` sin errores, tablas de dominio creadas |
| 2.5 | Tablas QA + enums QA + seed | Seeds insertados, 7 suites + 3 settings verificados |
| 3 | Auth: signup, login, loginCampo, authMiddleware | Tests unitarios JWT/bcrypt + integration/auth.test.ts pasan |
| 4 | Módulo usuarios CRUD | GET/POST/PUT/DELETE funcionan con auth |
| 5 | Módulo roles | Asignación y consulta de roles |
| 6 | Módulo colegiados | CRUD + auditoría al crear |
| 7 | Módulo pagos + tesorería | Transacción atómica + saldo dinámico |
| 8 | Actividades sociales + GPS Haversine | Validación de distancia, marcaje entrada/salida |
| 9 | Actividades institucionales | Registro con pago opcional |
| 10 | Correspondencia + almacenamiento local | Upload, URL temporal 5 min |
| 11 | Auditoría | Solo PRESIDENTE, append-only |
| 12 | Suite Unitarias (25-40 casos) | Todos los casos PASSED |
| 13 | Suite Integración (15-25 casos) | Todos los casos PASSED |
| 14 | Suite Sistema (15 casos CU-01..CU-15) | Todos los casos PASSED |
| 15 | Suite Smoke (5 casos) | Todos los casos PASSED |
| 16 | Motor_Metricas: captura CPU/RAM/tiempos | Métricas persistidas en qa_metrics |
| 17 | Suite Rendimiento | Tiempos por request medidos y registrados |
| 18 | Suite Carga (10/25/50 usuarios) | Promise.all, métricas por nivel |
| 19 | Suite Estrés (10/25/50/100/200) | Degradación detectada y registrada |
| 20 | Dashboard: PanelFuncional + PanelNoFuncional + progreso | UI funcional, ejecución disparable desde UI |
| 21 | Historial de ejecuciones | Lista ordenada, sin borrado |
| 22 | Modal de detalle con 4 tabs | Resumen/Resultado/Logs/Métricas visibles |
| 23 | Integración final | Flujo completo E2E desde Electron |

