import type { StyleSpecification } from "maplibre-gl";
import type { MapViewState } from "../types/map";

export const TOMTOM_API_KEY = import.meta.env.VITE_TOMTOM_API_KEY?.trim() ?? "";
const trafficStatsApiKey = import.meta.env.VITE_TOMTOM_TRAFFIC_STATS_API_KEY?.trim() ?? "";
export const APP_TITLE =
  import.meta.env.VITE_APP_TITLE?.trim() || "TomTom Traffic MVP";

export const hasTomTomApiKey = TOMTOM_API_KEY.length > 0;
export const TOMTOM_TRAFFIC_STATS_API_KEY = trafficStatsApiKey || TOMTOM_API_KEY;
export const hasTomTomHistoricalApiKey = TOMTOM_TRAFFIC_STATS_API_KEY.length > 0;
export const TOMTOM_TRAFFIC_STATS_BASE_URL =
  import.meta.env.VITE_TOMTOM_TRAFFIC_STATS_BASE_URL?.trim() || "https://api.tomtom.com";
export const TOMTOM_TRAFFIC_STATS_POLL_INTERVAL_MS = Number(
  import.meta.env.VITE_TOMTOM_TRAFFIC_STATS_POLL_INTERVAL_MS ?? "5000",
);
export const TOMTOM_TRAFFIC_STATS_POLL_TIMEOUT_MS = Number(
  import.meta.env.VITE_TOMTOM_TRAFFIC_STATS_POLL_TIMEOUT_MS ?? "120000",
);

export const INITIAL_VIEW: MapViewState = {
  lng: -58.3816,
  lat: -34.6037,
  zoom: 11.5,
};

export const CABA_SEARCH_RADIUS_METERS = 50_000;
export const SEARCH_RESULT_LIMIT = 5;
export const TRAFFIC_LAYER_STORAGE_KEY = "tomtom-traffic-mvp-layer-visibility";

export const FLOW_LAYER_ID = "tomtom-flow-layer";
export const FLOW_SOURCE_ID = "tomtom-flow-source";

export const INCIDENTS_SOURCE_ID = "tomtom-incidents-source";
export const INCIDENTS_LINE_LAYER_ID = "tomtom-incidents-lines";
export const INCIDENTS_POINT_LAYER_ID = "tomtom-incidents-points";
export const HISTORICAL_SOURCE_ID = "tomtom-historical-source";
export const HISTORICAL_LAYER_ID = "tomtom-historical-lines";

export const INCIDENTS_QUERY_FIELDS_MINIMAL = `
{
  incidents{
    type,
    geometry{type,coordinates},
    properties{iconCategory}
  }
}`.replace(/\s+/g, "");

export const INCIDENTS_QUERY_FIELDS = `
{
  incidents{
    type,
    geometry{type,coordinates},
    properties{
      id,
      iconCategory,
      magnitudeOfDelay,
      events{description,code,iconCategory},
      startTime,
      endTime,
      from,
      to,
      length,
      delay,
      roadNumbers,
      timeValidity,
      probabilityOfOccurrence,
      numberOfReports,
      lastReportTime
    }
  }
}`.replace(/\s+/g, "");

export const BASE_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm-base-layer",
      type: "raster",
      source: "osm",
    },
  ],
};
