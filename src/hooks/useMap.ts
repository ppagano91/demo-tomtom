import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { BASE_MAP_STYLE, INITIAL_VIEW } from '../services/tomtomConfig'
import { createResetViewControl, easeMapToInitialView } from '../utils/mapHelpers'

export function useMap() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return
    }

    const nextMap = new maplibregl.Map({
      container: containerRef.current,
      style: BASE_MAP_STYLE,
      center: [INITIAL_VIEW.lng, INITIAL_VIEW.lat],
      zoom: INITIAL_VIEW.zoom,
    })

    nextMap.addControl(new maplibregl.NavigationControl(), 'top-right')
    nextMap.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right')
    nextMap.addControl(
      createResetViewControl(() => easeMapToInitialView(nextMap, INITIAL_VIEW)),
      'top-right',
    )

    mapRef.current = nextMap
    setMap(nextMap)

    return () => {
      mapRef.current = null
      nextMap.remove()
    }
  }, [])

  return useMemo(
    () => ({
      containerRef,
      map,
    }),
    [map],
  )
}
