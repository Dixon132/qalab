import apiClient from './api.client'
import type { QaTestSuite, QaExecution } from '../types/qa.types'

export const qaService = {
    getSuites: () =>
        apiClient.get<QaTestSuite[]>('/api/qa/suites').then(r => r.data),

    postExecution: (suiteIds: number[]) =>
        apiClient.post<{ executionId: number }>('/api/qa/executions', { suiteIds }).then(r => r.data),

    getExecutions: () =>
        apiClient.get<QaExecution[]>('/api/qa/executions').then(r => r.data),

    getExecution: (id: number) =>
        apiClient.get<QaExecution>(`/api/qa/executions/${id}`).then(r => r.data),

    cancelExecution: (id: number) =>
        apiClient.post(`/api/qa/executions/${id}/cancel`).then(r => r.data),
}
