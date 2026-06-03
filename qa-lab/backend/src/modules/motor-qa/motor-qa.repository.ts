import prisma from '../../database/prisma.client'
import { AppError } from '../../middlewares/error.middleware'
import type { QaEstadoEjecucion, QaNivelLog, QaTipoReporte } from '../../types/qa.types'
import type { Prisma } from '@prisma/client'

/**
 * Append-only repository for QA tables.
 * Requirements 4.11, 16.8, 22.3:
 * - DELETE and mass UPDATE operations on qa_executions, qa_execution_details,
 *   qa_metrics, qa_logs are prohibited and will throw AppError.
 * - Only INSERT (create) and selective status UPDATEs are allowed.
 */
export class MotorQaRepository {

    // ── PROHIBITED OPERATIONS (append-only enforcement) ────────────────────────

    deleteExecution(_id: number): never {
        throw new AppError(
            'Las ejecuciones QA no pueden eliminarse. El historial es append-only.',
            403,
            'APPEND_ONLY_VIOLATION'
        )
    }

    deleteExecutionDetail(_id: number): never {
        throw new AppError(
            'Los detalles de ejecución QA no pueden eliminarse. El historial es append-only.',
            403,
            'APPEND_ONLY_VIOLATION'
        )
    }

    deleteMetrics(_executionId: number): never {
        throw new AppError(
            'Las métricas QA no pueden eliminarse. El historial es append-only.',
            403,
            'APPEND_ONLY_VIOLATION'
        )
    }

    deleteLog(_id: number): never {
        throw new AppError(
            'Los logs QA no pueden eliminarse. El historial es append-only.',
            403,
            'APPEND_ONLY_VIOLATION'
        )
    }

    purgeExecutions(): never {
        throw new AppError(
            'La purga masiva de ejecuciones QA no está permitida.',
            403,
            'APPEND_ONLY_VIOLATION'
        )
    }

    // ── ALLOWED WRITE OPERATIONS ────────────────────────────────────────────────

    async createExecution(data: {
        usuario: string
        estado?: QaEstadoEjecucion
    }) {
        return prisma.qa_executions.create({
            data: {
                usuario: data.usuario,
                estado: data.estado ?? 'PENDING',
                fecha_inicio: new Date(),
            },
        })
    }

    async updateExecutionStatus(
        id: number,
        estado: QaEstadoEjecucion,
        extras?: { fecha_fin?: Date; duracion_ms?: number; observaciones?: string }
    ) {
        return prisma.qa_executions.update({
            where: { id },
            data: { estado, ...extras },
        })
    }

    async createExecutionDetail(data: {
        executionId: number
        testCaseId: number
        estado: string
        mensaje?: string
        duracion_ms?: number
    }) {
        return prisma.qa_execution_details.create({ data })
    }

    async createLog(data: {
        executionId: number
        nivel: QaNivelLog
        mensaje: string
    }) {
        return prisma.qa_logs.create({
            data: { ...data, timestamp: new Date() },
        })
    }

    async createMetrics(data: {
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
    }) {
        return prisma.qa_metrics.create({ data })
    }

    async createReport(data: {
        executionId: number
        tipo: QaTipoReporte
        nombre_archivo: string
        ruta: string
    }) {
        return prisma.qa_reports.create({ data })
    }

    // ── READ OPERATIONS ─────────────────────────────────────────────────────────

    async findAllExecutions() {
        return prisma.qa_executions.findMany({
            orderBy: { fecha_inicio: 'desc' },
            include: {
                detalles: { include: { testCase: true } },
                metricas: true,
                logs: { orderBy: { timestamp: 'asc' } },
                reportes: true,
            },
        })
    }

    async findExecutionById(id: number) {
        return prisma.qa_executions.findUnique({
            where: { id },
            include: {
                detalles: { include: { testCase: true } },
                metricas: true,
                logs: { orderBy: { timestamp: 'asc' } },
                reportes: true,
            },
        })
    }

    async findAllSuites() {
        return prisma.qa_test_suites.findMany({
            where: { activo: true },
            include: { test_cases: { where: { activo: true } } },
            orderBy: { id: 'asc' },
        })
    }

    async findTestCasesBySuiteIds(suiteIds: number[]) {
        return prisma.qa_test_cases.findMany({
            where: { suiteId: { in: suiteIds }, activo: true },
            include: { suite: true },
        })
    }

    async findSettingByKey(clave: string) {
        return prisma.qa_settings.findUnique({ where: { clave } })
    }

    async findAllSettings() {
        return prisma.qa_settings.findMany()
    }

    async upsertTestCase(data: Prisma.qa_test_casesCreateInput) {
        return prisma.qa_test_cases.upsert({
            where: { codigo: data.codigo },
            update: { nombre: data.nombre, descripcion: data.descripcion, activo: data.activo ?? true },
            create: data,
        })
    }
}

export default new MotorQaRepository()
