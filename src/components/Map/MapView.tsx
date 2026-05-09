import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl, { type ExpressionSpecification, type GeoJSONSource } from 'maplibre-gl'
import { useMap } from '../../hooks/useMap'
import {
  FLOW_LAYER_ID,
  FLOW_SOURCE_ID,
  HISTORICAL_LAYER_ID,
  HISTORICAL_SOURCE_ID,
  INCIDENTS_LINE_LAYER_ID,
  INCIDENTS_POINT_LAYER_ID,
  INCIDENTS_SOURCE_ID,
} from '../../services/tomtomConfig'
import { buildFlowTilesUrl } from '../../services/tomtomTraffic'
import type { MapBounds, MapPoint } from '../../types/map'
import type {
  HistoricalSegmentFeature,
  HistoricalSegmentFeatureCollection,
  HistoricalVisualizationMetric,
  TrafficMode,
} from '../../types/tomtomHistorical'
import type {
  SearchResultItem,
  TrafficIncidentFeature,
  TrafficIncidentFeatureCollection,
} from '../../types/tomtom'
import { buildHistoricalPopupText, buildIncidentPopupText } from '../../utils/formatters'
import { featureCenter, mapLibreBoundsToTomTomBounds, toMapCenter } from '../../utils/mapHelpers'
import './MapView.css'

interface MapViewProps {
  mode: TrafficMode
  flowVisible: boolean
  incidentsVisible: boolean
  incidentsData: TrafficIncidentFeatureCollection
  historicalData: HistoricalSegmentFeatureCollection
  historicalMetric: HistoricalVisualizationMetric
  lastClickedPoint: MapPoint | null
  selectedSearchResult: SearchResultItem | null
  onIncidentSelect: (incident: TrafficIncidentFeature) => void
  onHistoricalFeatureSelect: (feature: HistoricalSegmentFeature | null) => void
  onMapClick: (point: MapPoint, zoom: number) => void
  onMapReady: (map: maplibregl.Map | null) => void
  onViewportBoundsChange: (bounds: MapBounds) => void
}

const EMPTY_INCIDENTS: TrafficIncidentFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
}

const EMPTY_HISTORICAL: HistoricalSegmentFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
}

function createPopupContent(lines: string[]) {
  const container = document.createElement('div')
  container.className = 'map-popup-content'

  lines.forEach((line) => {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    container.appendChild(paragraph)
  })

  return container
}

function getHistoricalFeatureCenter(feature: HistoricalSegmentFeature): [number, number] {
  const coordinates = feature.geometry.coordinates
  const middlePoint = coordinates[Math.floor(coordinates.length / 2)]
  return middlePoint as [number, number]
}

function getHistoricalColorExpression(metric: HistoricalVisualizationMetric) {
  switch (metric) {
    case 'averageSpeed':
      return [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'averageSpeed'], 0],
        0,
        '#991b1b',
        15,
        '#dc2626',
        30,
        '#f59e0b',
        50,
        '#84cc16',
        80,
        '#16a34a',
      ]
    case 'averageTravelTime':
      return [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'averageTravelTime'], 0],
        0,
        '#16a34a',
        60,
        '#84cc16',
        180,
        '#f59e0b',
        300,
        '#dc2626',
        600,
        '#991b1b',
      ]
    case 'sampleSize':
      return [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'sampleSize'], 0],
        0,
        '#cbd5e1',
        10,
        '#93c5fd',
        50,
        '#3b82f6',
        200,
        '#1d4ed8',
      ]
    case 'travelTimeRatio':
      return [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'travelTimeRatio'], 1],
        1,
        '#16a34a',
        1.2,
        '#84cc16',
        1.5,
        '#f59e0b',
        2,
        '#dc2626',
        3,
        '#991b1b',
      ]
    default:
      return '#2563eb'
  }
}

function getHistoricalWidthExpression() {
  return [
    'interpolate',
    ['linear'],
    ['coalesce', ['get', 'normalizedSampleSize'], 0],
    0,
    2,
    0.25,
    3,
    0.5,
    4,
    1,
    6,
  ]
}

function asExpression(value: string | unknown[]) {
  return value as ExpressionSpecification
}

export function MapView({
  mode,
  flowVisible,
  incidentsVisible,
  incidentsData,
  historicalData,
  historicalMetric,
  lastClickedPoint,
  selectedSearchResult,
  onIncidentSelect,
  onHistoricalFeatureSelect,
  onMapClick,
  onMapReady,
  onViewportBoundsChange,
}: MapViewProps) {
  const { containerRef, map } = useMap()
  const [layersReady, setLayersReady] = useState(false)
  const popupRef = useRef<maplibregl.Popup | null>(null)
  const searchMarkerRef = useRef<maplibregl.Marker | null>(null)
  const clickMarkerRef = useRef<maplibregl.Marker | null>(null)

  const incidentsById = useMemo(
    () => new Map(incidentsData.features.map((feature) => [feature.properties.id, feature])),
    [incidentsData],
  )
  const historicalById = useMemo(
    () =>
      new Map(
        historicalData.features.map((feature) => [
          String(feature.id ?? feature.properties.segmentId),
          feature,
        ]),
      ),
    [historicalData],
  )

  useEffect(() => {
    onMapReady(map)
  }, [map, onMapReady])

  useEffect(() => {
    if (!map) {
      return
    }

    const publishBounds = () => {
      onViewportBoundsChange(mapLibreBoundsToTomTomBounds(map.getBounds()))
    }

    publishBounds()
    map.on('moveend', publishBounds)

    return () => {
      map.off('moveend', publishBounds)
    }
  }, [map, onViewportBoundsChange])

  useEffect(() => {
    if (!map) {
      return
    }

    const ensureLayers = () => {
      if (!map.getSource(INCIDENTS_SOURCE_ID)) {
        map.addSource(INCIDENTS_SOURCE_ID, {
          type: 'geojson',
          data: EMPTY_INCIDENTS,
        })
      }

      if (!map.getLayer(INCIDENTS_LINE_LAYER_ID)) {
        map.addLayer({
          id: INCIDENTS_LINE_LAYER_ID,
          type: 'line',
          source: INCIDENTS_SOURCE_ID,
          filter: ['==', ['geometry-type'], 'LineString'],
          paint: {
            'line-color': [
              'match',
              ['get', 'iconCategory'],
              8,
              '#b91c1c',
              9,
              '#ea580c',
              6,
              '#f59e0b',
              '#2563eb',
            ],
            'line-width': 4,
            'line-opacity': 0.9,
          },
        })
      }

      if (!map.getLayer(INCIDENTS_POINT_LAYER_ID)) {
        map.addLayer({
          id: INCIDENTS_POINT_LAYER_ID,
          type: 'circle',
          source: INCIDENTS_SOURCE_ID,
          filter: ['==', ['geometry-type'], 'Point'],
          paint: {
            'circle-radius': 6,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#fff',
            'circle-color': [
              'match',
              ['get', 'iconCategory'],
              8,
              '#b91c1c',
              9,
              '#ea580c',
              6,
              '#f59e0b',
              '#2563eb',
            ],
          },
        })
      }

      const flowTilesUrl = buildFlowTilesUrl()
      if (flowTilesUrl && !map.getSource(FLOW_SOURCE_ID)) {
        map.addSource(FLOW_SOURCE_ID, {
          type: 'raster',
          tiles: [flowTilesUrl],
          tileSize: 256,
        })
      }

      if (flowTilesUrl && !map.getLayer(FLOW_LAYER_ID)) {
        map.addLayer({
          id: FLOW_LAYER_ID,
          type: 'raster',
          source: FLOW_SOURCE_ID,
          paint: {
            'raster-opacity': 0.82,
          },
        })
      }

      if (!map.getSource(HISTORICAL_SOURCE_ID)) {
        map.addSource(HISTORICAL_SOURCE_ID, {
          type: 'geojson',
          data: EMPTY_HISTORICAL,
        })
      }

      if (!map.getLayer(HISTORICAL_LAYER_ID)) {
        map.addLayer({
          id: HISTORICAL_LAYER_ID,
          type: 'line',
          source: HISTORICAL_SOURCE_ID,
          paint: {
            'line-color': asExpression(getHistoricalColorExpression(historicalMetric)),
            'line-width': asExpression(getHistoricalWidthExpression()),
            'line-opacity': 0.9,
          },
        })
      }

      setLayersReady(true)
    }

    if (map.isStyleLoaded()) {
      ensureLayers()
      return
    }

    map.once('load', ensureLayers)

    return () => {
      map.off('load', ensureLayers)
    }
  }, [historicalMetric, map])

  useEffect(() => {
    if (!map || !layersReady) {
      return
    }

    const incidentsSource = map.getSource(INCIDENTS_SOURCE_ID) as GeoJSONSource | undefined
    incidentsSource?.setData(incidentsData)

    const historicalSource = map.getSource(HISTORICAL_SOURCE_ID) as GeoJSONSource | undefined
    historicalSource?.setData(historicalData)
  }, [historicalData, incidentsData, layersReady, map])

  useEffect(() => {
    if (!map || !layersReady || !map.getLayer(HISTORICAL_LAYER_ID)) {
      return
    }

    map.setPaintProperty(
      HISTORICAL_LAYER_ID,
      'line-color',
      asExpression(getHistoricalColorExpression(historicalMetric)),
    )
    map.setPaintProperty(
      HISTORICAL_LAYER_ID,
      'line-width',
      asExpression(getHistoricalWidthExpression()),
    )
  }, [historicalMetric, layersReady, map])

  useEffect(() => {
    if (!map || !layersReady) {
      return
    }

    if (map.getLayer(FLOW_LAYER_ID)) {
      map.setLayoutProperty(FLOW_LAYER_ID, 'visibility', flowVisible ? 'visible' : 'none')
    }

    if (map.getLayer(INCIDENTS_LINE_LAYER_ID)) {
      map.setLayoutProperty(
        INCIDENTS_LINE_LAYER_ID,
        'visibility',
        incidentsVisible ? 'visible' : 'none',
      )
    }

    if (map.getLayer(INCIDENTS_POINT_LAYER_ID)) {
      map.setLayoutProperty(
        INCIDENTS_POINT_LAYER_ID,
        'visibility',
        incidentsVisible ? 'visible' : 'none',
      )
    }

    if (map.getLayer(HISTORICAL_LAYER_ID)) {
      map.setLayoutProperty(
        HISTORICAL_LAYER_ID,
        'visibility',
        mode === 'historical' ? 'visible' : 'none',
      )
    }
  }, [flowVisible, incidentsVisible, layersReady, map, mode])

  useEffect(() => {
    popupRef.current?.remove()
  }, [mode])

  useEffect(() => {
    if (!map || !layersReady) {
      return
    }

    const handlePointerEnter = () => {
      map.getCanvas().style.cursor = 'pointer'
    }

    const handlePointerLeave = () => {
      map.getCanvas().style.cursor = ''
    }

    const handleMapClick = (event: maplibregl.MapMouseEvent) => {
      if (mode === 'historical') {
        const renderedFeatures = map.queryRenderedFeatures(event.point, {
          layers: [HISTORICAL_LAYER_ID],
        })
        const featureId = renderedFeatures[0]?.id ?? renderedFeatures[0]?.properties?.segmentId
        if (featureId) {
          const historicalFeature = historicalById.get(String(featureId))
          if (historicalFeature) {
            onHistoricalFeatureSelect(historicalFeature)
            const popup = popupRef.current ?? new maplibregl.Popup({ offset: 16 })
            popup
              .setLngLat(getHistoricalFeatureCenter(historicalFeature))
              .setDOMContent(createPopupContent(buildHistoricalPopupText(historicalFeature.properties)))
              .addTo(map)
            popupRef.current = popup
            return
          }
        }

        popupRef.current?.remove()
        onHistoricalFeatureSelect(null)
        return
      }

      if (incidentsVisible) {
        const renderedFeatures = map.queryRenderedFeatures(event.point, {
          layers: [INCIDENTS_LINE_LAYER_ID, INCIDENTS_POINT_LAYER_ID],
        })
        const incidentId = renderedFeatures[0]?.properties?.id
        if (incidentId) {
          const incident = incidentsById.get(String(incidentId))
          if (incident) {
            onIncidentSelect(incident)
            const popup = popupRef.current ?? new maplibregl.Popup({ offset: 16 })
            popup
              .setLngLat(featureCenter(incident))
              .setDOMContent(createPopupContent(buildIncidentPopupText(incident)))
              .addTo(map)
            popupRef.current = popup
            return
          }
        }
      }

      onMapClick(
        {
          lat: event.lngLat.lat,
          lng: event.lngLat.lng,
        },
        map.getZoom(),
      )
    }

    map.on('mouseenter', INCIDENTS_LINE_LAYER_ID, handlePointerEnter)
    map.on('mouseenter', INCIDENTS_POINT_LAYER_ID, handlePointerEnter)
    map.on('mouseenter', HISTORICAL_LAYER_ID, handlePointerEnter)
    map.on('mouseleave', INCIDENTS_LINE_LAYER_ID, handlePointerLeave)
    map.on('mouseleave', INCIDENTS_POINT_LAYER_ID, handlePointerLeave)
    map.on('mouseleave', HISTORICAL_LAYER_ID, handlePointerLeave)
    map.on('click', handleMapClick)

    return () => {
      map.off('mouseenter', INCIDENTS_LINE_LAYER_ID, handlePointerEnter)
      map.off('mouseenter', INCIDENTS_POINT_LAYER_ID, handlePointerEnter)
      map.off('mouseenter', HISTORICAL_LAYER_ID, handlePointerEnter)
      map.off('mouseleave', INCIDENTS_LINE_LAYER_ID, handlePointerLeave)
      map.off('mouseleave', INCIDENTS_POINT_LAYER_ID, handlePointerLeave)
      map.off('mouseleave', HISTORICAL_LAYER_ID, handlePointerLeave)
      map.off('click', handleMapClick)
    }
  }, [
    historicalById,
    incidentsById,
    incidentsVisible,
    layersReady,
    map,
    mode,
    onHistoricalFeatureSelect,
    onIncidentSelect,
    onMapClick,
  ])

  useEffect(() => {
    if (!map) {
      return
    }

    if (!selectedSearchResult) {
      searchMarkerRef.current?.remove()
      searchMarkerRef.current = null
      return
    }

    const marker = searchMarkerRef.current ?? new maplibregl.Marker({ color: '#10b981' })
    const popup = new maplibregl.Popup({ offset: 12 }).setText(selectedSearchResult.label)
    marker.setLngLat(toMapCenter(selectedSearchResult.position)).setPopup(popup).addTo(map)
    if (!popup.isOpen()) {
      marker.togglePopup()
    }
    searchMarkerRef.current = marker

    if (selectedSearchResult.bounds) {
      map.fitBounds(
        [
          [selectedSearchResult.bounds.west, selectedSearchResult.bounds.south],
          [selectedSearchResult.bounds.east, selectedSearchResult.bounds.north],
        ],
        {
          padding: 48,
          duration: 900,
          maxZoom: 15,
        },
      )
      return
    }

    map.flyTo({
      center: toMapCenter(selectedSearchResult.position),
      zoom: 15,
      duration: 900,
    })
  }, [map, selectedSearchResult])

  useEffect(() => {
    if (!map) {
      return
    }

    if (!lastClickedPoint) {
      clickMarkerRef.current?.remove()
      clickMarkerRef.current = null
      return
    }

    const marker = clickMarkerRef.current ?? new maplibregl.Marker({ color: '#2563eb' })
    marker.setLngLat(toMapCenter(lastClickedPoint)).addTo(map)
    clickMarkerRef.current = marker
  }, [lastClickedPoint, map])

  return <div ref={containerRef} className="map-view" />
}
