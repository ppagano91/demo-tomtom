import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import type { MapBounds, MapPoint } from './map'

export interface TomTomAddress {
  freeformAddress?: string
  country?: string
  municipality?: string
  countrySubdivision?: string
}

export interface TomTomViewport {
  topLeftPoint?: {
    lat: number
    lon: number
  }
  btmRightPoint?: {
    lat: number
    lon: number
  }
}

export interface TomTomSearchResult {
  id: string
  type: string
  score: number
  address?: TomTomAddress
  position: {
    lat: number
    lon: number
  }
  viewport?: TomTomViewport
}

export interface TomTomSearchResponse {
  results: TomTomSearchResult[]
}

export interface SearchResultItem {
  id: string
  label: string
  type: string
  score: number
  position: MapPoint
  bounds?: MapBounds
  address?: TomTomAddress
}

export interface TomTomFlowSegmentApiResponse {
  flowSegmentData: {
    frc?: string
    currentSpeed: number
    freeFlowSpeed: number
    currentTravelTime: number
    freeFlowTravelTime: number
    confidence?: number
    roadClosure?: boolean
    coordinates?: {
      coordinate: Array<{
        latitude: number
        longitude: number
      }>
    }
  }
}

export interface TrafficFlowSegment {
  frc?: string
  currentSpeed: number
  freeFlowSpeed: number
  currentTravelTime: number
  freeFlowTravelTime: number
  confidence?: number
  roadClosure?: boolean
  coordinates: MapPoint[]
}

export interface TomTomIncidentEvent {
  description?: string
  code?: number
  iconCategory?: number
}

export interface TomTomIncidentAci {
  probabilityOfOccurrence?: string
  numberOfReports?: number
  lastReportTime?: string
}

export interface TomTomIncidentProperties {
  id: string
  iconCategory?: number
  magnitudeOfDelay?: number
  events?: TomTomIncidentEvent[]
  startTime?: string
  endTime?: string
  from?: string
  to?: string
  length?: number
  delay?: number
  roadNumbers?: string[]
  timeValidity?: string
  probabilityOfOccurrence?: string
  numberOfReports?: number
  lastReportTime?: string
  aci?: TomTomIncidentAci | null
}

export type TrafficIncidentGeometry = Point | LineString
export type TrafficIncidentFeature = Feature<TrafficIncidentGeometry, TomTomIncidentProperties>
export type TrafficIncidentFeatureCollection = FeatureCollection<
  TrafficIncidentGeometry,
  TomTomIncidentProperties
>

export interface TomTomIncidentDetailsResponse {
  incidents: TrafficIncidentFeature[]
}

export interface TomTomIncidentFieldTestResult {
  fields: string
  ok: boolean
  status: number
  body: string
}

export interface TomTomApiError {
  error?: string
  httpStatusCode?: number
  detailedError?: {
    code?: string
    message?: string
  }
}
