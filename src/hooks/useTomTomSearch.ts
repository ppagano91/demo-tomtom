import { useRef, useState } from 'react'
import { searchAddresses } from '../services/tomtomSearch'
import type { SearchResultItem } from '../types/tomtom'

export function useTomTomSearch() {
  const abortControllerRef = useRef<AbortController | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResultItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = async (nextQuery: string) => {
    const trimmedQuery = nextQuery.trim()

    if (!trimmedQuery) {
      setResults([])
      setError('Ingresá una dirección para buscar.')
      return
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setLoading(true)
    setError(null)

    try {
      const nextResults = await searchAddresses(trimmedQuery, controller.signal)
      setResults(nextResults)

      if (nextResults.length === 0) {
        setError('No se encontraron resultados para esa búsqueda.')
      }
    } catch (caughtError) {
      if ((caughtError as Error).name === 'AbortError') {
        return
      }

      setResults([])
      setError((caughtError as Error).message || 'No se pudo buscar la dirección.')
    } finally {
      setLoading(false)
    }
  }

  const selectResult = (result: SearchResultItem) => {
    setQuery(result.label)
    setResults([])
    setError(null)
  }

  return {
    query,
    results,
    loading,
    error,
    setQuery,
    search,
    selectResult,
  }
}
