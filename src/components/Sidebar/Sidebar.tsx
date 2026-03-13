import type { ReactNode } from 'react'
import { LayerToggle } from '../LayerToggle/LayerToggle'
import './Sidebar.css'

interface SidebarProps {
  title: string
  hasTomTomApiKey: boolean
  flowVisible: boolean
  incidentsVisible: boolean
  onFlowToggle: () => void
  onIncidentsToggle: () => void
  children: ReactNode
}

export function Sidebar({
  title,
  hasTomTomApiKey,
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

      {!hasTomTomApiKey ? (
        <div className="status-message status-message--warning">
          Falta `VITE_TOMTOM_API_KEY`. El mapa base carga igual, pero Flow, incidentes y busqueda
          requieren la API key.
        </div>
      ) : null}

      <section className="sidebar-card">
        <div className="card-heading">
          <h2>Capas</h2>
          <p>Visibilidad persistida en localStorage.</p>
        </div>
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
      </section>

      {children}
    </aside>
  )
}
