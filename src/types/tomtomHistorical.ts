import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  LineString,
  MultiPolygon,
  Polygon,
} from 'geojson'
import type { MapBounds } from './map'

export type TrafficMode = 'realtime' | 'historical'

export type HistoricalAreaSelectionMode = 'bbox' | 'polygon'

export type HistoricalVisualizationMetric =
  | 'averageSpeed'
  | 'averageTravelTime'
  | 'sampleSize'
  | 'travelTimeRatio'

export type HistoricalJobPhase = 'idle' | 'creating' | 'running' | 'success' | 'error'

export type TomTomHistoricalJobState =
  | 'NEW'
  | 'SCHEDULED'
  | 'MAPMATCHING'
  | 'MAPMATCHED'
  | 'READING_GEOBASE'
  | 'CALCULATIONS'
  | 'NEED_CONFIRMATION'
  | 'DONE'
  | 'ERROR'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED'

export type HistoricalDayCode = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'

export type TomTomTrafficStatsProbeSource = 'PASSENGER' | 'TELEMATICS' | 'ALL'
export type TomTomTrafficStatsDistanceUnit = 'KILOMETERS' | 'MILES'
export type TomTomTrafficStatsMapType = 'GENESIS' | 'ORBIS'
export type TomTomTrafficStatsAcceptMode = 'AUTO' | 'MANUAL'

export interface TomTomHistoricalTimeGroup {
  days: HistoricalDayCode[]
  times: string[]
}

export interface TomTomHistoricalTimeSet {
  name: string
  timeGroups: TomTomHistoricalTimeGroup[]
}

export interface TomTomHistoricalDateRange {
  name: string
  from: string
  to: string
  exclusions?: string[]
  excludedDaysOfWeek?: HistoricalDayCode[]
}

export interface TomTomHistoricalAreaNetwork {
  name: string
  geometry: Polygon | MultiPolygon
  timeZoneId: string
  frcs: string[]
  probeSource?: TomTomTrafficStatsProbeSource
}

export interface TomTomHistoricalAreaAnalysisRequest {
  jobName: string
  distanceUnit: TomTomTrafficStatsDistanceUnit
  network: TomTomHistoricalAreaNetwork
  dateRange: TomTomHistoricalDateRange
  timeSets: TomTomHistoricalTimeSet[]
  mapType?: TomTomTrafficStatsMapType
  mapVersion?: string
  acceptMode?: TomTomTrafficStatsAcceptMode
  averageSampleSizeThreshold?: number
}

export interface TomTomHistoricalRoutePoint {
  latitude: number
  longitude: number
}

export interface TomTomHistoricalRouteDefinition {
  name: string
  start: TomTomHistoricalRoutePoint
  end: TomTomHistoricalRoutePoint
  via?: TomTomHistoricalRoutePoint[]
  fullTraversal?: boolean
  zoneId: string
  probeSource?: TomTomTrafficStatsProbeSource
}

export interface TomTomHistoricalRouteAnalysisRequest {
  jobName: string
  distanceUnit: TomTomTrafficStatsDistanceUnit
  routes: TomTomHistoricalRouteDefinition[]
  dateRanges: TomTomHistoricalDateRange[]
  timeSets: TomTomHistoricalTimeSet[]
  mapType?: TomTomTrafficStatsMapType
  mapVersion?: string
  acceptMode?: TomTomTrafficStatsAcceptMode
  averageSampleSizeThreshold?: number
}

export interface TomTomHistoricalJobCreateResponse {
  jobId: string
  responseStatus: string
  messages?: string[]
}

export interface TomTomHistoricalJobStatusResponse {
  jobId: string
  jobState: TomTomHistoricalJobState
  responseStatus: string
  messages?: string[]
  urls?: string[]
  sampleDetailsUrl?: string
}

export type TomTomHistoricalResultFormat = 'geojson' | 'json' | 'shape' | 'zip' | 'unknown'

export interface TomTomHistoricalDownloadLink {
  url: string
  format: TomTomHistoricalResultFormat
}

export interface TomTomHistoricalResultManifest {
  jobId: string
  urls: TomTomHistoricalDownloadLink[]
  preferredUrl: string | null
  preferredFormat: TomTomHistoricalResultFormat
  supportedForRendering: boolean
}

export interface TomTomHistoricalDownloadResult {
  status: TomTomHistoricalJobStatusResponse
  manifest: TomTomHistoricalResultManifest
  payload: unknown | null
}

export interface TomTomHistoricalAreaJsonDateRange {
  '@id': number
  name: string
  from: string
  to: string
  exclusions?: string[]
  excludedDaysOfWeek?: string[]
}

export interface TomTomHistoricalAreaJsonTimeSet {
  '@id': number
  name: string
  dayToTimeRanges?: Array<{
    dayOfWeek: string
    timeRanges: string[]
  }>
}

export interface TomTomHistoricalAreaSegmentTimeResult {
  timeSet: number
  dateRange: number
  harmonicAverageSpeed?: number
  medianSpeed?: number
  averageSpeed?: number
  standardDeviationSpeed?: number
  travelTimeStandardDeviation?: number
  sampleSize?: number
  normalizedSampleSize?: number
  averageTravelTime?: number
  medianTravelTime?: number
  travelTimeRatio?: number
  speedPercentiles?: number[]
}

export interface TomTomHistoricalAreaSegmentResult {
  segmentId?: number | string
  newSegmentId?: string
  speedLimit?: number
  frc?: number
  streetName?: string
  distance?: number
  shape?: Array<[number, number]>
  segmentTimeResults?: TomTomHistoricalAreaSegmentTimeResult[]
}

export interface TomTomHistoricalAreaAnalysisJsonResult {
  jobName?: string
  creationTime?: string
  userPreference?: {
    distanceUnit?: string
  }
  dateRanges?: TomTomHistoricalAreaJsonDateRange[]
  timeSets?: TomTomHistoricalAreaJsonTimeSet[]
  network?: {
    networkName?: string
    zoneId?: string
    probeSource?: string
    mapVersions?: string
    segmentResults?: TomTomHistoricalAreaSegmentResult[]
  }
}

export type HistoricalSegmentProperties = GeoJsonProperties & {
  segmentId: string
  newSegmentId?: string
  streetName?: string
  frc?: number
  speedLimit?: number
  distance?: number
  averageSpeed?: number
  harmonicAverageSpeed?: number
  medianSpeed?: number
  averageTravelTime?: number
  medianTravelTime?: number
  travelTimeRatio?: number
  sampleSize?: number
  normalizedSampleSize?: number
  relativeCongestion?: number
  dateRangeName?: string
  timeSetName?: string
  sourceFormat: 'json' | 'geojson'
}

export type HistoricalSegmentFeature = Feature<LineString, HistoricalSegmentProperties>
export type HistoricalSegmentFeatureCollection = FeatureCollection<
  LineString,
  HistoricalSegmentProperties
>

export interface HistoricalAreaQueryInput {
  areaMode: HistoricalAreaSelectionMode
  bounds?: MapBounds
  polygon?: Polygon | MultiPolygon
  dateFrom: string
  dateTo: string
  timeFrom: string
  timeTo: string
  days: HistoricalDayCode[]
  timeZoneId: string
  metric: HistoricalVisualizationMetric
  jobName?: string
  frcs?: string[]
  probeSource?: TomTomTrafficStatsProbeSource
  distanceUnit?: TomTomTrafficStatsDistanceUnit
  mapType?: TomTomTrafficStatsMapType
  mapVersion?: string
  acceptMode?: TomTomTrafficStatsAcceptMode
  averageSampleSizeThreshold?: number
}
