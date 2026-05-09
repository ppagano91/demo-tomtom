import type {
  TomTomHistoricalAreaAnalysisRequest,
  TomTomHistoricalDownloadLink,
  TomTomHistoricalDownloadResult,
  TomTomHistoricalJobCreateResponse,
  TomTomHistoricalJobStatusResponse,
  TomTomHistoricalResultFormat,
  TomTomHistoricalResultManifest,
} from '../types/tomtomHistorical'
import {
  TOMTOM_TRAFFIC_STATS_API_KEY,
  TOMTOM_TRAFFIC_STATS_BASE_URL,
  hasTomTomHistoricalApiKey,
} from './tomtomConfig'

const AREA_ANALYSIS_PATH = '/traffic/trafficstats/areaanalysis/1'
const STATUS_PATH = '/traffic/trafficstats/status/1'

function buildUrl(pathname: string) {
  const url = new URL(pathname, TOMTOM_TRAFFIC_STATS_BASE_URL)
  url.searchParams.set('key', TOMTOM_TRAFFIC_STATS_API_KEY)
  return url.toString()
}

function createHistoricalErrorMessage(payload: unknown, fallback: string) {
  if (typeof payload !== 'object' || payload === null) {
    return fallback
  }

  const errorObject = payload as {
    error?: string
    message?: string
    detailedError?: { message?: string }
    messages?: string[]
  }

  return (
    errorObject.detailedError?.message ??
    errorObject.message ??
    errorObject.error ??
    errorObject.messages?.[0] ??
    fallback
  )
}

async function fetchJson<T>(
  url: string,
  init: RequestInit,
  fallbackMessage: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal,
  })

  if (!response.ok) {
    let message = fallbackMessage

    try {
      const payload = (await response.json()) as unknown
      message = createHistoricalErrorMessage(payload, fallbackMessage)
    } catch {
      // Keep fallback message when the error payload cannot be parsed.
    }

    throw new Error(message)
  }

  return (await response.json()) as T
}

function inferResultFormat(url: string) {
  const normalizedUrl = url.toLowerCase()

  if (normalizedUrl.includes('geojson')) {
    return 'geojson' satisfies TomTomHistoricalResultFormat
  }

  if (normalizedUrl.includes('shape') || normalizedUrl.endsWith('.shp')) {
    return 'shape' satisfies TomTomHistoricalResultFormat
  }

  if (normalizedUrl.endsWith('.zip')) {
    return 'zip' satisfies TomTomHistoricalResultFormat
  }

  if (normalizedUrl.includes('json') || normalizedUrl.endsWith('.json') || normalizedUrl.endsWith('.gz')) {
    return 'json' satisfies TomTomHistoricalResultFormat
  }

  return 'unknown' satisfies TomTomHistoricalResultFormat
}

function createResultManifest(
  jobId: string,
  urls: string[] | undefined,
): TomTomHistoricalResultManifest {
  const downloadLinks: TomTomHistoricalDownloadLink[] = (urls ?? []).map((url) => ({
    url,
    format: inferResultFormat(url),
  }))

  const preferredLink =
    downloadLinks.find((link) => link.format === 'geojson') ??
    downloadLinks.find((link) => link.format === 'json') ??
    downloadLinks[0]

  return {
    jobId,
    urls: downloadLinks,
    preferredUrl: preferredLink?.url ?? null,
    preferredFormat: preferredLink?.format ?? 'unknown',
    supportedForRendering:
      preferredLink?.format === 'geojson' || preferredLink?.format === 'json',
  }
}

function isGzipBuffer(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  return bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b
}

async function parsePossiblyCompressedJson(response: Response) {
  const buffer = await response.arrayBuffer()

  if (isGzipBuffer(buffer)) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error(
        'El navegador no soporta descompresion gzip para resultados historicos. Usa los links de descarga o move este flujo a backend.',
      )
    }

    const decompressedStream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
    return (await new Response(decompressedStream).json()) as unknown
  }

  try {
    return JSON.parse(new TextDecoder().decode(buffer)) as unknown
  } catch {
    return (await new Response(buffer).json()) as unknown
  }
}

async function downloadHistoricalPayload(url: string, signal?: AbortSignal) {
  const response = await fetch(url, { signal })

  if (!response.ok) {
    throw new Error('No se pudo descargar el resultado historico del job.')
  }

  return parsePossiblyCompressedJson(response)
}

export async function createAreaAnalysisJob(
  request: TomTomHistoricalAreaAnalysisRequest,
  signal?: AbortSignal,
): Promise<TomTomHistoricalJobCreateResponse> {
  if (!hasTomTomHistoricalApiKey) {
    throw new Error('Falta configurar VITE_TOMTOM_TRAFFIC_STATS_API_KEY para consultar historico.')
  }

  const url = buildUrl(AREA_ANALYSIS_PATH)
  console.info('[TomTom Historical] createAreaAnalysisJob', request)

  return fetchJson<TomTomHistoricalJobCreateResponse>(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    },
    'No se pudo crear el job historico.',
    signal,
  )
}

export async function getHistoricalJobStatus(
  jobId: string,
  signal?: AbortSignal,
): Promise<TomTomHistoricalJobStatusResponse> {
  if (!hasTomTomHistoricalApiKey) {
    throw new Error('Falta configurar VITE_TOMTOM_TRAFFIC_STATS_API_KEY para consultar historico.')
  }

  const url = buildUrl(`${STATUS_PATH}/${encodeURIComponent(jobId)}`)
  return fetchJson<TomTomHistoricalJobStatusResponse>(
    url,
    {
      method: 'GET',
    },
    'No se pudo consultar el estado del job historico.',
    signal,
  )
}

export async function getHistoricalJobResult(
  jobId: string,
  signal?: AbortSignal,
): Promise<TomTomHistoricalDownloadResult> {
  const status = await getHistoricalJobStatus(jobId, signal)

  if (status.jobState !== 'DONE') {
    throw new Error(`El job ${jobId} todavia no termino. Estado actual: ${status.jobState}.`)
  }

  const manifest = createResultManifest(jobId, status.urls)
  console.info('[TomTom Historical] getHistoricalJobResult manifest', manifest)

  if (!manifest.preferredUrl || !manifest.supportedForRendering) {
    return {
      status,
      manifest,
      payload: null,
    }
  }

  const payload = await downloadHistoricalPayload(manifest.preferredUrl, signal)
  return {
    status,
    manifest,
    payload,
  }
}
