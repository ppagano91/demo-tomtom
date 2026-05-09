import { useCallback, useMemo, useRef, useState } from 'react'
import { TOMTOM_TRAFFIC_STATS_POLL_INTERVAL_MS, TOMTOM_TRAFFIC_STATS_POLL_TIMEOUT_MS } from '../services/tomtomConfig'
import {
  createAreaAnalysisJob,
  getHistoricalJobResult,
  getHistoricalJobStatus,
} from '../services/tomtomHistoricalService'
import type {
  TomTomHistoricalDownloadLink,
  HistoricalAreaQueryInput,
  HistoricalJobPhase,
  HistoricalSegmentFeature,
  HistoricalVisualizationMetric,
  TomTomHistoricalAreaAnalysisRequest,
  TomTomHistoricalJobState,
} from '../types/tomtomHistorical'
import { emptyHistoricalFeatureCollection, transformHistoricalResultToGeoJSON } from '../utils/historicalToGeoJson'
import { boundsToPolygonGeometry } from '../utils/mapHelpers'

const DEFAULT_FRCS = ['0', '1', '2', '3', '4', '5', '6', '7']
const DEFAULT_DAYS: HistoricalAreaQueryInput['days'] = ['MON', 'TUE', 'WED', 'THU', 'FRI']
const DEFAULT_METRIC: HistoricalVisualizationMetric = 'averageSpeed'

function createAbortError() {
  return new DOMException('Aborted', 'AbortError')
}

function sleepWithAbort(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      resolve()
    }, milliseconds)

    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timeoutId)
        reject(createAbortError())
      },
      { once: true },
    )
  })
}

function createTimeRangeLabel(days: string[], timeFrom: string, timeTo: string) {
  return `${days.join(', ')} ${timeFrom}-${timeTo}`
}

function buildAreaAnalysisRequest(input: HistoricalAreaQueryInput): TomTomHistoricalAreaAnalysisRequest {
  const geometry =
    input.areaMode === 'bbox'
      ? boundsToPolygonGeometry(input.bounds ?? null)
      : input.polygon

  if (!geometry) {
    throw new Error('Defini un area valida para la consulta historica.')
  }

  const timeRange = `${input.timeFrom}-${input.timeTo}`
  const safeDays = input.days.length > 0 ? input.days : DEFAULT_DAYS
  const jobName =
    input.jobName?.trim() ||
    `Historical Area ${input.dateFrom} ${input.timeFrom}-${input.timeTo}`

  return {
    jobName,
    distanceUnit: input.distanceUnit ?? 'KILOMETERS',
    network: {
      name: 'Current map area',
      geometry,
      timeZoneId: input.timeZoneId,
      frcs: input.frcs ?? DEFAULT_FRCS,
      probeSource: input.probeSource ?? 'ALL',
    },
    dateRange: {
      name: `${input.dateFrom} to ${input.dateTo}`,
      from: input.dateFrom,
      to: input.dateTo,
    },
    timeSets: [
      {
        name: createTimeRangeLabel(safeDays, input.timeFrom, input.timeTo),
        timeGroups: [
          {
            days: safeDays,
            times: [timeRange],
          },
        ],
      },
    ],
    mapType: input.mapType ?? 'GENESIS',
    mapVersion: input.mapVersion,
    acceptMode: input.acceptMode ?? 'AUTO',
    averageSampleSizeThreshold: input.averageSampleSizeThreshold ?? 0,
  }
}

function getRunningMessage(jobState: TomTomHistoricalJobState, jobId: string) {
  switch (jobState) {
    case 'NEW':
      return `Job ${jobId} creado. Esperando scheduling.`
    case 'SCHEDULED':
      return `Job ${jobId} en cola.`
    case 'MAPMATCHING':
      return `Job ${jobId} mapmatching en progreso.`
    case 'MAPMATCHED':
      return `Job ${jobId} mapmatching completado.`
    case 'READING_GEOBASE':
      return `Job ${jobId} leyendo geobase.`
    case 'CALCULATIONS':
      return `Job ${jobId} calculando estadisticas historicas.`
    case 'DONE':
      return `Job ${jobId} finalizado. Descargando resultado.`
    default:
      return `Job ${jobId} en estado ${jobState}.`
  }
}

function getTerminalStateError(jobState: TomTomHistoricalJobState) {
  switch (jobState) {
    case 'ERROR':
      return 'TomTom reporto un error procesando el job historico.'
    case 'REJECTED':
      return 'TomTom rechazo el job historico. Revisa area, rango, FRCs o sample size.'
    case 'CANCELLED':
      return 'El job historico fue cancelado.'
    case 'EXPIRED':
      return 'El job historico expiro y sus resultados ya no estan disponibles.'
    case 'NEED_CONFIRMATION':
      return 'El job historico requiere confirmacion manual. Este MVP usa flujo AUTO.'
    default:
      return `El job historico termino en estado ${jobState}.`
  }
}

export function useTomTomHistorical() {
  const requestAbortRef = useRef<AbortController | null>(null)
  const [metric, setMetric] = useState<HistoricalVisualizationMetric>(DEFAULT_METRIC)
  const [jobPhase, setJobPhase] = useState<HistoricalJobPhase>('idle')
  const [jobId, setJobId] = useState<string | null>(null)
  const [jobState, setJobState] = useState<TomTomHistoricalJobState | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [limitation, setLimitation] = useState<string | null>(null)
  const [downloadLinks, setDownloadLinks] = useState<TomTomHistoricalDownloadLink[]>([])
  const [geoJson, setGeoJson] = useState(emptyHistoricalFeatureCollection)
  const [selectedSegment, setSelectedSegment] = useState<HistoricalSegmentFeature | null>(null)

  const clearHistoricalState = useCallback(() => {
    requestAbortRef.current?.abort()
    requestAbortRef.current = null
    setJobPhase('idle')
    setJobId(null)
    setJobState(null)
    setStatusMessage(null)
    setError(null)
    setLimitation(null)
    setDownloadLinks([])
    setGeoJson(emptyHistoricalFeatureCollection())
    setSelectedSegment(null)
  }, [])

  const runAreaAnalysis = useCallback(async (input: HistoricalAreaQueryInput) => {
    requestAbortRef.current?.abort()
    const controller = new AbortController()
    requestAbortRef.current = controller

    setMetric(input.metric)
    setJobPhase('creating')
    setJobId(null)
    setJobState(null)
    setStatusMessage('Creando job historico...')
    setError(null)
    setLimitation(null)
    setDownloadLinks([])
    setGeoJson(emptyHistoricalFeatureCollection())
    setSelectedSegment(null)

    try {
      const request = buildAreaAnalysisRequest(input)
      const createResponse = await createAreaAnalysisJob(request, controller.signal)
      const nextJobId = createResponse.jobId

      setJobId(nextJobId)
      setJobPhase('running')
      setStatusMessage(createResponse.messages?.[0] ?? `Job ${nextJobId} creado.`)

      const startedAt = Date.now()

      while (true) {
        if (controller.signal.aborted) {
          throw createAbortError()
        }

        if (Date.now() - startedAt > TOMTOM_TRAFFIC_STATS_POLL_TIMEOUT_MS) {
          throw new Error('Timeout esperando el resultado del job historico.')
        }

        const currentStatus = await getHistoricalJobStatus(nextJobId, controller.signal)
        console.info('[TomTom Historical] polling status', currentStatus)
        setJobState(currentStatus.jobState)
        setStatusMessage(getRunningMessage(currentStatus.jobState, nextJobId))

        if (
          currentStatus.jobState === 'ERROR' ||
          currentStatus.jobState === 'REJECTED' ||
          currentStatus.jobState === 'CANCELLED' ||
          currentStatus.jobState === 'EXPIRED' ||
          currentStatus.jobState === 'NEED_CONFIRMATION'
        ) {
          throw new Error(getTerminalStateError(currentStatus.jobState))
        }

        if (currentStatus.jobState === 'DONE') {
          const result = await getHistoricalJobResult(nextJobId, controller.signal)
          setDownloadLinks(result.manifest.urls)

          if (!result.payload) {
            setJobPhase('success')
            setStatusMessage(`Job ${nextJobId} listo. Resultado disponible para descarga.`)
            setLimitation(
              'TomTom no devolvio un formato renderizable en este resultado. Usa los links de descarga o procesa el archivo desde backend.',
            )
            setGeoJson(emptyHistoricalFeatureCollection())
            return
          }

          const nextGeoJson = transformHistoricalResultToGeoJSON(result.payload)
          setGeoJson(nextGeoJson)
          setJobPhase('success')
          setStatusMessage(`Job ${nextJobId} listo. Segmentos renderizados: ${nextGeoJson.features.length}.`)

          if (nextGeoJson.features.length === 0) {
            setLimitation(
              'El job termino correctamente, pero el resultado no trajo segmentos lineales listos para pintar en este MVP.',
            )
          }

          return
        }

        await sleepWithAbort(TOMTOM_TRAFFIC_STATS_POLL_INTERVAL_MS, controller.signal)
      }
    } catch (caughtError) {
      if ((caughtError as Error).name === 'AbortError') {
        return
      }

      console.error('[TomTom Historical] area analysis failed', caughtError)
      setJobPhase('error')
      setError((caughtError as Error).message || 'No se pudo completar la consulta historica.')
      setStatusMessage(null)
      setGeoJson(emptyHistoricalFeatureCollection())
    }
  }, [])

  return useMemo(
    () => ({
      metric,
      jobPhase,
      jobId,
      jobState,
      statusMessage,
      error,
      limitation,
      downloadLinks,
      geoJson,
      selectedSegment,
      runAreaAnalysis,
      clearHistoricalState,
      setMetric,
      setSelectedSegment,
    }),
    [
      clearHistoricalState,
      downloadLinks,
      error,
      geoJson,
      jobId,
      jobPhase,
      jobState,
      limitation,
      metric,
      runAreaAnalysis,
      selectedSegment,
      statusMessage,
    ],
  )
}
