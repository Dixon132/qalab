import apiClient from './api.client'

export interface UxPathItem {
  path: string
  label: string
}

export interface UxResultItem {
  path: string
  label: string
  status: 'PASSED' | 'FAILED'
  screenshot: string | null
  error: string | null
  durationMs: number
  statusCode: number | null
  title: string | null
}

export interface UxScenario {
  id: number
  name: string
  base_url: string
  paths: UxPathItem[]
  active: boolean
  createdAt: string
  updatedAt: string
  executions?: UxExecution[]
}

export interface UxExecution {
  id: number
  scenarioId: number
  status: 'RUNNING' | 'PASSED' | 'FAILED'
  results: UxResultItem[]
  startedAt: string
  completedAt: string | null
  scenario?: UxScenario
}

const BASE = '/api/ux-testing'

export const uxTestingService = {
  getScenarios: () =>
    apiClient.get<UxScenario[]>(`${BASE}/scenarios`).then((r) => r.data),

  getScenario: (id: number) =>
    apiClient.get<UxScenario>(`${BASE}/scenarios/${id}`).then((r) => r.data),

  createScenario: (data: { name: string; base_url: string; paths: UxPathItem[] }) =>
    apiClient.post<UxScenario>(`${BASE}/scenarios`, data).then((r) => r.data),

  updateScenario: (id: number, data: Partial<UxScenario>) =>
    apiClient.put<UxScenario>(`${BASE}/scenarios/${id}`, data).then((r) => r.data),

  deleteScenario: (id: number) =>
    apiClient.delete(`${BASE}/scenarios/${id}`).then((r) => r.data),

  runScenario: (id: number) =>
    apiClient.post<{ executionId: number }>(`${BASE}/scenarios/${id}/run`).then((r) => r.data),

  getExecutions: (scenarioId?: number) => {
    const params = scenarioId ? `?scenarioId=${scenarioId}` : ''
    return apiClient.get<UxExecution[]>(`${BASE}/executions${params}`).then((r) => r.data)
  },

  getExecution: (id: number) =>
    apiClient.get<UxExecution>(`${BASE}/executions/${id}`).then((r) => r.data),

  getScreenshotUrl: (filename: string) =>
    `http://localhost:3001/api/ux-testing/screenshots/${filename}`,
}
