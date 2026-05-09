import type { SearchResultItem, TrafficFlowSegment, TrafficIncidentFeature } from '../types/tomtom'
import type {
  HistoricalSegmentProperties,
  HistoricalVisualizationMetric,
} from '../types/tomtomHistorical'

const incidentCategoryLabels: Record<number, string> = {
  1: 'Accidente',
  2: 'Niebla',
  3: 'Viento',
  4: 'Lluvia',
  5: 'Hielo',
  6: 'Congestión',
  7: 'Vehículo detenido',
  8: 'Corte de calle',
  9: 'Obras',
  10: 'Peligro',
  11: 'Carril cerrado',
}

export function formatSpeed(value?: number) {
  if (typeof value !== 'number') {
    return 'Sin dato'
  }

  return `${value} km/h`
}

export function formatCount(value?: number) {
  if (typeof value !== 'number') {
    return 'Sin dato'
  }

  return value.toLocaleString('es-AR')
}

export function formatSeconds(value?: number) {
  if (typeof value !== 'number') {
    return 'Sin dato'
  }

  const minutes = Math.floor(value / 60)
  const seconds = value % 60

  if (minutes === 0) {
    return `${seconds}s`
  }

  return `${minutes}m ${seconds}s`
}

export function formatMeters(value?: number) {
  if (typeof value !== 'number') {
    return 'Sin dato'
  }

  return `${Math.round(value)} m`
}

export function formatConfidence(value?: number) {
  if (typeof value !== 'number') {
    return 'Sin dato'
  }

  return `${Math.round(value * 100)}%`
}

export function formatRatio(value?: number) {
  if (typeof value !== 'number') {
    return 'Sin dato'
  }

  return `${value.toFixed(2)}x`
}

export function formatRoadClosure(value?: boolean) {
  if (typeof value !== 'boolean') {
    return 'Sin dato'
  }

  return value ? 'Sí' : 'No'
}

export function getIncidentTypeLabel(incident: TrafficIncidentFeature) {
  const description = incident.properties.events?.[0]?.description
  if (description) {
    return description
  }

  const iconCategory = incident.properties.iconCategory
  if (typeof iconCategory === 'number') {
    return incidentCategoryLabels[iconCategory] || `Categoría ${iconCategory}`
  }

  return 'Incidente'
}

export function getIncidentSeverityLabel(incident: TrafficIncidentFeature) {
  const magnitude = incident.properties.magnitudeOfDelay

  switch (magnitude) {
    case 0:
      return 'Desconocida'
    case 1:
      return 'Baja'
    case 2:
      return 'Media'
    case 3:
      return 'Alta'
    case 4:
      return 'Muy alta'
    default:
      return 'Sin dato'
  }
}

export function formatSearchResult(result: SearchResultItem) {
  return result.label
}

export function buildIncidentPopupText(incident: TrafficIncidentFeature) {
  return [
    `Tipo: ${getIncidentTypeLabel(incident)}`,
    `Severidad: ${getIncidentSeverityLabel(incident)}`,
    `Tramo: ${incident.properties.from || 'N/D'} -> ${incident.properties.to || 'N/D'}`,
    `Demora: ${formatSeconds(incident.properties.delay)}`,
  ]
}

export function buildFlowSummaryLines(segmentData: TrafficFlowSegment) {
  return [
    `Velocidad actual: ${formatSpeed(segmentData.currentSpeed)}`,
    `Velocidad libre: ${formatSpeed(segmentData.freeFlowSpeed)}`,
    `Tiempo actual: ${formatSeconds(segmentData.currentTravelTime)}`,
    `Tiempo libre: ${formatSeconds(segmentData.freeFlowTravelTime)}`,
    `Confianza: ${formatConfidence(segmentData.confidence)}`,
    `Corte de calle: ${formatRoadClosure(segmentData.roadClosure)}`,
  ]
}

export function getHistoricalMetricLabel(metric: HistoricalVisualizationMetric) {
  switch (metric) {
    case 'averageSpeed':
      return 'Velocidad promedio'
    case 'averageTravelTime':
      return 'Tiempo de viaje'
    case 'sampleSize':
      return 'Sample size'
    case 'travelTimeRatio':
      return 'Congestion relativa'
    default:
      return metric
  }
}

export function formatHistoricalMetricValue(
  metric: HistoricalVisualizationMetric,
  properties: HistoricalSegmentProperties,
) {
  switch (metric) {
    case 'averageSpeed':
      return formatSpeed(properties.averageSpeed)
    case 'averageTravelTime':
      return formatSeconds(properties.averageTravelTime)
    case 'sampleSize':
      return formatCount(properties.sampleSize)
    case 'travelTimeRatio':
      return formatRatio(properties.travelTimeRatio)
    default:
      return 'Sin dato'
  }
}

export function buildHistoricalPopupText(properties: HistoricalSegmentProperties) {
  return [
    `Calle: ${properties.streetName || 'Sin nombre'}`,
    `Velocidad promedio: ${formatSpeed(properties.averageSpeed)}`,
    `Tiempo de viaje: ${formatSeconds(properties.averageTravelTime)}`,
    `Sample size: ${formatCount(properties.sampleSize)}`,
    `Congestion relativa: ${formatRatio(properties.travelTimeRatio)}`,
  ]
}
