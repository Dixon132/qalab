import { useEffect } from 'react'
import { useAppStore } from '../app/store'
import { qaService } from '../services/qa.service'

export function useSuites() {
    const { suites, setSuites, isLoading, setIsLoading } = useAppStore()

    useEffect(() => {
        setIsLoading(true)
        qaService.getSuites()
            .then(setSuites)
            .catch(console.error)
            .finally(() => setIsLoading(false))
    }, [])

    return { suites, isLoading }
}
