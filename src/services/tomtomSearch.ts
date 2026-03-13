import {
  CABA_SEARCH_RADIUS_METERS,
  INITIAL_VIEW,
  SEARCH_RESULT_LIMIT,
  TOMTOM_API_KEY,
  hasTomTomApiKey,
} from "./tomtomConfig";
import type {
  TomTomApiError,
  TomTomSearchResponse,
  SearchResultItem,
} from "../types/tomtom";

const SEARCH_BASE_URL = "https://api.tomtom.com/search/2/geocode";

function buildSearchUrl(query: string) {
  const params = new URLSearchParams({
    key: TOMTOM_API_KEY,
    limit: String(SEARCH_RESULT_LIMIT),
    lat: String(INITIAL_VIEW.lat),
    lon: String(INITIAL_VIEW.lng),
    radius: String(CABA_SEARCH_RADIUS_METERS),
    countrySet: "AR",
    language: "es-ES",
  });

  return `${SEARCH_BASE_URL}/${encodeURIComponent(query)}.json?${params.toString()}`;
}

function parseBounds(viewport?: {
  topLeftPoint?: { lat: number; lon: number };
  btmRightPoint?: { lat: number; lon: number };
}) {
  if (!viewport?.topLeftPoint || !viewport.btmRightPoint) {
    return undefined;
  }

  return {
    west: viewport.topLeftPoint.lon,
    north: viewport.topLeftPoint.lat,
    east: viewport.btmRightPoint.lon,
    south: viewport.btmRightPoint.lat,
  };
}

function parseTomTomError(payload: unknown): string {
  const apiError = payload as TomTomApiError;
  return (
    apiError.detailedError?.message ||
    apiError.error ||
    "No se pudo completar la búsqueda en TomTom."
  );
}

export async function searchAddresses(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResultItem[]> {
  if (!hasTomTomApiKey) {
    throw new Error("Falta configurar VITE_TOMTOM_API_KEY.");
  }

  const response = await fetch(buildSearchUrl(query), { signal });
  if (!response.ok) {
    let message = "No se pudo completar la búsqueda en TomTom.";

    try {
      const payload = (await response.json()) as unknown;
      message = parseTomTomError(payload);
    } catch {
      // Ignore payload parsing errors and keep the fallback message.
    }

    throw new Error(message);
  }

  const payload = (await response.json()) as TomTomSearchResponse;

  return payload.results.map((result) => ({
    id: result.id,
    label:
      result.address?.freeformAddress ||
      `${result.position.lat}, ${result.position.lon}`,
    type: result.type,
    score: result.score,
    position: {
      lat: result.position.lat,
      lng: result.position.lon,
    },
    bounds: parseBounds(result.viewport),
    address: result.address,
  }));
}
