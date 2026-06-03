export type QaEstadoEjecucion = 'PENDING' | 'RUNNING' | 'PASSED' | 'FAILED' | 'CANCELLED'
export type QaNivelLog = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
export type QaTipoReporte = 'PDF' | 'EXCEL' | 'JSON'

export interface TestCaseResult {
    codigo: string
    nombre: string
    estado: 'PASSED' | 'FAILED' | 'SKIPPED'
    mensaje?: string
    duracion_ms: number
    error?: unknown
}

export interface SuiteRunResult {
    suiteId: number
    nombre: string
    cases: TestCaseResult[]
    passed: number
    failed: number
    total: number
    duracion_ms: number
}

export interface MetricsCaptureState {
    cpuSamples: number[]
    ramSamples: number[]
    responseTimes: number[]
    successCount: number
    failCount: number
    startCpuUsage: NodeJS.CpuUsage
    startTime: number
    intervalId: ReturnType<typeof setInterval>
}

export interface PaginatedResponse<T> {
    data: T[]
    total: number
    page: number
    pageSize: number
}

export interface ApiResponse<T = unknown> {
    data?: T
    error?: string
    code?: string
    statusCode?: number
}
