import { create } from 'zustand'
import type { QaExecution, QaTestSuite } from '../types/qa.types'

interface AppState {
    currentExecution: QaExecution | null
    suites: QaTestSuite[]
    isLoading: boolean
    setCurrentExecution: (exec: QaExecution | null) => void
    setSuites: (suites: QaTestSuite[]) => void
    setIsLoading: (loading: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
    currentExecution: null,
    suites: [],
    isLoading: false,
    setCurrentExecution: (exec) => set({ currentExecution: exec }),
    setSuites: (suites) => set({ suites }),
    setIsLoading: (loading) => set({ isLoading: loading }),
}))
