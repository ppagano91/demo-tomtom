# TomTom Traffic MVP

MVP web construido con React + Vite + TypeScript + MapLibre GL JS para visualizar datos de TomTom sobre CABA.

## Requisitos

- Node.js 20+
- Una API key de TomTom con acceso a Search API y Traffic API

## Instalacion

```bash
npm install
```

## Configuracion

1. Crear un archivo `.env` a partir de `.env.example`
2. Completar la API key:

```env
VITE_TOMTOM_API_KEY=tu_api_key
VITE_APP_TITLE=TomTom Traffic MVP
```

## Ejecutar en desarrollo

```bash
npm run dev
```

La app queda disponible en la URL que muestre Vite, normalmente [http://localhost:5173](http://localhost:5173).

## Build de produccion

```bash
npm run build
```

## Funcionalidades del MVP

- Mapa interactivo centrado en CABA con MapLibre
- Controles de zoom, escala y reset a la vista inicial
- Capa de Traffic Flow de TomTom como raster overlay visible/ocultable
- Leyenda simple de trafico
- Capa de incidentes de TomTom cargada por bbox con toggle persistido en `localStorage`
- Popup al seleccionar un incidente
- Consulta de `Flow Segment Data` al hacer click en el mapa
- Busqueda de direcciones con TomTom Geocoding
- Marcador y popup del resultado de busqueda
- Marcador del ultimo punto clickeado
- Panel lateral responsive con buscador, toggles y detalles

## Como probar

### Flow

1. Verifica que `Traffic Flow` este activo.
2. Navega por CABA y observa el overlay de color sobre las calles.
3. Apaga y prende la capa desde el panel lateral para validar el toggle.

### Incidentes

1. Verifica que `Traffic Incidents` este activo.
2. Hace zoom o desplaza el mapa para disparar la carga de incidentes del bbox visible.
3. Hace click sobre un incidente para abrir el popup y ver los detalles en el panel lateral.

### Busqueda

1. Escribe una direccion de CABA, por ejemplo `Av. Corrientes 1234`.
2. Presiona `Buscar`.
3. Selecciona un resultado para centrar el mapa, ajustar la vista y ver el marcador.

### Click de consulta

1. Hace click sobre cualquier calle del mapa.
2. Espera la respuesta del endpoint `Flow Segment Data`.
3. Revisa en el panel lateral `currentSpeed`, `freeFlowSpeed`, tiempos de viaje, confianza y `roadClosure`.

## Arquitectura

```text
src/
  components/
    InfoPanel/
    LayerToggle/
    Map/
    SearchBox/
    Sidebar/
  hooks/
    useMap.ts
    useTomTomSearch.ts
    useTomTomTraffic.ts
  services/
    tomtomConfig.ts
    tomtomSearch.ts
    tomtomTraffic.ts
  types/
    map.ts
    tomtom.ts
  utils/
    formatters.ts
    mapHelpers.ts
  App.tsx
```

## Supuestos tecnicos

- El mapa base usa tiles raster de OpenStreetMap para mantener el MVP simple y evitar acoplarlo al SDK web deprecated de TomTom.
- La capa de `Traffic Flow` usa TomTom Raster Flow Tiles (`relative0`) montada como fuente raster de MapLibre.
- Los incidentes se resuelven con `Incident Details` por bounding box y se renderizan como GeoJSON en MapLibre, en vez de consumir vector incident tiles.
- La busqueda de direcciones usa el endpoint `Geocode` de TomTom con sesgo geografico hacia CABA.

## Posibles siguientes pasos

- Agregar polling configurable para refrescar flow e incidentes en tiempo real
- Incorporar clustering o estilos mas ricos para incidentes
- Mostrar la geometria del segmento consultado por click
- Agregar tests de UI y mocks de API
