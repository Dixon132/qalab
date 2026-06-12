import axios from 'axios'

const apiClient = axios.create({
    baseURL: 'http://localhost:3001',
    timeout: 120000,
    headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('qa_token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('qa_token')
        }
        return Promise.reject(error)
    }
)

export default apiClient
