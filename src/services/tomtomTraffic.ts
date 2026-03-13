import type { MapBounds, MapPoint } from "../types/map";
import type {
  TomTomApiError,
  TomTomFlowSegmentApiResponse,
  TomTomIncidentDetailsResponse,
  TrafficFlowSegment,
  TrafficIncidentFeatureCollection,
} from "../types/tomtom";
import {
  INCIDENTS_QUERY_FIELDS,
  TOMTOM_API_KEY,
  hasTomTomApiKey,
} from "./tomtomConfig";

const FLOW_TILE_BASE_URL =
  "https://api.tomtom.com/traffic/map/4/tile/flow/relative0";
const FLOW_SEGMENT_BASE_URL =
  "https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0";
const INCIDENT_DETAILS_BASE_URL =
  "https://api.tomtom.com/traffic/services/5/incidentDetails";

function createTomTomErrorMessage(payload: unknown, fallback: string) {
  const apiError = payload as TomTomApiError;
  return apiError.detailedError?.message || apiError.error || fallback;
}

async function fetchJson<T>(
  url: string,
  fallbackMessage: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    let message = fallbackMessage;

    try {
      const payload = (await response.json()) as unknown;
      message = createTomTomErrorMessage(payload, fallbackMessage);
    } catch {
      // Ignore payload parsing failures and keep the fallback message.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function buildFlowTilesUrl() {
  if (!hasTomTomApiKey) {
    return "";
  }

  return `${FLOW_TILE_BASE_URL}/{z}/{x}/{y}.png?key=${encodeURIComponent(TOMTOM_API_KEY)}&tileSize=256`;
}

export async function fetchFlowSegmentData(
  point: MapPoint,
  zoom: number,
  signal?: AbortSignal,
): Promise<TrafficFlowSegment> {
  if (!hasTomTomApiKey) {
    throw new Error("Falta configurar VITE_TOMTOM_API_KEY.");
  }

  const safeZoom = Math.max(0, Math.min(22, Math.round(zoom)));
  const params = new URLSearchParams({
    key: TOMTOM_API_KEY,
    point: `${point.lat},${point.lng}`,
    unit: "kmph",
  });

  const url = `${FLOW_SEGMENT_BASE_URL}/${safeZoom}/json?${params.toString()}`;
  const payload = await fetchJson<TomTomFlowSegmentApiResponse>(
    url,
    "No se pudo consultar el segmento de tráfico.",
    signal,
  );

  const coordinates = payload.flowSegmentData.coordinates?.coordinate ?? [];

  return {
    frc: payload.flowSegmentData.frc,
    currentSpeed: payload.flowSegmentData.currentSpeed,
    freeFlowSpeed: payload.flowSegmentData.freeFlowSpeed,
    currentTravelTime: payload.flowSegmentData.currentTravelTime,
    freeFlowTravelTime: payload.flowSegmentData.freeFlowTravelTime,
    confidence: payload.flowSegmentData.confidence,
    roadClosure: payload.flowSegmentData.roadClosure,
    coordinates: coordinates.map((coordinate) => ({
      lat: coordinate.latitude,
      lng: coordinate.longitude,
    })),
  };
}

export async function fetchIncidentDetails(
  bounds: MapBounds,
  signal?: AbortSignal,
): Promise<TrafficIncidentFeatureCollection> {
  if (!hasTomTomApiKey) {
    throw new Error("Falta configurar VITE_TOMTOM_API_KEY.");
  }

  const params = new URLSearchParams({
    key: TOMTOM_API_KEY,
    bbox: `${bounds.west},${bounds.south},${bounds.east},${bounds.north}`,
    fields: INCIDENTS_QUERY_FIELDS,
    language: "es-ES",
    timeValidityFilter: "present",
  });

  const url = `${INCIDENT_DETAILS_BASE_URL}?${params.toString()}`;
  const payload = await fetchJson<TomTomIncidentDetailsResponse>(
    url,
    "No se pudieron cargar los incidentes.",
    signal,
  );

  return {
    type: "FeatureCollection",
    features: payload.incidents ?? [],
  };
}
