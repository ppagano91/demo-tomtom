import type { Polygon } from 'geojson'
import maplibregl from 'maplibre-gl'
import type { MapBounds, MapPoint, MapViewState } from '../types/map'
import type { TrafficIncidentFeature } from '../types/tomtom'

class ResetViewControl implements maplibregl.IControl {
  private container?: HTMLButtonElement
  private readonly onReset: () => void

  constructor(onReset: () => void) {
    this.onReset = onReset
  }

  onAdd(map: maplibregl.Map) {
    void map
    this.container = document.createElement('button')
    this.container.type = 'button'
    this.container.className = 'maplibregl-ctrl-group map-reset-control'
    this.container.textContent = 'Reset'
    this.container.title = 'Volver a la vista inicial'
    this.container.setAttribute('aria-label', 'Volver a la vista inicial')
    this.container.addEventListener('click', this.onReset)
    return this.container
  }

  onRemove() {
    this.container?.removeEventListener('click', this.onReset)
    this.container?.remove()
  }
}

export function createResetViewControl(onReset: () => void) {
  return new ResetViewControl(onReset)
}

export function easeMapToInitialView(map: maplibregl.Map, initialView: MapViewState) {
  map.easeTo({
    center: [initialView.lng, initialView.lat],
    zoom: initialView.zoom,
    duration: 900,
  })
}

export function mapLibreBoundsToTomTomBounds(bounds: maplibregl.LngLatBounds): MapBounds {
  const southWest = bounds.getSouthWest()
  const northEast = bounds.getNorthEast()

  return {
    west: southWest.lng,
    south: southWest.lat,
    east: northEast.lng,
    north: northEast.lat,
  }
}

export function boundsToPolygonGeometry(bounds: MapBounds | null): Polygon | null {
  if (!bounds) {
    return null
  }

  return {
    type: 'Polygon',
    coordinates: [
      [
        [bounds.west, bounds.south],
        [bounds.east, bounds.south],
        [bounds.east, bounds.north],
        [bounds.west, bounds.north],
        [bounds.west, bounds.south],
      ],
    ],
  }
}

export function featureCenter(feature: TrafficIncidentFeature): [number, number] {
  if (feature.geometry.type === 'Point') {
    return feature.geometry.coordinates as [number, number]
  }

  const coordinates = feature.geometry.coordinates
  const middlePoint = coordinates[Math.floor(coordinates.length / 2)]
  return middlePoint as [number, number]
}

export function toMapCenter(point: MapPoint): [number, number] {
  return [point.lng, point.lat]
}
