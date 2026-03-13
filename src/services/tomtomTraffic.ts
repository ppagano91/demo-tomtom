import type { MapBounds, MapPoint } from "../types/map";
import type {
  TomTomApiError,
  TomTomIncidentFieldTestResult,
  TomTomFlowSegmentApiResponse,
  TomTomIncidentDetailsResponse,
  TrafficFlowSegment,
  TrafficIncidentFeatureCollection,
} from "../types/tomtom";
import {
  INCIDENTS_QUERY_FIELDS,
  INCIDENTS_QUERY_FIELDS_MINIMAL,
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

export function buildIncidentDetailsUrl(
  bounds: MapBounds,
  fields = INCIDENTS_QUERY_FIELDS,
) {
  const params = new URLSearchParams({
    key: TOMTOM_API_KEY,
    bbox: `${bounds.west},${bounds.south},${bounds.east},${bounds.north}`,
    fields,
    language: "es-ES",
    timeValidityFilter: "present",
  });

  return `${INCIDENT_DETAILS_BASE_URL}?${params.toString()}`;
}

export function logDecodedTomTomUrl(
  url: string,
  label = "TomTom Incident Details URL",
) {
  console.log(`${label}:`, decodeURIComponent(url));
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

  const url = buildIncidentDetailsUrl(bounds);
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

export async function testTomTomIncidentFields(
  bounds: MapBounds,
  signal?: AbortSignal,
): Promise<TomTomIncidentFieldTestResult[]> {
  if (!hasTomTomApiKey) {
    throw new Error("Falta configurar VITE_TOMTOM_API_KEY.");
  }

  // Temporary helper to validate the contract incrementally when fields change.
  const candidates = [
    INCIDENTS_QUERY_FIELDS_MINIMAL,
    "{incidents{properties{id}}}",
    "{incidents{type,geometry{type,coordinates}}}",
    "{incidents{type,properties{id,iconCategory}}}",
    "{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay}}}",
    INCIDENTS_QUERY_FIELDS,
    "{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay,events{description,code,iconCategory},startTime,endTime,from,to,length,delay,roadNumbers,timeValidity,aci{probabilityOfOccurrence,numberOfReports,lastReportTime}}}}",
  ];

  const results: TomTomIncidentFieldTestResult[] = [];

  for (const fields of candidates) {
    const url = buildIncidentDetailsUrl(bounds, fields);
    logDecodedTomTomUrl(url, "TEST URL");

    try {
      const response = await fetch(url, { signal });
      const body = await response.text();
      const result = {
        fields,
        ok: response.ok,
        status: response.status,
        body,
      };

      console.log("FIELDS OK?", fields, response.status, body);
      results.push(result);
    } catch (error) {
      console.error("FIELDS FAIL", fields, error);
      throw error;
    }
  }

  return results;
}
