import type {
  FeatureCollection,
  LineString,
  MultiLineString,
  MultiPolygon,
  Polygon,
} from 'geojson'
import type {
  HistoricalSegmentFeature,
  HistoricalSegmentFeatureCollection,
  HistoricalSegmentProperties,
  TomTomHistoricalAreaAnalysisJsonResult,
  TomTomHistoricalAreaSegmentResult,
  TomTomHistoricalAreaSegmentTimeResult,
} from '../types/tomtomHistorical'

const EMPTY_HISTORICAL_GEOJSON: HistoricalSegmentFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
}

function readNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsedValue = Number(value)
    return Number.isFinite(parsedValue) ? parsedValue : undefined
  }

  return undefined
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined
}

function normalizeRelativeCongestion(segmentTimeResult: {
  travelTimeRatio?: number
  averageTravelTime?: number
}) {
  if (typeof segmentTimeResult.travelTimeRatio === 'number') {
    return Math.max(segmentTimeResult.travelTimeRatio - 1, 0)
  }

  if (typeof segmentTimeResult.averageTravelTime === 'number' && segmentTimeResult.averageTravelTime > 0) {
    return undefined
  }

  return undefined
}

function buildFeatureId(
  segmentId: string,
  dateRangeName?: string,
  timeSetName?: string,
  fallbackIndex?: number,
) {
  return [segmentId, dateRangeName, timeSetName, fallbackIndex]
    .filter((part) => part !== undefined && part !== '')
    .join(':')
}

function mapJsonSegmentToFeature(
  segment: TomTomHistoricalAreaSegmentResult,
  segmentTimeResult: TomTomHistoricalAreaSegmentTimeResult,
  dateRangeName?: string,
  timeSetName?: string,
  index = 0,
): HistoricalSegmentFeature | null {
  if (!segment.shape || segment.shape.length < 2) {
    return null
  }

  const segmentId = String(segment.newSegmentId ?? segment.segmentId ?? `segment-${index}`)
  const properties: HistoricalSegmentProperties = {
    segmentId,
    newSegmentId: segment.newSegmentId,
    streetName: segment.streetName,
    frc: segment.frc,
    speedLimit: segment.speedLimit,
    distance: segment.distance,
    averageSpeed: segmentTimeResult.averageSpeed,
    harmonicAverageSpeed: segmentTimeResult.harmonicAverageSpeed,
    medianSpeed: segmentTimeResult.medianSpeed,
    averageTravelTime: segmentTimeResult.averageTravelTime,
    medianTravelTime: segmentTimeResult.medianTravelTime,
    travelTimeRatio: segmentTimeResult.travelTimeRatio,
    sampleSize: segmentTimeResult.sampleSize,
    normalizedSampleSize: segmentTimeResult.normalizedSampleSize,
    relativeCongestion: normalizeRelativeCongestion(segmentTimeResult),
    dateRangeName,
    timeSetName,
    sourceFormat: 'json',
  }

  return {
    id: buildFeatureId(segmentId, dateRangeName, timeSetName, index),
    type: 'Feature',
    geometry: {
      type: 'LineString',
      coordinates: segment.shape,
    },
    properties,
  }
}

function transformAreaAnalysisJsonResult(
  payload: TomTomHistoricalAreaAnalysisJsonResult,
): HistoricalSegmentFeatureCollection {
  const dateRanges = payload.dateRanges ?? []
  const timeSets = payload.timeSets ?? []
  const segmentResults = payload.network?.segmentResults ?? []

  const dateRangeNames = new Map(dateRanges.map((item) => [item['@id'], item.name]))
  const timeSetNames = new Map(timeSets.map((item) => [item['@id'], item.name]))

  const features = segmentResults.flatMap((segment, segmentIndex) => {
    const segmentTimeResults = segment.segmentTimeResults ?? []
    return segmentTimeResults
      .map((segmentTimeResult, timeResultIndex) =>
        mapJsonSegmentToFeature(
          segment,
          segmentTimeResult,
          dateRangeNames.get(segmentTimeResult.dateRange),
          timeSetNames.get(segmentTimeResult.timeSet),
          segmentIndex * 1000 + timeResultIndex,
        ),
      )
      .filter((feature): feature is HistoricalSegmentFeature => feature !== null)
  })

  return {
    type: 'FeatureCollection',
    features,
  }
}

function extractLineStrings(geometry: LineString | MultiLineString) {
  if (geometry.type === 'LineString') {
    return [geometry.coordinates]
  }

  return geometry.coordinates
}

function transformGeoJsonResult(payload: FeatureCollection): HistoricalSegmentFeatureCollection {
  const features = payload.features.flatMap((feature, featureIndex) => {
    if (!feature.geometry) {
      return []
    }

    if (feature.geometry.type !== 'LineString' && feature.geometry.type !== 'MultiLineString') {
      return []
    }

    const rawProperties = (feature.properties ?? {}) as Record<string, unknown>
    const lineStrings = extractLineStrings(feature.geometry as LineString | MultiLineString)

    return lineStrings
      .filter((coordinates) => coordinates.length >= 2)
      .map((coordinates, geometryIndex) => {
        const segmentId =
          readString(rawProperties.newSegmentId) ??
          readString(rawProperties.segmentId) ??
          `geojson-segment-${featureIndex}-${geometryIndex}`

        const averageSpeed =
          readNumber(rawProperties.averageSpeed) ?? readNumber(rawProperties.harmonicAverageSpeed)
        const travelTimeRatio = readNumber(rawProperties.travelTimeRatio)
        const averageTravelTime = readNumber(rawProperties.averageTravelTime)

        const properties: HistoricalSegmentProperties = {
          segmentId,
          newSegmentId: readString(rawProperties.newSegmentId),
          streetName:
            readString(rawProperties.streetName) ??
            readString(rawProperties.street) ??
            readString(rawProperties.name),
          frc: readNumber(rawProperties.frc),
          speedLimit: readNumber(rawProperties.speedLimit),
          distance: readNumber(rawProperties.distance),
          averageSpeed,
          harmonicAverageSpeed: readNumber(rawProperties.harmonicAverageSpeed),
          medianSpeed: readNumber(rawProperties.medianSpeed),
          averageTravelTime,
          medianTravelTime: readNumber(rawProperties.medianTravelTime),
          travelTimeRatio,
          sampleSize: readNumber(rawProperties.sampleSize),
          normalizedSampleSize: readNumber(rawProperties.normalizedSampleSize),
          relativeCongestion:
            normalizeRelativeCongestion({
              travelTimeRatio,
              averageTravelTime,
            }) ?? readNumber(rawProperties.relativeCongestion),
          dateRangeName: readString(rawProperties.dateRangeName),
          timeSetName: readString(rawProperties.timeSetName),
          sourceFormat: 'geojson',
        }

        return {
          id:
            feature.id ??
            buildFeatureId(segmentId, properties.dateRangeName, properties.timeSetName, geometryIndex),
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates,
          },
          properties,
        } satisfies HistoricalSegmentFeature
      })
  })

  return {
    type: 'FeatureCollection',
    features,
  }
}

function isFeatureCollection(value: unknown): value is FeatureCollection {
  return typeof value === 'object' && value !== null && (value as { type?: string }).type === 'FeatureCollection'
}

function isAreaAnalysisJsonResult(value: unknown): value is TomTomHistoricalAreaAnalysisJsonResult {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return 'network' in value || 'dateRanges' in value || 'timeSets' in value
}

export function transformHistoricalResultToGeoJSON(
  payload: unknown,
): HistoricalSegmentFeatureCollection {
  if (!payload) {
    return EMPTY_HISTORICAL_GEOJSON
  }

  if (isFeatureCollection(payload)) {
    return transformGeoJsonResult(payload)
  }

  if (isAreaAnalysisJsonResult(payload)) {
    return transformAreaAnalysisJsonResult(payload)
  }

  throw new Error('El resultado historico no tiene un formato compatible para renderizar en el mapa.')
}

export function emptyHistoricalFeatureCollection() {
  return EMPTY_HISTORICAL_GEOJSON
}

export function isPolygonGeometry(
  value: unknown,
): value is Polygon | MultiPolygon {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const geometryType = (value as { type?: string }).type
  return geometryType === 'Polygon' || geometryType === 'MultiPolygon'
}
