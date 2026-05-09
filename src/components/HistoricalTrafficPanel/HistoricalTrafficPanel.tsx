import { useMemo, useState } from 'react'
import type { MultiPolygon, Polygon } from 'geojson'
import type { MapBounds } from '../../types/map'
import type {
  HistoricalAreaQueryInput,
  HistoricalDayCode,
  HistoricalJobPhase,
  HistoricalSegmentFeature,
  HistoricalVisualizationMetric,
  TomTomHistoricalDownloadLink,
  TomTomHistoricalJobState,
} from '../../types/tomtomHistorical'
import {
  formatHistoricalMetricValue,
  formatMeters,
  getHistoricalMetricLabel,
} from '../../utils/formatters'
import { isPolygonGeometry } from '../../utils/historicalToGeoJson'
import './HistoricalTrafficPanel.css'

interface HistoricalTrafficPanelProps {
  apiKeyAvailable: boolean
  currentBounds: MapBounds | null
  jobPhase: HistoricalJobPhase
  jobState: TomTomHistoricalJobState | null
  jobId: string | null
  statusMessage: string | null
  error: string | null
  limitation: string | null
  metric: HistoricalVisualizationMetric
  downloadLinks: TomTomHistoricalDownloadLink[]
  selectedSegment: HistoricalSegmentFeature | null
  onMetricChange: (metric: HistoricalVisualizationMetric) => void
  onSubmit: (input: HistoricalAreaQueryInput) => void
  onClear: () => void
}

const DAY_OPTIONS: Array<{ value: HistoricalDayCode; label: string }> = [
  { value: 'MON', label: 'Lun' },
  { value: 'TUE', label: 'Mar' },
  { value: 'WED', label: 'Mie' },
  { value: 'THU', label: 'Jue' },
  { value: 'FRI', label: 'Vie' },
  { value: 'SAT', label: 'Sab' },
  { value: 'SUN', label: 'Dom' },
]

function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10)
}

function formatBounds(bounds: MapBounds | null) {
  if (!bounds) {
    return 'Mové el mapa para capturar un bbox.'
  }

  return `${bounds.west.toFixed(4)}, ${bounds.south.toFixed(4)}, ${bounds.east.toFixed(4)}, ${bounds.north.toFixed(4)}`
}

function parsePolygonText(rawValue: string) {
  if (!rawValue.trim()) {
    throw new Error('Pegá un GeoJSON Polygon o MultiPolygon.')
  }

  const parsedValue = JSON.parse(rawValue) as unknown

  if (isPolygonGeometry(parsedValue)) {
    return parsedValue
  }

  if (
    typeof parsedValue === 'object' &&
    parsedValue !== null &&
    'geometry' in parsedValue &&
    isPolygonGeometry((parsedValue as { geometry?: unknown }).geometry)
  ) {
    return (parsedValue as { geometry: Polygon | MultiPolygon }).geometry
  }

  throw new Error('El GeoJSON pegado no es un Polygon/MultiPolygon valido.')
}

export function HistoricalTrafficPanel({
  apiKeyAvailable,
  currentBounds,
  jobPhase,
  jobState,
  jobId,
  statusMessage,
  error,
  limitation,
  metric,
  downloadLinks,
  selectedSegment,
  onMetricChange,
  onSubmit,
  onClear,
}: HistoricalTrafficPanelProps) {
  const now = useMemo(() => new Date(), [])
  const [areaMode, setAreaMode] = useState<'bbox' | 'polygon'>('bbox')
  const [jobName, setJobName] = useState('')
  const [polygonText, setPolygonText] = useState('')
  const [dateFrom, setDateFrom] = useState(toDateInputValue(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)))
  const [dateTo, setDateTo] = useState(toDateInputValue(new Date(now.getTime() - 24 * 60 * 60 * 1000)))
  const [timeFrom, setTimeFrom] = useState('07:00')
  const [timeTo, setTimeTo] = useState('10:00')
  const [timeZoneId, setTimeZoneId] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
  const [days, setDays] = useState<HistoricalDayCode[]>(['MON', 'TUE', 'WED', 'THU', 'FRI'])
  const [formError, setFormError] = useState<string | null>(null)

  const isBusy = jobPhase === 'creating' || jobPhase === 'running'

  const handleDayToggle = (day: HistoricalDayCode) => {
    setDays((currentDays) =>
      currentDays.includes(day)
        ? currentDays.filter((currentDay) => currentDay !== day)
        : [...currentDays, day],
    )
  }

  const handleSubmit = () => {
    setFormError(null)

    if (dateFrom > dateTo) {
      setFormError('La fecha desde no puede ser mayor que la fecha hasta.')
      return
    }

    if (timeFrom >= timeTo) {
      setFormError('La franja horaria debe tener un inicio anterior al fin.')
      return
    }

    if (days.length === 0) {
      setFormError('Seleccioná al menos un dia de la semana.')
      return
    }

    try {
      const polygon = areaMode === 'polygon' ? parsePolygonText(polygonText) : undefined

      onSubmit({
        areaMode,
        bounds: currentBounds ?? undefined,
        polygon,
        dateFrom,
        dateTo,
        timeFrom,
        timeTo,
        days,
        timeZoneId,
        metric,
        jobName: jobName.trim() || undefined,
      })
    } catch (caughtError) {
      setFormError((caughtError as Error).message)
    }
  }

  return (
    <section className="sidebar-card">
      <div className="card-heading">
        <h2>Historico</h2>
        <p>MVP inicial sobre TomTom Traffic Stats Area Analysis.</p>
      </div>

      {!apiKeyAvailable ? (
        <p className="status-message status-message--warning">
          Falta `VITE_TOMTOM_TRAFFIC_STATS_API_KEY` para crear jobs historicos.
        </p>
      ) : null}

      <div className="historical-grid">
        <label className="field-group">
          <span>Nombre del job</span>
          <input value={jobName} onChange={(event) => setJobName(event.target.value)} placeholder="Opcional" />
        </label>

        <label className="field-group">
          <span>Metrica</span>
          <select
            value={metric}
            onChange={(event) => onMetricChange(event.target.value as HistoricalVisualizationMetric)}
          >
            <option value="averageSpeed">Velocidad promedio</option>
            <option value="averageTravelTime">Tiempo de viaje</option>
            <option value="sampleSize">Sample size</option>
            <option value="travelTimeRatio">Congestion relativa</option>
          </select>
        </label>
      </div>

      <div className="field-group">
        <span>Area</span>
        <div className="segmented-control" role="tablist" aria-label="Modo de area historica">
          <button
            type="button"
            className={areaMode === 'bbox' ? 'segmented-control__button is-active' : 'segmented-control__button'}
            onClick={() => setAreaMode('bbox')}
          >
            BBox actual
          </button>
          <button
            type="button"
            className={areaMode === 'polygon' ? 'segmented-control__button is-active' : 'segmented-control__button'}
            onClick={() => setAreaMode('polygon')}
          >
            Polygon GeoJSON
          </button>
        </div>
        {areaMode === 'bbox' ? (
          <p className="muted-text">{formatBounds(currentBounds)}</p>
        ) : (
          <textarea
            rows={6}
            value={polygonText}
            onChange={(event) => setPolygonText(event.target.value)}
            placeholder='{"type":"Polygon","coordinates":[[[-58.5,-34.7],[-58.3,-34.7],[-58.3,-34.5],[-58.5,-34.5],[-58.5,-34.7]]]}'
          />
        )}
      </div>

      <div className="historical-grid">
        <label className="field-group">
          <span>Fecha desde</span>
          <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </label>

        <label className="field-group">
          <span>Fecha hasta</span>
          <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </label>

        <label className="field-group">
          <span>Hora desde</span>
          <input type="time" value={timeFrom} onChange={(event) => setTimeFrom(event.target.value)} />
        </label>

        <label className="field-group">
          <span>Hora hasta</span>
          <input type="time" value={timeTo} onChange={(event) => setTimeTo(event.target.value)} />
        </label>

        <label className="field-group historical-grid__full">
          <span>Time zone</span>
          <input value={timeZoneId} onChange={(event) => setTimeZoneId(event.target.value)} />
        </label>
      </div>

      <div className="field-group">
        <span>Dias</span>
        <div className="day-selector">
          {DAY_OPTIONS.map((dayOption) => {
            const checked = days.includes(dayOption.value)

            return (
              <label key={dayOption.value} className={checked ? 'day-chip is-active' : 'day-chip'}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleDayToggle(dayOption.value)}
                />
                {dayOption.label}
              </label>
            )
          })}
        </div>
      </div>

      <div className="historical-actions">
        <button type="button" className="primary-button" disabled={!apiKeyAvailable || isBusy} onClick={handleSubmit}>
          Consultar historico
        </button>
        <button type="button" className="secondary-button" onClick={onClear}>
          Limpiar
        </button>
      </div>

      <p className="muted-text">
        Route Analysis es util para corredores/rutas puntuales, pero para pintar red historica sobre mapa el MVP prioriza Area Analysis.
      </p>

      {formError ? <p className="status-message status-message--error">{formError}</p> : null}
      {statusMessage ? <p className="status-message">{statusMessage}</p> : null}
      {jobId ? (
        <p className="muted-text">
          Job: <strong>{jobId}</strong> {jobState ? `(${jobState})` : ''}
        </p>
      ) : null}
      {error ? <p className="status-message status-message--error">{error}</p> : null}
      {limitation ? <p className="status-message status-message--warning">{limitation}</p> : null}

      {downloadLinks.length > 0 ? (
        <div className="info-group">
          <h3>Descargas</h3>
          <ul className="download-list">
            {downloadLinks.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noreferrer">
                  {link.format.toUpperCase()}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {selectedSegment ? (
        <div className="info-group">
          <h3>Segmento seleccionado</h3>
          <dl className="info-grid">
            <div>
              <dt>Calle</dt>
              <dd>{selectedSegment.properties.streetName || 'Sin nombre'}</dd>
            </div>
            <div>
              <dt>Metrica activa</dt>
              <dd>{formatHistoricalMetricValue(metric, selectedSegment.properties)}</dd>
            </div>
            <div>
              <dt>Velocidad promedio</dt>
              <dd>{formatHistoricalMetricValue('averageSpeed', selectedSegment.properties)}</dd>
            </div>
            <div>
              <dt>Tiempo de viaje</dt>
              <dd>{formatHistoricalMetricValue('averageTravelTime', selectedSegment.properties)}</dd>
            </div>
            <div>
              <dt>Sample size</dt>
              <dd>{formatHistoricalMetricValue('sampleSize', selectedSegment.properties)}</dd>
            </div>
            <div>
              <dt>Congestion relativa</dt>
              <dd>{formatHistoricalMetricValue('travelTimeRatio', selectedSegment.properties)}</dd>
            </div>
            <div>
              <dt>Distancia</dt>
              <dd>{formatMeters(selectedSegment.properties.distance)}</dd>
            </div>
            <div>
              <dt>Contexto</dt>
              <dd>
                {selectedSegment.properties.dateRangeName || 'N/D'} |{' '}
                {selectedSegment.properties.timeSetName || getHistoricalMetricLabel(metric)}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </section>
  )
}
