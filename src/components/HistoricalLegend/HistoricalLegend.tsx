import type { HistoricalVisualizationMetric } from '../../types/tomtomHistorical'
import { getHistoricalMetricLabel } from '../../utils/formatters'
import './HistoricalLegend.css'

interface HistoricalLegendProps {
  metric: HistoricalVisualizationMetric
}

const LEGEND_BY_METRIC: Record<
  HistoricalVisualizationMetric,
  Array<{ color: string; label: string }>
> = {
  averageSpeed: [
    { color: '#991b1b', label: 'Baja velocidad' },
    { color: '#f59e0b', label: 'Velocidad media' },
    { color: '#16a34a', label: 'Alta velocidad' },
  ],
  averageTravelTime: [
    { color: '#16a34a', label: 'Viaje corto' },
    { color: '#f59e0b', label: 'Viaje medio' },
    { color: '#991b1b', label: 'Viaje alto' },
  ],
  sampleSize: [
    { color: '#cbd5e1', label: 'Muestra baja' },
    { color: '#60a5fa', label: 'Muestra media' },
    { color: '#1d4ed8', label: 'Muestra alta' },
  ],
  travelTimeRatio: [
    { color: '#16a34a', label: 'Sin congestion' },
    { color: '#f59e0b', label: 'Congestion media' },
    { color: '#991b1b', label: 'Congestion alta' },
  ],
}

export function HistoricalLegend({ metric }: HistoricalLegendProps) {
  const items = LEGEND_BY_METRIC[metric]

  return (
    <section className="sidebar-card historical-legend-card">
      <div className="card-heading">
        <h2>Leyenda historica</h2>
        <p>Rampa activa para {getHistoricalMetricLabel(metric).toLowerCase()}.</p>
      </div>

      <div className="historical-legend-list" aria-label="Leyenda historica">
        {items.map((item) => (
          <span key={`${metric}-${item.label}`}>
            <i className="historical-legend-swatch" style={{ backgroundColor: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </section>
  )
}
