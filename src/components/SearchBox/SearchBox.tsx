import type { FormEvent } from 'react'
import type { SearchResultItem } from '../../types/tomtom'
import { formatSearchResult } from '../../utils/formatters'
import './SearchBox.css'

interface SearchBoxProps {
  apiKeyAvailable: boolean
  query: string
  results: SearchResultItem[]
  loading: boolean
  error: string | null
  onQueryChange: (value: string) => void
  onSearch: () => void
  onSelectResult: (result: SearchResultItem) => void
}

export function SearchBox({
  apiKeyAvailable,
  query,
  results,
  loading,
  error,
  onQueryChange,
  onSearch,
  onSelectResult,
}: SearchBoxProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch()
  }

  return (
    <section className="sidebar-card">
      <div className="card-heading">
        <h2>Busqueda</h2>
        <p>Direcciones con TomTom Geocoding.</p>
      </div>
      <form className="search-box" onSubmit={handleSubmit}>
        <input
          type="search"
          placeholder="Buscar direccion en CABA"
          value={query}
          disabled={!apiKeyAvailable}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        <button type="submit" disabled={!apiKeyAvailable || loading}>
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
      </form>
      {error ? <p className="status-message status-message--error">{error}</p> : null}
      {results.length > 0 ? (
        <ul className="search-results">
          {results.map((result) => (
            <li key={result.id}>
              <button type="button" onClick={() => onSelectResult(result)}>
                <span>{formatSearchResult(result)}</span>
                <small>{result.type}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
