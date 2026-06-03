export type QaEstadoEjecucion = 'PENDING' | 'RUNNING' | 'PASSED' | 'FAILED' | 'CANCELLED'
export type QaNivelLog = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
export type QaTipoReporte = 'PDF' | 'EXCEL' | 'JSON'

export interface QaTestSuite {
    id: number
    nombre: string
    descripcion?: string
    activo: boolean
    test_cases?: QaTestCase[]
}

export interface QaTestCase {
    id: number
    codigo: string
    nombre: string
    descripcion?: string
    tipo: string
    modulo: string
    activo: boolean
    suiteId: number
}

export interface QaExecution {
    id: number
    fecha_inicio: string
    fecha_fin?: string
    duracion_ms?: number
    estado: QaEstadoEjecucion
    usuario: string
    observaciones?: string
    detalles?: QaExecutionDetail[]
    metricas?: QaMetrics | QaMetrics[]   // Prisma returns array, we take [0]
    logs?: QaLog[]
}

export interface QaExecutionDetail {
    id: number
    executionId: number
    testCaseId: number
    estado: string
    mensaje?: string
    duracion_ms?: number
    testCase?: QaTestCase
}

export interface QaMetrics {
    id: number
    executionId: number
    avg_response_time?: number
    max_response_time?: number
    min_response_time?: number
    avg_cpu?: number
    max_cpu?: number
    avg_ram?: number
    max_ram?: number
    success_count: number
    fail_count: number
    total_requests: number
}

export interface QaLog {
    id: number
    executionId: number
    nivel: QaNivelLog
    mensaje: string
    timestamp: string
}
