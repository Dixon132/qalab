import apiClient from './api.client'
import type { QaExecution } from '../types/qa.types'

export const historialService = {
    getAll: () =>
        apiClient.get<QaExecution[]>('/api/qa/executions').then(r => r.data),

    getById: (id: number) =>
        apiClient.get<QaExecution>(`/api/qa/executions/${id}`).then(r => r.data),
}
