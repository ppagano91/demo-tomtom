import { useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { InfoPanel } from './components/InfoPanel/InfoPanel'
import { MapView } from './components/Map/MapView'
import { SearchBox } from './components/SearchBox/SearchBox'
import { Sidebar } from './components/Sidebar/Sidebar'
import { useTomTomSearch } from './hooks/useTomTomSearch'
import { useTomTomTraffic } from './hooks/useTomTomTraffic'
import { APP_TITLE, hasTomTomApiKey } from './services/tomtomConfig'
import type { SearchResultItem } from './types/tomtom'
import './App.css'

function App() {
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [selectedSearchResult, setSelectedSearchResult] = useState<SearchResultItem | null>(null)
  const search = useTomTomSearch()
  const traffic = useTomTomTraffic(map)

  const handleSearchSelect = (result: SearchResultItem) => {
    setSelectedSearchResult(result)
    search.selectResult(result)
  }

  return (
    <main className="app-shell">
      <Sidebar
        title={APP_TITLE}
        hasTomTomApiKey={hasTomTomApiKey}
        flowVisible={traffic.layerVisibility.flow}
        incidentsVisible={traffic.layerVisibility.incidents}
        onFlowToggle={() => traffic.toggleLayer('flow')}
        onIncidentsToggle={() => traffic.toggleLayer('incidents')}
      >
        <SearchBox
          apiKeyAvailable={hasTomTomApiKey}
          query={search.query}
          results={search.results}
          loading={search.loading}
          error={search.error}
          onQueryChange={search.setQuery}
          onSearch={() => search.search(search.query)}
          onSelectResult={handleSearchSelect}
        />
        <InfoPanel
          incidentsLoading={traffic.incidentsLoading}
          incidentsError={traffic.incidentsError}
          segmentLoading={traffic.segmentLoading}
          segmentError={traffic.segmentError}
          selectedIncident={traffic.selectedIncident}
          segmentData={traffic.segmentData}
          lastClickedPoint={traffic.lastClickedPoint}
          selectedSearchResult={selectedSearchResult}
        />
      </Sidebar>
      <section className="map-section" aria-label="Mapa interactivo">
        <MapView
          flowVisible={traffic.layerVisibility.flow}
          incidentsVisible={traffic.layerVisibility.incidents}
          incidentsData={traffic.incidents}
          lastClickedPoint={traffic.lastClickedPoint}
          selectedSearchResult={selectedSearchResult}
          onIncidentSelect={traffic.setSelectedIncident}
          onMapClick={traffic.fetchSegmentForPoint}
          onMapReady={setMap}
        />
      </section>
    </main>
  )
}

export default App
