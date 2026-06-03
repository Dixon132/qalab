import { useEffect, useRef, useState } from 'react'
import { qaService } from '../services/qa.service'
import { useAppStore } from '../app/store'
import type { QaExecution } from '../types/qa.types'

const TERMINAL_STATES = ['PASSED', 'FAILED', 'CANCELLED']

/**
 * Polls GET /api/qa/executions/:id every 1000ms while RUNNING.
 * Stops when state reaches PASSED/FAILED/CANCELLED.
 * Requirements: 21.6
 */
export function useEjecucion(executionId: number | null) {
    const [execution, setExecution] = useState<QaExecution | null>(null)
    const { setCurrentExecution } = useAppStore()
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

    useEffect(() => {
        if (!executionId) return

        const poll = () => {
            qaService.getExecution(executionId)
                .then(exec => {
                    setExecution(exec)
                    setCurrentExecution(exec)
                    if (TERMINAL_STATES.includes(exec.estado)) {
                        if (intervalRef.current) clearInterval(intervalRef.current)
                    }
                })
                .catch(console.error)
        }

        poll()
        intervalRef.current = setInterval(poll, 1000)

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current)
        }
    }, [executionId])

    return execution
}
