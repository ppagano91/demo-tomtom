import type { ReactNode } from 'react'
import { LayerToggle } from '../LayerToggle/LayerToggle'
import type { TrafficMode } from '../../types/tomtomHistorical'
import './Sidebar.css'

interface SidebarProps {
  title: string
  hasTomTomApiKey: boolean
  hasTomTomHistoricalApiKey: boolean
  mode: TrafficMode
  onModeChange: (mode: TrafficMode) => void
  flowVisible: boolean
  incidentsVisible: boolean
  onFlowToggle: () => void
  onIncidentsToggle: () => void
  children: ReactNode
}

export function Sidebar({
  title,
  hasTomTomApiKey,
  hasTomTomHistoricalApiKey,
  mode,
  onModeChange,
  flowVisible,
  incidentsVisible,
  onFlowToggle,
  onIncidentsToggle,
  children,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <header className="sidebar-header">
        <p className="eyebrow">React + Vite + TypeScript + MapLibre</p>
        <h1>{title}</h1>
        <p className="sidebar-copy">
          MVP para visualizar trafico, incidentes y busqueda de direcciones sobre CABA.
        </p>
      </header>

      <section className="sidebar-card">
        <div className="card-heading">
          <h2>Modo</h2>
          <p>Separacion explicita entre trafico en tiempo real e historico.</p>
        </div>
        <div className="segmented-control" role="tablist" aria-label="Selector de modo">
          <button
            type="button"
            className={mode === 'realtime' ? 'segmented-control__button is-active' : 'segmented-control__button'}
            onClick={() => onModeChange('realtime')}
          >
            Real-time
          </button>
          <button
            type="button"
            className={mode === 'historical' ? 'segmented-control__button is-active' : 'segmented-control__button'}
            onClick={() => onModeChange('historical')}
          >
            Historico
          </button>
        </div>
      </section>

      {!hasTomTomApiKey && mode === 'realtime' ? (
        <div className="status-message status-message--warning">
          Falta `VITE_TOMTOM_API_KEY`. El mapa base carga igual, pero Flow, incidentes y busqueda
          requieren la API key.
        </div>
      ) : null}

      {!hasTomTomHistoricalApiKey && mode === 'historical' ? (
        <div className="status-message status-message--warning">
          Falta `VITE_TOMTOM_TRAFFIC_STATS_API_KEY`. El modo historico usa Traffic Stats API y
          puede requerir una key distinta a la de tiempo real.
        </div>
      ) : null}

      <section className="sidebar-card">
        <div className="card-heading">
          <h2>{mode === 'realtime' ? 'Capas' : 'Contexto del modo'}</h2>
          <p>
            {mode === 'realtime'
              ? 'Visibilidad persistida en localStorage.'
              : 'En historico se suspenden las consultas real-time y se renderiza la capa de Area Analysis.'}
          </p>
        </div>
        {mode === 'realtime' ? (
          <>
            <div className="layer-toggle-group">
              <LayerToggle label="Traffic Flow" checked={flowVisible} onChange={onFlowToggle} />
              <LayerToggle
                label="Traffic Incidents"
                checked={incidentsVisible}
                onChange={onIncidentsToggle}
              />
            </div>
            <div className="traffic-legend" aria-label="Leyenda de trafico">
              <span>
                <i className="legend-swatch legend-swatch--fluid" />
                Fluido
              </span>
              <span>
                <i className="legend-swatch legend-swatch--medium" />
                Medio
              </span>
              <span>
                <i className="legend-swatch legend-swatch--heavy" />
                Congestionado
              </span>
            </div>
          </>
        ) : (
          <p className="muted-text">
            Para MVP, el area se toma por `bbox` actual o pegando un `Polygon/MultiPolygon` GeoJSON.
          </p>
        )}
      </section>

      {children}
    </aside>
  )
}
