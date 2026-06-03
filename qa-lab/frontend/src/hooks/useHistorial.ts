import { useEffect, useState } from 'react'
import { historialService } from '../services/historial.service'
import type { QaExecution } from '../types/qa.types'

export function useHistorial() {
    const [executions, setExecutions] = useState<QaExecution[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const load = () => {
        setIsLoading(true)
        historialService.getAll()
            .then(setExecutions)
            .catch(console.error)
            .finally(() => setIsLoading(false))
    }

    useEffect(() => { load() }, [])

    return { executions, isLoading, reload: load }
}
