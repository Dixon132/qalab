# QA-LAB CDPLP

Laboratorio de pruebas de calidad para el sistema CDPLP.  
Aplicación de escritorio (Electron + React + Node.js + PostgreSQL).

---

## Requisitos previos

- **Node.js** v18 o superior
- **PostgreSQL** corriendo en localhost:5432
- **Ollama** (opcional, para la IA local) — https://ollama.com

---

## Instalación desde cero (después de clonar)

### 1. Crear la base de datos

Abrí pgAdmin o psql y creá la base de datos:

```sql
CREATE DATABASE qalab;
```

### 2. Configurar variables de entorno

Creá el archivo `qa-lab/.env`:

```env
DATABASE_URL=postgresql://postgres:TU_PASSWORD@localhost:5432/qalab
JWT_SECRET=qa-lab-cdplp-jwt-secret-local-dev-2024
JWT_EXPIRATION=8h
PORT=3001
NODE_ENV=development
URL_TOKEN_SECRET=qa-lab-url-token-secret-local-dev-2024
```

> Cambiá `TU_PASSWORD` por la contraseña de tu PostgreSQL local.

### 3. Instalar dependencias del backend

```bash
cd qa-lab/backend
npm install
```

### 4. Generar Prisma Client y aplicar migraciones

```bash
cd qa-lab/backend
npx prisma generate
npx prisma db push
```

> `db push` sincroniza el schema con la base de datos. Las tablas se crean automáticamente.

### 5. Instalar dependencias del frontend

```bash
cd qa-lab/frontend
npm install
```

---

## Ejecutar el proyecto

### Backend (Terminal 1)

```bash
cd qa-lab/backend
npm run dev
```

Arranca en http://localhost:3001. Al iniciar:
- Valida que la DB sea local
- Aplica migraciones pendientes
- Ejecuta seeds (suites QA + casos de prueba + settings)
- Limpia ejecuciones huérfanas

### Frontend — Opción A: Browser (Terminal 2)

```bash
cd qa-lab/frontend
npm run dev
```

Abrí http://localhost:5173

### Frontend — Opción B: Electron (Terminal 2)

```bash
cd qa-lab/frontend
npm run electron:dev
```

Se abre la ventana de escritorio automáticamente.

---

## Primer uso

1. En la pantalla de login, poné cualquier correo y contraseña
2. Si el usuario no existe, se crea automáticamente
3. Entrás al Dashboard → seleccioná suites → Ejecutar

---

## IA local (opcional, puntos extra)

Para activar el análisis con IA:

```bash
# Instalar Ollama (https://ollama.com)
# Luego en terminal:
ollama pull mistral
```

Ollama queda corriendo en background. En el modal de historial, la tab "🤖 IA" te permite analizar resultados y hacer preguntas.

---

## Ejecutar tests

```bash
cd qa-lab/backend
npm test
```

Ejecuta 78 tests (unitarios + integración + sistema).

---

## Estructura del proyecto

```
qa-lab/
├── .env                    ← variables de entorno (NO se sube al repo)
├── backend/                ← Node.js + Express + TypeScript
│   ├── src/
│   │   ├── modules/        ← módulos del sistema (auth, colegiados, pagos, motor-qa...)
│   │   ├── helpers/        ← funciones puras (haversine, saldo, url-temporal, pdf)
│   │   ├── middlewares/    ← auth, error handler, upload
│   │   └── database/       ← prisma client + seeds
│   ├── prisma/schema.prisma
│   └── tests/              ← unit + integration + system tests
├── frontend/               ← React + Vite + TypeScript + Electron
│   ├── src/
│   │   ├── pages/          ← Dashboard, Historial, Login, ErrorRol
│   │   ├── features/       ← componentes por feature (dashboard, historial, modal)
│   │   ├── services/       ← API client + servicios
│   │   └── hooks/          ← hooks reactivos (useEjecucion, useSuites, useHistorial)
│   └── electron/           ← proceso principal Electron
├── storage/                ← archivos subidos (correspondencia, documentos)
├── reports/                ← reportes PDF generados
└── history/                ← snapshots históricos
```

---

## Comandos útiles

| Comando | Descripción |
|---|---|
| `cd backend && npm run dev` | Inicia el backend en modo desarrollo |
| `cd frontend && npm run dev` | Inicia el frontend en browser |
| `cd frontend && npm run electron:dev` | Inicia como app Electron |
| `cd backend && npm test` | Ejecuta todos los tests |
| `cd backend && npx prisma studio` | Abre el explorador visual de la DB |
| `cd backend && npx prisma db push` | Sincroniza schema → DB |
| `ollama pull mistral` | Descarga modelo IA local |
