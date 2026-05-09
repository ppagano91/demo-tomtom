import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { TRAFFIC_LAYER_STORAGE_KEY, hasTomTomApiKey } from '../services/tomtomConfig'
import { fetchFlowSegmentData, fetchIncidentDetails } from '../services/tomtomTraffic'
import type { MapPoint } from '../types/map'
import type {
  TrafficFlowSegment,
  TrafficIncidentFeature,
  TrafficIncidentFeatureCollection,
} from '../types/tomtom'
import { mapLibreBoundsToTomTomBounds } from '../utils/mapHelpers'

interface LayerVisibilityState {
  flow: boolean
  incidents: boolean
}

const EMPTY_INCIDENTS: TrafficIncidentFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
}

function readLayerVisibility(): LayerVisibilityState {
  const fallback = { flow: true, incidents: true }

  try {
    const rawValue = window.localStorage.getItem(TRAFFIC_LAYER_STORAGE_KEY)
    if (!rawValue) {
      return fallback
    }

    const parsedValue = JSON.parse(rawValue) as Partial<LayerVisibilityState>
    return {
      flow: parsedValue.flow ?? fallback.flow,
      incidents: parsedValue.incidents ?? fallback.incidents,
    }
  } catch {
    return fallback
  }
}

export function useTomTomTraffic(map: MapLibreMap | null, enabled = true) {
  const incidentsAbortRef = useRef<AbortController | null>(null)
  const segmentAbortRef = useRef<AbortController | null>(null)
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibilityState>(readLayerVisibility)
  const [incidents, setIncidents] = useState<TrafficIncidentFeatureCollection>(EMPTY_INCIDENTS)
  const [incidentsLoading, setIncidentsLoading] = useState(false)
  const [incidentsError, setIncidentsError] = useState<string | null>(null)
  const [selectedIncident, setSelectedIncident] = useState<TrafficIncidentFeature | null>(null)
  const [segmentData, setSegmentData] = useState<TrafficFlowSegment | null>(null)
  const [segmentLoading, setSegmentLoading] = useState(false)
  const [segmentError, setSegmentError] = useState<string | null>(null)
  const [lastClickedPoint, setLastClickedPoint] = useState<MapPoint | null>(null)

  useEffect(() => {
    window.localStorage.setItem(TRAFFIC_LAYER_STORAGE_KEY, JSON.stringify(layerVisibility))
  }, [layerVisibility])

  const loadIncidents = useCallback(async () => {
    if (!enabled || !map || !layerVisibility.incidents) {
      setIncidents(EMPTY_INCIDENTS)
      setIncidentsLoading(false)
      setIncidentsError(null)
      return
    }

    if (!hasTomTomApiKey) {
      setIncidents(EMPTY_INCIDENTS)
      setIncidentsError('Configurá VITE_TOMTOM_API_KEY para cargar incidentes.')
      return
    }

    incidentsAbortRef.current?.abort()
    const controller = new AbortController()
    incidentsAbortRef.current = controller

    setIncidentsLoading(true)
    setIncidentsError(null)

    try {
      const data = await fetchIncidentDetails(
        mapLibreBoundsToTomTomBounds(map.getBounds()),
        controller.signal,
      )
      setIncidents(data)
    } catch (caughtError) {
      if ((caughtError as Error).name === 'AbortError') {
        return
      }

      console.error('TomTom incidents request failed.', caughtError)
      setIncidents(EMPTY_INCIDENTS)
      setIncidentsError((caughtError as Error).message || 'No se pudieron cargar incidentes.')
    } finally {
      setIncidentsLoading(false)
    }
  }, [enabled, layerVisibility.incidents, map])

  useEffect(() => {
    if (!map) {
      return
    }

    const handleMoveEnd = () => {
      void loadIncidents()
    }

    map.on('moveend', handleMoveEnd)
    void loadIncidents()

    return () => {
      map.off('moveend', handleMoveEnd)
    }
  }, [loadIncidents, map])

  useEffect(() => {
    if (enabled) {
      return
    }

    incidentsAbortRef.current?.abort()
    segmentAbortRef.current?.abort()
    setIncidents(EMPTY_INCIDENTS)
    setIncidentsLoading(false)
    setIncidentsError(null)
    setSelectedIncident(null)
    setSegmentData(null)
    setSegmentLoading(false)
    setSegmentError(null)
    setLastClickedPoint(null)
  }, [enabled])

  const fetchSegmentForPoint = useCallback(
    async (point: MapPoint, zoom: number) => {
      setLastClickedPoint(point)

      if (!enabled) {
        setSegmentData(null)
        setSegmentError(null)
        return
      }

      if (!hasTomTomApiKey) {
        setSegmentData(null)
        setSegmentError('Configurá VITE_TOMTOM_API_KEY para consultar tráfico por click.')
        return
      }

      segmentAbortRef.current?.abort()
      const controller = new AbortController()
      segmentAbortRef.current = controller

      setSegmentLoading(true)
      setSegmentError(null)

      try {
        const data = await fetchFlowSegmentData(point, zoom, controller.signal)
        setSegmentData(data)
      } catch (caughtError) {
        if ((caughtError as Error).name === 'AbortError') {
          return
        }

        console.error('TomTom flow segment request failed.', caughtError)
        setSegmentData(null)
        setSegmentError(
          (caughtError as Error).message || 'No se pudieron obtener detalles del segmento.',
        )
      } finally {
        setSegmentLoading(false)
      }
    },
    [enabled],
  )

  const toggleLayer = useCallback((layer: keyof LayerVisibilityState) => {
    setLayerVisibility((currentVisibility) => ({
      ...currentVisibility,
      [layer]: !currentVisibility[layer],
    }))
  }, [])

  return useMemo(
    () => ({
      layerVisibility,
      incidents,
      incidentsLoading,
      incidentsError,
      selectedIncident,
      segmentData,
      segmentLoading,
      segmentError,
      lastClickedPoint,
      toggleLayer,
      fetchSegmentForPoint,
      setSelectedIncident,
    }),
    [
      fetchSegmentForPoint,
      incidents,
      incidentsError,
      incidentsLoading,
      lastClickedPoint,
      layerVisibility,
      segmentData,
      segmentError,
      segmentLoading,
      selectedIncident,
      toggleLayer,
    ],
  )
}
