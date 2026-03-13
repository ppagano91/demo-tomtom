import type { MapPoint } from '../../types/map'
import type {
  SearchResultItem,
  TrafficFlowSegment,
  TrafficIncidentFeature,
} from '../../types/tomtom'
import {
  formatConfidence,
  formatMeters,
  formatRoadClosure,
  formatSeconds,
  formatSpeed,
  getIncidentSeverityLabel,
  getIncidentTypeLabel,
} from '../../utils/formatters'

interface InfoPanelProps {
  incidentsLoading: boolean
  incidentsError: string | null
  segmentLoading: boolean
  segmentError: string | null
  selectedIncident: TrafficIncidentFeature | null
  segmentData: TrafficFlowSegment | null
  lastClickedPoint: MapPoint | null
  selectedSearchResult: SearchResultItem | null
}

function CoordinateRow({ point }: { point: MapPoint }) {
  return (
    <p className="muted-text">
      {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
    </p>
  )
}

export function InfoPanel({
  incidentsLoading,
  incidentsError,
  segmentLoading,
  segmentError,
  selectedIncident,
  segmentData,
  lastClickedPoint,
  selectedSearchResult,
}: InfoPanelProps) {
  return (
    <section className="sidebar-card">
      <div className="card-heading">
        <h2>Detalles</h2>
        <p>Resumen del ultimo punto consultado y del incidente activo.</p>
      </div>

      {selectedSearchResult ? (
        <div className="info-group">
          <h3>Ultima busqueda</h3>
          <p>{selectedSearchResult.label}</p>
          <CoordinateRow point={selectedSearchResult.position} />
        </div>
      ) : null}

      <div className="info-group">
        <h3>Click de trafico</h3>
        {lastClickedPoint ? <CoordinateRow point={lastClickedPoint} /> : <p>Hace click en una calle.</p>}
        {segmentLoading ? <p className="status-message">Consultando Flow Segment Data...</p> : null}
        {segmentError ? <p className="status-message status-message--error">{segmentError}</p> : null}
        {segmentData ? (
          <dl className="info-grid">
            <div>
              <dt>currentSpeed</dt>
              <dd>{formatSpeed(segmentData.currentSpeed)}</dd>
            </div>
            <div>
              <dt>freeFlowSpeed</dt>
              <dd>{formatSpeed(segmentData.freeFlowSpeed)}</dd>
            </div>
            <div>
              <dt>currentTravelTime</dt>
              <dd>{formatSeconds(segmentData.currentTravelTime)}</dd>
            </div>
            <div>
              <dt>freeFlowTravelTime</dt>
              <dd>{formatSeconds(segmentData.freeFlowTravelTime)}</dd>
            </div>
            <div>
              <dt>confidence</dt>
              <dd>{formatConfidence(segmentData.confidence)}</dd>
            </div>
            <div>
              <dt>roadClosure</dt>
              <dd>{formatRoadClosure(segmentData.roadClosure)}</dd>
            </div>
          </dl>
        ) : null}
      </div>

      <div className="info-group">
        <h3>Incidente seleccionado</h3>
        {incidentsLoading ? <p className="status-message">Actualizando incidentes...</p> : null}
        {incidentsError ? <p className="status-message status-message--error">{incidentsError}</p> : null}
        {selectedIncident ? (
          <dl className="info-grid">
            <div>
              <dt>Tipo</dt>
              <dd>{getIncidentTypeLabel(selectedIncident)}</dd>
            </div>
            <div>
              <dt>Severidad</dt>
              <dd>{getIncidentSeverityLabel(selectedIncident)}</dd>
            </div>
            <div>
              <dt>Descripcion</dt>
              <dd>{selectedIncident.properties.events?.[0]?.description || 'Sin descripcion'}</dd>
            </div>
            <div>
              <dt>Longitud</dt>
              <dd>{formatMeters(selectedIncident.properties.length)}</dd>
            </div>
            <div>
              <dt>Demora</dt>
              <dd>{formatSeconds(selectedIncident.properties.delay)}</dd>
            </div>
            <div>
              <dt>Tramo</dt>
              <dd>
                {selectedIncident.properties.from || 'N/D'} - {selectedIncident.properties.to || 'N/D'}
              </dd>
            </div>
          </dl>
        ) : (
          <p>Selecciona un incidente del mapa para ver mas informacion.</p>
        )}
      </div>
    </section>
  )
}
