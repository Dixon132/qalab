# Documento de Requerimientos

## Introduction

QA-LAB CDPLP es una plataforma de escritorio Enterprise construida desde cero para automatizar, ejecutar, monitorear, analizar y almacenar históricamente las pruebas de calidad del sistema CDPLP (Colegio Departamental de Profesionales de La Paz). Opera como un laboratorio QA completamente autónomo y aislado: simula el comportamiento del sistema original sin conectarse bajo ninguna circunstancia al sistema real ni a sus bases de datos de producción. La plataforma integra un entorno Electron + React para la interfaz de escritorio, un backend Node.js + Express como servidor API simulado, PostgreSQL + Prisma como capa de persistencia, y un motor de métricas en tiempo real que captura CPU, RAM y tiempos de respuesta durante cada ejecución de pruebas.

---

## Glossary

- **QA-LAB**: Laboratorio de aseguramiento de calidad. Nombre del sistema objeto de este documento.
- **CDPLP**: Colegio Departamental de Profesionales de La Paz. Sistema real cuyo comportamiento es simulado por QA-LAB.
- **Sistema**: Hace referencia a QA-LAB como conjunto de componentes (Frontend, Backend, Motor_QA, Motor_Metricas, Base_Datos).
- **Frontend**: Aplicación Electron + React + TypeScript que constituye la interfaz gráfica de escritorio.
- **Backend**: Servidor Node.js + Express + TypeScript que expone la API REST simulada del sistema CDPLP.
- **Motor_QA**: Subsistema encargado de orquestar la ejecución de suites y casos de prueba.
- **Motor_Metricas**: Subsistema encargado de capturar métricas de CPU, RAM y tiempos durante las ejecuciones.
- **Base_Datos**: Instancia PostgreSQL gestionada mediante Prisma ORM que contiene tanto las tablas de dominio simulado como las tablas QA.
- **Suite_Prueba**: Agrupación lógica de casos de prueba (Unitarias, Integración, Sistema, Smoke, Rendimiento, Carga, Estrés).
- **Caso_Prueba**: Unidad mínima de verificación identificada por un código único (ej. CU-01).
- **Ejecucion**: Instancia de una corrida de pruebas con estado PENDING, RUNNING, PASSED, FAILED o CANCELLED.
- **Detalle_Ejecucion**: Resultado individual de un Caso_Prueba dentro de una Ejecucion.
- **Metrica**: Conjunto de mediciones de rendimiento asociado a una Ejecucion (tiempos, CPU, RAM, conteos).
- **Log_QA**: Entrada de registro textual asociada a una Ejecucion con nivel INFO, WARN, ERROR o DEBUG.
- **Reporte**: Artefacto generado a partir de una Ejecucion en formato PDF, Excel o JSON.
- **Colegiado**: Miembro del CDPLP registrado en el sistema simulado. No es usuario del sistema QA-LAB.
- **Usuario_Sistema**: Persona autenticada en el Backend simulado con un rol asignado (PRESIDENTE, TESORERO, etc.).
- **RolUsuario**: Enumeración de roles del sistema CDPLP: SECRETARIO_GENERAL, PRESIDENTE, VICEPRESIDENTE, VOCAL, SECRETARIO, TESORERO, NO_DEFINIDO.
- **JWT**: JSON Web Token utilizado para autenticación en el Backend simulado, con expiración de 8 horas y rol embebido.
- **Haversine**: Fórmula matemática para calcular la distancia entre dos coordenadas geográficas sobre la esfera terrestre.
- **Presupuesto**: Entidad financiera con monto total y saldo calculado dinámicamente a partir de movimientos.
- **Movimiento_Financiero**: Registro contable de tipo INGRESO o EGRESO asociado a un Presupuesto.
- **Dashboard**: Pantalla principal del Frontend dividida en Panel_Funcional y Panel_No_Funcional.
- **Panel_Funcional**: Sección izquierda del Dashboard que agrupa suites de pruebas funcionales.
- **Panel_No_Funcional**: Sección derecha del Dashboard que agrupa pruebas no funcionales con selección múltiple.
- **Entorno_Aislado**: Configuración de ejecución donde QA-LAB no tiene acceso a red externa ni al sistema CDPLP real.

---

## Requirements

---

### Requirement 1: Aislamiento del Entorno QA

**User Story:** Como equipo de QA, quiero que la plataforma opere en un entorno completamente aislado, para que las pruebas no afecten ni dependan del sistema CDPLP real bajo ninguna circunstancia.

#### Criterios de Aceptación

1. THE Sistema SHALL ejecutarse sin conectarse a ninguna red externa ni a la base de datos de producción del CDPLP, y sin realizar llamadas a servicios externos de almacenamiento en la nube para documentos ni correspondencia.
2. THE Backend SHALL simular todos los endpoints definidos en `endpoints.json` utilizando únicamente datos de la Base_Datos local del Entorno_Aislado.
3. IF el Sistema detecta una configuración de base de datos que apunte a un host distinto de `localhost` o `127.0.0.1`, THEN THE Sistema SHALL rechazar el inicio y registrar un error crítico en los logs de arranque.
4. THE Sistema SHALL almacenar todos los archivos simulados (documentos, correspondencia) en el sistema de archivos local bajo el directorio `storage/`, sin depender de servicios de almacenamiento externos.

---

### Requirement 2: Inicialización y Estructura del Proyecto

**User Story:** Como desarrollador, quiero que el proyecto tenga una estructura de directorios y archivos de configuración bien definida desde el inicio, para que cada componente sea localizable y mantenible.

#### Criterios de Aceptación

1. THE Sistema SHALL organizarse en los directorios: `frontend/`, `backend/`, `database/`, `tests/`, `reports/`, `history/`, `docs/` bajo la raíz `qa-lab/`.
2. THE Sistema SHALL incluir el archivo `schema.prisma` en la raíz del proyecto como fuente de verdad del dominio.
3. THE Sistema SHALL incluir los archivos `endpoints.json` y `casos-prueba.json` en la raíz como fuentes de verdad funcional.
4. WHEN el Backend se inicia, THE Backend SHALL aplicar automáticamente las migraciones de Prisma pendientes antes de aceptar solicitudes; IF las migraciones fallan por cualquier razón, THEN THE Backend SHALL detenerse completamente sin aceptar ninguna solicitud.
5. WHEN la Base_Datos se inicializa por primera vez, THE Base_Datos SHALL ejecutar los seeds de las tablas `qa_test_suites` y `qa_settings` con los valores por defecto definidos en la especificación.

---

### Requirement 3: Base de Datos — Dominio Simulado CDPLP

**User Story:** Como Motor_QA, quiero que la Base_Datos contenga el esquema completo del dominio CDPLP, para poder ejecutar pruebas que reflejen fielmente el comportamiento del sistema real.

#### Criterios de Aceptación

1. THE Base_Datos SHALL contener todas las tablas definidas en `schema.prisma`: `usuarios`, `roles`, `colegiados`, `pagos_colegiados`, `movimientos_financieros`, `origen_movimiento`, `presupuestos`, `actividades_sociales`, `actividades_institucionales`, `asistencias_actividad`, `colegiados_registrados_actividad_institucional`, `colegiados_asignados_social`, `asistencia_social_diaria`, `documentos_colegiados`, `correspondencia`, `convenio`, `invitados`, `pasantes` y `auditoria`.
2. THE Base_Datos SHALL mantener el enum `RolUsuario` con los valores: SECRETARIO_GENERAL, PRESIDENTE, VICEPRESIDENTE, VOCAL, SECRETARIO, TESORERO, NO_DEFINIDO.
3. THE Base_Datos SHALL aplicar la restricción `@unique` sobre el campo `carnet_identidad` de la tabla `colegiados`.
4. THE Base_Datos SHALL aplicar la restricción `@unique` sobre el campo `carnet_identidad` de la tabla `pasantes`.
5. THE Base_Datos SHALL aplicar la restricción `@unique` sobre el campo `correo` de la tabla `usuarios` mediante validación de negocio en el Backend.
6. THE Base_Datos SHALL mantener la integridad referencial entre `movimientos_financieros` y `origen_movimiento` mediante claves foráneas con comportamiento `onDelete: NoAction`.

---

### Requirement 4: Base de Datos — Subsistema QA

**User Story:** Como Motor_QA, quiero que la Base_Datos contenga tablas exclusivas para registrar suites, casos, ejecuciones, métricas, logs y reportes QA, para mantener un historial completo e inmutable de todas las actividades de prueba.

#### Criterios de Aceptación

1. THE Base_Datos SHALL contener la tabla `qa_test_suites` con los campos: id, nombre, descripcion, activo, createdAt, updatedAt.
2. THE Base_Datos SHALL contener la tabla `qa_test_cases` con los campos: id, codigo, nombre, descripcion, tipo, modulo, activo, suiteId (FK a `qa_test_suites`), createdAt, updatedAt.
3. THE Base_Datos SHALL contener la tabla `qa_executions` con los campos: id, fecha_inicio, fecha_fin, duracion_ms, estado (PENDING/RUNNING/PASSED/FAILED/CANCELLED), usuario, observaciones, createdAt, updatedAt.
4. THE Base_Datos SHALL contener la tabla `qa_execution_details` con los campos: id, executionId (FK a `qa_executions`), testCaseId (FK a `qa_test_cases`), estado, mensaje, duracion_ms, createdAt.
5. THE Base_Datos SHALL contener la tabla `qa_metrics` con los campos: id, executionId (FK a `qa_executions`), avg_response_time, max_response_time, min_response_time, avg_cpu, max_cpu, avg_ram, max_ram, success_count, fail_count, total_requests, createdAt.
6. THE Base_Datos SHALL contener la tabla `qa_logs` con los campos: id, executionId (FK a `qa_executions`), nivel (INFO/WARN/ERROR/DEBUG), mensaje, timestamp.
7. THE Base_Datos SHALL contener la tabla `qa_reports` con los campos: id, executionId (FK a `qa_executions`), tipo (PDF/EXCEL/JSON), nombre_archivo, ruta, createdAt.
8. THE Base_Datos SHALL contener la tabla `qa_settings` con los campos: id, clave, valor, descripcion.
9. WHEN la Base_Datos se inicializa, THE Base_Datos SHALL insertar en `qa_test_suites` los registros: Unitarias, Integración, Sistema, Smoke, Rendimiento, Carga, Estrés con `activo = true`.
10. WHEN la Base_Datos se inicializa, THE Base_Datos SHALL insertar en `qa_settings` los registros con claves: `load_default_users`, `stress_default_limit`, `default_timeout` con sus valores por defecto.
11. THE Base_Datos SHALL ignorar silenciosamente cualquier intento de eliminación de registros de las tablas `qa_executions`, `qa_execution_details`, `qa_metrics` y `qa_logs`, preservando la integridad del historial append-only.

---

### Requirement 5: Autenticación del Backend Simulado (CU-01 y CU-02)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente autenticación con bcrypt y JWT, para que las pruebas de integración y sistema puedan verificar el comportamiento real de registro e inicio de sesión.

#### Criterios de Aceptación

1. WHEN el Backend recibe una solicitud POST a `/api/usuarios/auth/signup` con nombre, apellido, correo, contraseña, teléfono y dirección, THE Backend SHALL verificar que el correo no exista en la tabla `usuarios`.
2. IF el correo ya existe en la tabla `usuarios`, THEN THE Backend SHALL responder con código HTTP 400 y el mensaje "Ya existe".
3. WHEN el correo no existe, THE Backend SHALL hashear la contraseña utilizando bcrypt con un factor de costo mínimo de 10 rondas.
4. WHEN el registro es exitoso, THE Backend SHALL crear el usuario con `estado = "ACTIVO"` y asignar automáticamente el rol `NO_DEFINIDO` en la tabla `roles`.
5. WHEN el Backend recibe una solicitud POST a `/api/usuarios/auth/login` con correo y contraseña, THE Backend SHALL buscar el usuario por correo en la tabla `usuarios` como primera comprobación.
6. IF el correo no existe en la tabla `usuarios`, THEN THE Backend SHALL responder inmediatamente con código HTTP 401 sin verificar la contraseña.
7. IF el correo existe pero la contraseña no coincide con el hash almacenado, THEN THE Backend SHALL responder con código HTTP 401.
8. WHEN la autenticación es exitosa, THE Backend SHALL buscar el rol activo del usuario en la tabla `roles` y generar un JWT con el payload `{ userId, rol: { rol, fecha_inicio, fecha_fin, activo } }`.
9. THE JWT generado SHALL tener una expiración de 8 horas desde el momento de su emisión.
10. WHEN la autenticación es exitosa, THE Backend SHALL responder con el objeto `{ user, token }`.
11. THE Backend SHALL verificar el rol del usuario en la Base_Datos en cada solicitud protegida, sin confiar exclusivamente en el contenido del JWT para decisiones de autorización.
12. WHEN el Backend recibe una solicitud POST a `/api/usuarios/auth/campo/login` con correo, carnet_identidad y pin_acceso, THE Backend SHALL autenticar al Colegiado o Pasante contra sus respectivas tablas.

---

### Requirement 6: Módulo de Usuarios y Roles

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la gestión completa de usuarios y roles, para verificar las reglas de autorización y asignación de mandatos.

#### Criterios de Aceptación

1. THE Backend SHALL exponer los endpoints GET, PUT, DELETE/desactivar y POST/activar sobre `/api/usuarios/usuario/` para gestión de usuarios.
2. WHEN un usuario con rol SECRETARIO_GENERAL o PRESIDENTE envía una solicitud POST a `/api/usuarios/roles/`, THE Backend SHALL asignar el rol especificado al usuario indicado con `fecha_inicio`, `fecha_fin` y `activo = true`.
3. THE Backend SHALL exponer los endpoints GET `/api/usuarios/roles/` y PUT `/api/usuarios/roles/update/:id` para consulta y actualización de roles.
4. WHEN el Frontend decodifica el JWT y detecta que la fecha actual es anterior a `fecha_inicio` o posterior a `fecha_fin`, THE Frontend SHALL redirigir al usuario a una página de error indicando rol expirado.
5. WHEN el Frontend decodifica el JWT y detecta que `activo = false`, THE Frontend SHALL redirigir al usuario a una página de error indicando rol inactivo.
6. WHEN el Frontend detecta que el rol del usuario es simultáneamente inactivo y expirado, THE Frontend SHALL mostrar el mensaje del primer estado detectado por el código de validación.

---

### Requirement 7: Módulo de Colegiados (CU-03)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente el registro y gestión de colegiados, para verificar las restricciones de unicidad, autorización y auditoría.

#### Criterios de Aceptación

1. WHEN un usuario con rol SECRETARIO, SECRETARIO_GENERAL o PRESIDENTE envía una solicitud POST a `/api/colegiados/colegiado/`, THE Backend SHALL crear el colegiado con los datos provistos y `estado = "ACTIVO"`.
2. IF el `carnet_identidad` ya existe en la tabla `colegiados`, THEN THE Backend SHALL impedir la creación del registro y responder con código HTTP 400 indicando violación de restricción de unicidad.
3. WHEN el registro del colegiado es exitoso, THE Backend SHALL crear un registro en la tabla `auditoria` con la descripción "Se registró al colegiado X".
4. THE Backend SHALL exponer los endpoints GET, PUT sobre `/api/colegiados/colegiado/` para consulta y actualización de colegiados.
5. THE Backend SHALL exponer los endpoints GET `/api/colegiados/colegiado/getSimple`, `getInvitados`, `getOne/:id` para consultas específicas.

---

### Requirement 8: Módulo de Pagos y Tesorería (CU-04, CU-05, CU-11)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la gestión de pagos de colegiatura y tesorería con transacciones atómicas, para verificar la integridad financiera del sistema.

#### Criterios de Aceptación

1. WHEN un usuario con rol TESORERO o PRESIDENTE envía una solicitud POST a `/api/colegiados/pagos/:id` con concepto, fecha_pago y monto, THE Backend SHALL ejecutar una transacción atómica que cree: el registro en `pagos_colegiados` con `estado_pago = "REALIZADO"`, un registro en `origen_movimiento` con `tipo_origen = "COLEGIATURA"`, y un registro en `movimientos_financieros` con `tipo_movimiento = "INGRESO"` vinculado al presupuesto de ID 1.
2. IF cualquier parte de la transacción atómica de registro de pago falla, THEN THE Backend SHALL revertir todos los cambios y responder con código HTTP 500.
3. WHEN un usuario con rol TESORERO o PRESIDENTE envía una solicitud PUT a `/api/colegiados/pagos/update/:id` con `estado_pago = "ANULADO"`, THE Backend SHALL verificar que el pago no esté ya en estado ANULADO.
4. IF el pago ya está en estado ANULADO, THEN THE Backend SHALL responder con código HTTP 409 y el mensaje "Ya fue anulado".
5. WHEN la anulación es válida, THE Backend SHALL cambiar el `estado_pago` a "ANULADO" y ejecutar una transacción atómica que cree un nuevo registro en `movimientos_financieros` con `tipo_movimiento = "EGRESO"` y `categoria = "Anulación de Colegiatura"`, sin eliminar el movimiento de INGRESO original; IF cualquier parte de esta transacción falla, THEN THE Backend SHALL revertir todos los cambios incluyendo el cambio de estado.
6. WHEN se registra o anula un pago, THE Backend SHALL crear un registro en la tabla `auditoria` con la descripción correspondiente.
7. WHEN el Backend recibe una solicitud GET a `/api/financiero/tesoreria/presupuestos/:id/movimientos`, THE Backend SHALL calcular el `saldo_restante` del Presupuesto dinámicamente como `monto_total - SUM(EGRESOS) + SUM(INGRESOS)` sin leer el campo `saldo_restante` almacenado.
8. THE Backend SHALL exponer los endpoints GET, POST, PATCH, DELETE sobre `/api/financiero/tesoreria/presupuestos` y `/api/financiero/tesoreria/movimientos` para gestión completa de tesorería.

---

### Requirement 9: Módulo de Actividades Sociales (CU-06 y CU-07)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la gestión de actividades sociales con validación geográfica Haversine, para verificar el control de asistencia GPS.

#### Criterios de Aceptación

1. WHEN el Backend recibe una solicitud POST a `/api/ac-sociales/ac-social/create` con nombre, descripción, ubicación, motivo, tipo, fecha_inicio, fecha_fin, latitud, longitud, radio_metros e id_convenio, THE Backend SHALL crear la actividad con `estado = "PROGRAMADA"`.
2. WHEN el Backend recibe una solicitud PATCH a `/api/ac-sociales/ac-social/asignacion/:id/entrada` con la latitud y longitud del dispositivo del Colegiado, THE Backend SHALL calcular la distancia en metros entre las coordenadas del dispositivo y las coordenadas de la actividad usando la fórmula Haversine.
3. IF la distancia calculada es mayor al `radio_metros` de la actividad, THEN THE Backend SHALL responder con código HTTP 400 y el mensaje "Estás a Xm, debes estar a menos de Ym", donde X es la distancia real e Y es el radio configurado; IF el cálculo Haversine produce un resultado inválido o negativo, THEN THE Backend SHALL responder igualmente con HTTP 400 usando el mensaje de distancia estándar.
4. WHEN la distancia es menor o igual al `radio_metros`, THE Backend SHALL registrar la `hora_entrada` en la tabla `asistencia_social_diaria` para la asignación del Colegiado.
5. IF el Colegiado ya registró una entrada en la misma fecha, THEN THE Backend SHALL responder con código HTTP 409 indicando que ya existe un marcaje para ese día.
6. WHEN el Backend recibe una solicitud PATCH a `/api/ac-sociales/ac-social/asignacion/:id/salida`, THE Backend SHALL registrar la `hora_salida`, calcular `horas_ganadas = (hora_salida - hora_entrada)` en horas decimales, y actualizar el campo `total_horas` en `colegiados_asignados_social`; WHERE el resultado de la diferencia sea negativo o cero, THE Backend SHALL almacenar el valor calculado tal como resulte sin error adicional.
7. IF el Colegiado ya registró una salida en la misma fecha, THEN THE Backend SHALL responder con código HTTP 409 indicando que el marcaje del día ya está completo.
8. THE Backend SHALL exponer los endpoints GET y POST sobre `/api/ac-sociales/convenios/` para gestión de convenios.

---

### Requirement 10: Módulo de Actividades Institucionales (CU-08 y CU-09)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la gestión de actividades institucionales con registro de participantes y cobro automático, para verificar el flujo financiero integrado.

#### Criterios de Aceptación

1. WHEN un usuario con rol SECRETARIO_GENERAL o PRESIDENTE envía una solicitud POST a `/api/ac-institucionales/ac-ins/` con nombre, descripción, tipo, fecha_programada, id_responsable, costo y estado, THE Backend SHALL crear la actividad institucional.
2. WHEN el Backend recibe una solicitud POST a `/api/ac-institucionales/ac-ins/registrarColegiado` para una actividad con `costo > 0`, THE Backend SHALL ejecutar una transacción atómica que cree: el registro en `colegiados_registrados_actividad_institucional` con `estado_registro = "REGISTRADO"`, un registro en `origen_movimiento`, y un registro en `movimientos_financieros` con `tipo_movimiento = "INGRESO"` y `categoria = "Curso"`.
3. IF cualquier parte de la transacción atómica de registro en actividad institucional falla, THEN THE Backend SHALL revertir todos los cambios de la transacción y responder con código HTTP 500; WHERE la transacción sea exitosa pero falle alguna validación posterior, THE Backend SHALL retornar el resultado exitoso de la transacción.
4. WHEN el registro en actividad institucional es exitoso, THE Backend SHALL crear un registro en la tabla `auditoria`.
5. THE Backend SHALL exponer los endpoints GET, PATCH sobre `/api/ac-institucionales/ac-ins/:id` y los endpoints de asistencias para gestión completa de actividades institucionales.

---

### Requirement 11: Módulo de Correspondencia (CU-10)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la gestión de correspondencia con almacenamiento local simulado de archivos, para verificar el flujo de gestión documental sin dependencias externas.

#### Criterios de Aceptación

1. WHEN un usuario con rol SECRETARIO, SECRETARIO_GENERAL o PRESIDENTE envía una solicitud POST a `/api/correspondencia/crsp/` con asunto, archivo, resumen, remitente e id_destinatario, THE Backend SHALL almacenar el archivo en el sistema de archivos local bajo la ruta `storage/correspondencia/{uuid}-{filename}` y registrar la URL local como `contenido` en la tabla `correspondencia`.
2. WHEN el Backend recibe una solicitud GET a `/api/correspondencia/crsp/ver/:id`, THE Backend SHALL generar una URL de acceso temporal al archivo local con expiración de 5 minutos por defecto, simulando el comportamiento de una URL firmada; WHERE la configuración del sistema especifique un tiempo de expiración distinto, THE Backend SHALL utilizar el valor configurado.
3. THE Backend SHALL exponer el endpoint PUT `/api/correspondencia/crsp/marcarVisto/:id` para actualizar el estado de la correspondencia a "VISTO".
4. THE Backend SHALL exponer el endpoint PUT `/api/correspondencia/crsp/cambiarEstado/:id` para actualizar dinámicamente el estado de la correspondencia.
5. THE Backend SHALL exponer los endpoints GET `/api/correspondencia/crsp/` y `getAll` para que el destinatario consulte su buzón de correspondencia.

---

### Requirement 12: Módulo de Documentos (CU-14)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la gestión de documentos de colegiados con almacenamiento local, para verificar el flujo de subida y consulta de archivos incluyendo el bug de autenticación documentado.

#### Criterios de Aceptación

1. WHEN el Backend recibe una solicitud POST a `/api/colegiados/documentos/:id` con un archivo adjunto, THE Backend SHALL almacenar el archivo en el sistema de archivos local bajo la ruta `storage/documentos/{uuid}-{filename}` y guardar la referencia en `documentos_colegiados` con tipo, fecha_entrega y estado.
2. WHEN el Backend recibe una solicitud GET a `/api/colegiados/documentos/ver/:id`, THE Backend SHALL generar una URL de acceso temporal al archivo local con expiración de 5 minutos.
3. THE Motor_QA SHALL registrar como caso de prueba documentado el hecho de que el endpoint `/api/colegiados/documentos/:id` no requiere autenticación (bug CU-14), verificando que la solicitud es procesada sin token JWT.
4. THE Backend SHALL exponer el endpoint PUT `/api/colegiados/documentos/update/:id` para actualizar el estado de un documento; WHEN la actualización solicita el mismo estado que el documento ya tiene, THE Backend SHALL procesarla y retornar éxito sin error.

---

### Requirement 13: Módulo de Auditoría (CU-15)

**User Story:** Como Motor_QA, quiero que el Backend simulado implemente la consulta de auditoría de solo lectura con acceso restringido al rol PRESIDENTE, para verificar el comportamiento append-only del registro de acciones.

#### Criterios de Aceptación

1. WHEN un usuario con rol PRESIDENTE envía una solicitud GET a `/api/auditorias/`, THE Backend SHALL retornar la lista completa de registros de la tabla `auditoria` ordenada por `fecha` de forma descendente.
2. IF un usuario sin rol PRESIDENTE envía una solicitud GET a `/api/auditorias/`, THEN THE Backend SHALL responder con código HTTP 403.
3. THE Backend SHALL prohibir cualquier operación de actualización o eliminación sobre los registros de la tabla `auditoria`.
4. WHEN cualquier acción relevante ocurre en el sistema (registro de usuario, registro de pago, asignación de rol, anulación de pago), THE Backend SHALL crear automáticamente un registro en `auditoria` con: id_usuario, accion, modulo, descripcion y fecha; otros eventos del sistema no contemplados en esta lista no generarán registros de auditoría automáticos.

---

### Requirement 14: Módulo de Reportes (CU-13)

**User Story:** Como Motor_QA, quiero que el Backend simulado genere reportes localmente sin dependencia de servicios externos, para verificar el flujo de generación de reportes sin Puppeteer real.

#### Criterios de Aceptación

1. WHEN el Backend recibe una solicitud de generación de reporte (GET `/api/colegiados/colegiado/:id/report`, GET `/api/financiero/tesoreria/report`, GET `/api/correspondencia/crsp/report`), THE Backend SHALL generar el reporte utilizando una librería de generación de PDF local (sin navegador headless externo).
2. THE Backend SHALL retornar el reporte generado como respuesta de descarga directa con el tipo MIME apropiado.
3. THE Motor_QA SHALL registrar en la tabla `qa_reports` cada reporte generado durante una Ejecucion con tipo, nombre_archivo y ruta; IF el registro en `qa_reports` falla, THE Backend SHALL retornar igualmente el reporte al cliente sin bloquear la descarga.

---

### Requirement 15: Motor QA — Suites y Casos de Prueba

**User Story:** Como equipo de QA, quiero que el Motor_QA administre suites y casos de prueba organizados por tipo y módulo, para poder seleccionar y ejecutar grupos de pruebas de forma controlada.

#### Criterios de Aceptación

1. THE Motor_QA SHALL mantener las siguientes suites de prueba activas: Unitarias (25-40 casos), Integración (15-25 casos), Sistema (15 casos, uno por cada CU-01 a CU-15), Smoke (5 casos: login, usuarios, colegiados, tesorería, auditoría).
2. THE Motor_QA SHALL organizar cada Caso_Prueba con los atributos: codigo único, nombre, descripción, tipo, modulo y suiteId.
3. WHEN el Frontend solicita la lista de suites activas, THE Motor_QA SHALL retornar únicamente los registros de `qa_test_suites` con `activo = true`.
4. THE Motor_QA SHALL exponer cada Caso_Prueba para ejecución individual independientemente de si la suite completa está corriendo, permitiendo ejecutar casos de forma aislada según se requiera.
5. THE Motor_QA SHALL mantener las siguientes suites de prueba no funcionales activas: Rendimiento, Carga, Estrés.
6. WHEN el Motor_QA ejecuta la suite Unitarias, THE Motor_QA SHALL ejecutar las pruebas disponibles de: funciones JWT (generación y verificación), funciones bcrypt (hash y comparación), fórmula Haversine (cálculo de distancias), validadores de datos, cálculo de horas de asistencia, cálculo de saldos de presupuesto, reglas financieras de transacciones atómicas, reglas de autorización por rol, y funciones helper del Backend; WHERE algún componente no esté disponible, THE Motor_QA SHALL ejecutar los componentes restantes sin bloquear la suite completa.
7. WHEN el Motor_QA ejecuta la suite Integración, THE Motor_QA SHALL ejecutar pruebas de flujos completos incluyendo: signup, login, crear colegiado, registrar pago, registrar auditoría, y generar movimiento financiero.
8. WHEN el Motor_QA ejecuta la suite Sistema, THE Motor_QA SHALL ejecutar un caso de prueba por cada uno de los 15 casos de uso (CU-01 a CU-15) verificando el flujo completo de extremo a extremo.
9. WHEN el Motor_QA ejecuta la suite Smoke, THE Motor_QA SHALL ejecutar exactamente 5 casos de prueba que verifiquen la disponibilidad de los módulos: login, usuarios, colegiados, tesorería y auditoría.

---

### Requirement 16: Motor QA — Ejecución y Control de Estado

**User Story:** Como equipo de QA, quiero que el Motor_QA gestione el ciclo de vida completo de cada ejecución de pruebas con estados bien definidos, para tener trazabilidad total de cada corrida.

#### Criterios de Aceptación

1. WHEN el Motor_QA inicia una nueva ejecución, THE Motor_QA SHALL crear un registro en `qa_executions` con `estado = "PENDING"` y `fecha_inicio = now()`.
2. WHEN la ejecución comienza a correr casos de prueba, THE Motor_QA SHALL actualizar el `estado` a "RUNNING".
3. WHEN todos los casos de prueba de la ejecución terminan exitosamente, THE Motor_QA SHALL actualizar el `estado` a "PASSED", registrar `fecha_fin` y calcular `duracion_ms = fecha_fin - fecha_inicio`.
4. WHEN al menos un caso de prueba de la ejecución falla, THE Motor_QA SHALL actualizar el `estado` a "FAILED" y registrar `fecha_fin`; solo se establece "PASSED" cuando la totalidad de los casos de prueba pasa sin excepción.
5. WHEN el usuario cancela una ejecución en curso, THE Motor_QA SHALL actualizar el `estado` a "CANCELLED" y registrar `fecha_fin`.
6. WHEN un Caso_Prueba individual termina, THE Motor_QA SHALL crear un registro en `qa_execution_details` con el `estado`, `mensaje` y `duracion_ms` correspondientes.
7. WHILE una ejecución tiene estado "RUNNING", THE Motor_QA SHALL generar registros en `qa_logs` para cada evento relevante con los niveles INFO, WARN, ERROR o DEBUG según corresponda.
8. THE Motor_QA SHALL prohibir la eliminación de registros de `qa_executions` una vez creados.

---

### Requirement 17: Motor de Métricas

**User Story:** Como equipo de QA, quiero que el Motor_Metricas capture métricas de CPU, RAM y tiempos de respuesta durante cada ejecución de pruebas, para analizar el rendimiento del Backend simulado bajo distintas condiciones de carga.

#### Criterios de Aceptación

1. WHILE una ejecución tiene estado "RUNNING", THE Motor_Metricas SHALL capturar el uso de CPU del proceso Backend utilizando `process.cpuUsage()` a intervalos regulares.
2. WHILE una ejecución tiene estado "RUNNING", THE Motor_Metricas SHALL capturar el uso de RAM del proceso Backend utilizando `process.memoryUsage()` a intervalos regulares.
3. WHILE una ejecución tiene estado "RUNNING", THE Motor_Metricas SHALL registrar el tiempo de respuesta de cada solicitud HTTP al Backend en milisegundos.
4. WHEN una ejecución finaliza, THE Motor_Metricas SHALL calcular y persistir en `qa_metrics`: avg_response_time, max_response_time, min_response_time, avg_cpu, max_cpu, avg_ram, max_ram, success_count, fail_count y total_requests; IF la persistencia falla, THE Motor_Metricas SHALL registrar el error en `qa_logs` y marcar la ejecución como completada sin bloquearla.
5. THE Motor_Metricas SHALL utilizar la librería `systeminformation` para métricas adicionales de sistema cuando `process.cpuUsage()` sea insuficiente.
6. THE Motor_Metricas SHALL asociar cada registro de `qa_metrics` con exactamente una `qa_executions` mediante `executionId`.

---

### Requirement 18: Pruebas No Funcionales — Rendimiento

**User Story:** Como equipo de QA, quiero ejecutar pruebas de rendimiento sobre las suites funcionales existentes, para medir los tiempos de respuesta individuales del Backend simulado bajo condiciones normales.

#### Criterios de Aceptación

1. WHEN el Motor_QA ejecuta la suite Rendimiento, THE Motor_QA SHALL ejecutar cada caso de prueba funcional seleccionado de forma secuencial, midiendo el tiempo de respuesta individual de cada solicitud HTTP.
2. WHEN la suite Rendimiento finaliza, THE Motor_Metricas SHALL registrar en `qa_metrics`: tiempo promedio de respuesta, tiempo máximo, tiempo mínimo y duración total de la ejecución.
3. THE Motor_Metricas SHALL registrar el promedio de CPU y el máximo de CPU capturados durante la ejecución de la suite Rendimiento.
4. THE Motor_Metricas SHALL registrar el promedio de RAM y el máximo de RAM capturados durante la ejecución de la suite Rendimiento.

---

### Requirement 19: Pruebas No Funcionales — Carga

**User Story:** Como equipo de QA, quiero ejecutar pruebas de carga con usuarios simultáneos, para medir el comportamiento del Backend simulado bajo concurrencia controlada.

#### Criterios de Aceptación

1. WHEN el Motor_QA ejecuta la suite Carga, THE Motor_QA SHALL soportar los escenarios de concurrencia: 10, 25 y 50 usuarios simultáneos.
2. WHEN se ejecuta un escenario de Carga con N usuarios simultáneos, THE Motor_QA SHALL lanzar N solicitudes HTTP concurrentes al Backend para cada caso de prueba seleccionado.
3. WHEN un escenario de Carga finaliza, THE Motor_Metricas SHALL registrar en `qa_metrics`: solicitudes exitosas, solicitudes fallidas, tiempo promedio de respuesta, tiempo máximo, tiempo mínimo, promedio de CPU, máximo de CPU, promedio de RAM y máximo de RAM; WHERE no se hayan procesado solicitudes reales, THE Motor_Metricas SHALL almacenar cero como valor válido para todas las métricas numéricas.
4. THE Motor_QA SHALL registrar en `qa_logs` cualquier error o degradación detectados durante los escenarios de carga.

---

### Requirement 20: Pruebas No Funcionales — Estrés

**User Story:** Como equipo de QA, quiero ejecutar pruebas de estrés con niveles de carga escalonados, para identificar el punto de ruptura del Backend simulado y los patrones de degradación.

#### Criterios de Aceptación

1. WHEN el Motor_QA ejecuta la suite Estrés, THE Motor_QA SHALL soportar los escenarios de concurrencia escalonada: 10, 25, 50, 100 y 200 usuarios simultáneos.
2. WHEN un escenario de Estrés supera el punto de ruptura del Backend, THE Motor_QA SHALL continuar registrando los errores y la degradación en `qa_logs` sin interrumpir los escenarios restantes.
3. WHEN un escenario de Estrés finaliza, THE Motor_Metricas SHALL registrar en `qa_metrics`: solicitudes exitosas, solicitudes fallidas, errores por tipo, tiempo promedio de respuesta, tiempo máximo, tiempo mínimo, promedio de CPU, máximo de CPU, promedio de RAM y máximo de RAM.
4. WHEN todos los escenarios de una ejecución de Estrés finalizan, THE Motor_QA SHALL identificar y registrar en `observaciones` de `qa_executions` el nivel de concurrencia a partir del cual se produjo la primera degradación significativa; IF la degradación fue detectada pero el nivel específico no pudo determinarse, THE Motor_QA SHALL registrar una observación parcial indicando que se detectó degradación sin especificar el nivel exacto.

---

### Requirement 21: Dashboard — Interfaz Principal

**User Story:** Como usuario de QA, quiero una interfaz de escritorio Enterprise con un Dashboard dividido en dos paneles, para seleccionar y ejecutar pruebas funcionales y no funcionales de forma intuitiva.

#### Criterios de Aceptación

1. THE Frontend SHALL presentar un Dashboard con diseño Enterprise: fondo blanco, estilo minimalista y corporativo, sin esquinas redondeadas y sin efectos visuales decorativos innecesarios.
2. THE Frontend SHALL dividir el Dashboard en Panel_Funcional (izquierdo) y Panel_No_Funcional (derecho).
3. THE Panel_Funcional SHALL listar las suites funcionales activas: Unitarias, Integración, Sistema y Smoke, cada una con sus casos de prueba expandibles.
4. THE Panel_No_Funcional SHALL listar las suites no funcionales: Rendimiento, Carga y Estrés, con controles de selección múltiple.
5. WHEN el usuario selecciona una suite funcional y opcionalmente una o más suites no funcionales y hace clic en "Ejecutar", THE Frontend SHALL validar la configuración de la suite (que tenga casos de prueba activos y una configuración válida) antes de enviar la solicitud de ejecución al Motor_QA.
6. WHILE una ejecución tiene estado "RUNNING", THE Frontend SHALL mostrar el progreso en tiempo real incluyendo: nombre del caso de prueba en ejecución, número de casos completados sobre total, y logs recientes; WHEN la ejecución aún no ha comenzado (estado PENDING), THE Frontend SHALL mantener el indicador de progreso oculto.
7. THE Frontend SHALL ser accesible mediante la aplicación Electron de escritorio sin requerir un navegador externo.

---

### Requirement 22: Historial de Ejecuciones

**User Story:** Como equipo de QA, quiero visualizar el historial completo e inmutable de todas las ejecuciones, para auditar resultados pasados y comparar el comportamiento del sistema a lo largo del tiempo.

#### Criterios de Aceptación

1. THE Frontend SHALL presentar una sección de Historial que liste todas las ejecuciones registradas en `qa_executions` ordenadas por `fecha_inicio` descendente.
2. THE Frontend SHALL mostrar por cada entrada del Historial: fecha_inicio, fecha_fin, duracion_ms, estado (con indicador visual diferenciado por color por estado), y suite ejecutada.
3. THE Frontend SHALL prohibir al usuario la eliminación de registros del Historial.
4. THE Motor_QA SHALL retener indefinidamente todos los registros de ejecuciones sin proceso de expiración o purga automática.

---

### Requirement 23: Modal de Detalle de Ejecución

**User Story:** Como equipo de QA, quiero un modal detallado de cada ejecución con pestañas de Resumen, Resultado, Logs y Métricas, para analizar en profundidad el comportamiento de cada corrida de pruebas.

#### Criterios de Aceptación

1. WHEN el usuario hace clic en una ejecución del Historial o en una ejecución activa, THE Frontend SHALL abrir un modal con cuatro secciones: Resumen, Resultado, Logs y Métricas.
2. THE sección Resumen SHALL mostrar: estado de la ejecución, fecha_inicio, fecha_fin, duracion_ms, usuario, observaciones, y conteo de casos pasados y fallidos.
3. THE sección Resultado SHALL mostrar la lista de `qa_execution_details` con el estado, mensaje y duracion_ms de cada Caso_Prueba ejecutado.
4. THE sección Logs SHALL mostrar los registros de `qa_logs` asociados a la ejecución, filtrados por nivel (INFO, WARN, ERROR, DEBUG) con indicador visual por color por nivel.
5. THE sección Métricas SHALL mostrar los datos de `qa_metrics`: avg_response_time, max_response_time, min_response_time, avg_cpu, max_cpu, avg_ram, max_ram, success_count, fail_count y total_requests, presentados en formato de tabla o tarjetas.

---

### Requirement 24: Arquitectura de Reportes (Preparación)

**User Story:** Como equipo de QA, quiero que la arquitectura del sistema esté preparada para generar reportes en formato PDF, Excel y JSON, para poder implementar esa funcionalidad en fases posteriores sin cambios estructurales.

#### Criterios de Aceptación

1. THE Base_Datos SHALL mantener la tabla `qa_reports` con los campos id, executionId, tipo, nombre_archivo, ruta y createdAt lista para recibir registros de reportes en versiones futuras.
2. THE Backend SHALL exponer puntos de extensión (rutas placeholder) para los endpoints de generación de reportes QA en formato PDF, Excel y JSON, retornando HTTP 501 (Not Implemented) hasta su implementación formal.
3. THE Motor_QA SHALL estructurar los datos de cada Ejecucion de forma que sean serializables directamente a los formatos PDF, Excel y JSON sin transformaciones adicionales.

---

### Requirement 25: Plan de Fases de Implementación

**User Story:** Como equipo de desarrollo, quiero que la implementación siga un plan de fases ordenado y sin omisiones, para garantizar que cada componente esté correctamente construido antes de agregar el siguiente.

#### Criterios de Aceptación

1. THE Sistema SHALL implementarse en fases secuenciales: FASE 1 (Electron + React + Vite + Express), FASE 2 (BD Principal + Prisma), FASE 2.5 (Subsistema QA), FASE 3 (Autenticación), FASES 4–11 (Módulos de negocio), FASES 12–15 (Pruebas funcionales), FASE 16 (Motor de Métricas), FASES 17–19 (Pruebas no funcionales), FASES 20–22 (Dashboard + Historial + Modal), FASE 23 (Integración final).
2. THE Sistema SHALL prohibir el avance a la siguiente fase mientras existan errores críticos no resueltos en la fase actual.
3. THE Sistema SHALL omitir ninguna de las fases definidas en el plan, independientemente de la complejidad percibida de cada una.

