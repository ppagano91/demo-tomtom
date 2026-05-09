import { useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { HistoricalLegend } from './components/HistoricalLegend/HistoricalLegend'
import { HistoricalTrafficPanel } from './components/HistoricalTrafficPanel/HistoricalTrafficPanel'
import { InfoPanel } from './components/InfoPanel/InfoPanel'
import { MapView } from './components/Map/MapView'
import { SearchBox } from './components/SearchBox/SearchBox'
import { Sidebar } from './components/Sidebar/Sidebar'
import { useTomTomHistorical } from './hooks/useTomTomHistorical'
import { useTomTomSearch } from './hooks/useTomTomSearch'
import { useTomTomTraffic } from './hooks/useTomTomTraffic'
import { APP_TITLE, hasTomTomApiKey, hasTomTomHistoricalApiKey } from './services/tomtomConfig'
import type { MapBounds } from './types/map'
import type { TrafficMode } from './types/tomtomHistorical'
import type { SearchResultItem } from './types/tomtom'
import './App.css'

function App() {
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [mode, setMode] = useState<TrafficMode>('realtime')
  const [currentBounds, setCurrentBounds] = useState<MapBounds | null>(null)
  const [selectedSearchResult, setSelectedSearchResult] = useState<SearchResultItem | null>(null)
  const search = useTomTomSearch()
  const traffic = useTomTomTraffic(map, mode === 'realtime')
  const historical = useTomTomHistorical()

  const handleSearchSelect = (result: SearchResultItem) => {
    setSelectedSearchResult(result)
    search.selectResult(result)
  }

  return (
    <main className="app-shell">
      <Sidebar
        title={APP_TITLE}
        hasTomTomApiKey={hasTomTomApiKey}
        hasTomTomHistoricalApiKey={hasTomTomHistoricalApiKey}
        mode={mode}
        onModeChange={setMode}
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
        {mode === 'realtime' ? (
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
        ) : (
          <>
            <HistoricalTrafficPanel
              apiKeyAvailable={hasTomTomHistoricalApiKey}
              currentBounds={currentBounds}
              jobPhase={historical.jobPhase}
              jobState={historical.jobState}
              jobId={historical.jobId}
              statusMessage={historical.statusMessage}
              error={historical.error}
              limitation={historical.limitation}
              metric={historical.metric}
              downloadLinks={historical.downloadLinks}
              selectedSegment={historical.selectedSegment}
              onMetricChange={historical.setMetric}
              onSubmit={historical.runAreaAnalysis}
              onClear={historical.clearHistoricalState}
            />
            <HistoricalLegend metric={historical.metric} />
          </>
        )}
      </Sidebar>
      <section className="map-section" aria-label="Mapa interactivo">
        <MapView
          mode={mode}
          flowVisible={mode === 'realtime' && traffic.layerVisibility.flow}
          incidentsVisible={mode === 'realtime' && traffic.layerVisibility.incidents}
          incidentsData={traffic.incidents}
          historicalData={historical.geoJson}
          historicalMetric={historical.metric}
          lastClickedPoint={mode === 'realtime' ? traffic.lastClickedPoint : null}
          selectedSearchResult={selectedSearchResult}
          onIncidentSelect={traffic.setSelectedIncident}
          onHistoricalFeatureSelect={historical.setSelectedSegment}
          onMapClick={traffic.fetchSegmentForPoint}
          onMapReady={setMap}
          onViewportBoundsChange={setCurrentBounds}
        />
      </section>
    </main>
  )
}

export default App
