export interface MapPoint {
  lng: number
  lat: number
}

export interface MapViewState extends MapPoint {
  zoom: number
}

export interface MapBounds {
  west: number
  south: number
  east: number
  north: number
}
