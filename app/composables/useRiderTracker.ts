// composables/useRiderTracker.ts
import { ref, onBeforeUnmount } from 'vue'
import { useCookie, useRuntimeConfig } from '#app'

export interface LiveRiderItem {
  rider_id: number
  rider_name: string
  phone?: string | null
  status: string
  base_location_id?: number | null
  base_location?: string | null
  latitude: number
  longitude: number
  age_seconds?: number | null
  is_stale?: boolean
  updated_at?: string | null
}

const isTracking = ref(false)
const trackingStatus = ref('Idle')
const assignedHub = ref<string | null>(null)
const coverageError = ref<string | null>(null)
let watchId: number | null = null

// Admin live-riders state (shared singleton across map/table consumers)
const liveRiders = ref<LiveRiderItem[]>([])
const isLoadingLiveRiders = ref(false)
const liveRidersError = ref<string | null>(null)
const isSocketConnected = ref(false)

let socket: WebSocket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let activeHubId: number | string | null = null
let onLocationUpdateCb: ((rider: LiveRiderItem) => void) | null = null

export const useRiderTracker = () => {
  const config = useRuntimeConfig()

  const rawApiBase = String(config.public.apiBase || '')
  const apiBase = rawApiBase.replace(/\/+$/, '')

  const rawWsBase = String(config.public.wsBase || apiBase)
  const wsBase = rawWsBase
    .replace(/^https:\/\//i, 'wss://')
    .replace(/^http:\/\//i, 'ws://')
    .replace(/\/+$/, '')

  const authToken = useCookie<string | null>('auth_token')

  const authHeaders = () => ({
    ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {}),
    'ngrok-skip-browser-warning': 'true',
  })

  const clearWatcher = () => {
    if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId)
      watchId = null
    }
  }

  const normalizeRiderId = (id: unknown): number => Number(id)

  const dedupeRiders = (list: LiveRiderItem[]): LiveRiderItem[] => {
    const map = new Map<number, LiveRiderItem>()
    for (const item of list) {
      const id = normalizeRiderId(item.rider_id)
      if (Number.isNaN(id)) continue
      map.set(id, { ...item, rider_id: id })
    }
    return Array.from(map.values())
  }

  const checkInitialStatus = async (
    onStatusLoaded?: (status: string, hubName?: string | null) => void
  ) => {
    if (!authToken.value || !import.meta.client) return
    try {
      const res: any = await $fetch(`${apiBase}/api/v1/logistics/tracking-status`, {
        method: 'GET',
        headers: authHeaders(),
      })

      if (res?.base_location) {
        assignedHub.value = res.base_location
      }

      if (res?.is_online) {
        startTracking(true, onStatusLoaded)
      } else {
        isTracking.value = false
        trackingStatus.value = 'Offline'
      }

      if (onStatusLoaded && res?.status) {
        onStatusLoaded(res.status, res?.base_location ?? assignedHub.value)
      }
    } catch (err) {
      console.error('Failed to check rider tracking status', err)
    }
  }

  const startTracking = (
    isResuming = false,
    onStatusChange?: (status: string, hubName?: string | null) => void
  ) => {
    if (!import.meta.client) return

    if (!authToken.value) {
      trackingStatus.value = 'Waiting for authentication...'
      return
    }

    if (!navigator.geolocation) {
      coverageError.value = 'Geolocation is not supported by your browser.'
      trackingStatus.value = 'GPS Unavailable'
      return
    }

    if (isTracking.value && !isResuming && watchId !== null) return

    clearWatcher()
    coverageError.value = null
    isTracking.value = true
    trackingStatus.value = 'Acquiring satellite lock...'

    watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (!authToken.value) return

        const lat = position.coords.latitude
        const lng = position.coords.longitude

        try {
          const res: any = await $fetch(`${apiBase}/api/v1/logistics/update-location`, {
            method: 'POST',
            headers: {
              ...authHeaders(),
              'Content-Type': 'application/json',
            },
            body: { latitude: lat, longitude: lng },
          })

          if (res?.base_location) {
            assignedHub.value = res.base_location
          }

          coverageError.value = null
          trackingStatus.value = assignedHub.value
            ? `Live (${assignedHub.value}): ${lat.toFixed(4)}, ${lng.toFixed(4)}`
            : `Live: ${lat.toFixed(4)}, ${lng.toFixed(4)}`

          if (onStatusChange) {
            onStatusChange(res?.rider_status || 'available', assignedHub.value)
          }
        } catch (err: any) {
          console.error('Failed to sync GPS location to server', err)
          const statusCode = err?.status || err?.response?.status

          if (statusCode === 403) {
            clearWatcher()
            isTracking.value = false
            coverageError.value =
              err?.data?.detail || 'Your current GPS location is outside your assigned coverage region.'
            trackingStatus.value = 'Out of Coverage Region'
            if (onStatusChange) {
              onStatusChange('offline', assignedHub.value)
            }
          } else if (statusCode === 401) {
            clearWatcher()
            isTracking.value = false
            trackingStatus.value = 'Auth session expired'
            if (onStatusChange) {
              onStatusChange('offline', assignedHub.value)
            }
          } else {
            trackingStatus.value = 'GPS Sync Retrying...'
          }
        }
      },
      (error) => {
        clearWatcher()
        isTracking.value = false
        coverageError.value = `Location access denied or unavailable: ${error.message}`
        trackingStatus.value = `Error: ${error.message}`
        if (onStatusChange) {
          onStatusChange('offline', assignedHub.value)
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 15000,
      }
    )
  }

  const stopTracking = async () => {
    clearWatcher()

    if (authToken.value) {
      try {
        await $fetch(`${apiBase}/api/v1/logistics/go-offline`, {
          method: 'POST',
          headers: {
            ...authHeaders(),
            'Content-Type': 'application/json',
          },
        })
      } catch (err) {
        console.error('Failed to clear live rider tracking state', err)
      }
    }

    coverageError.value = null
    isTracking.value = false
    trackingStatus.value = 'Offline'
  }

  // --- Admin Live Riders REST + WebSocket Stream ---

  const fetchLiveRiders = async (options?: {
    hubId?: number | string | null
    activeOnly?: boolean
  }) => {
    if (!authToken.value || !import.meta.client) return []
    isLoadingLiveRiders.value = true
    liveRidersError.value = null

    try {
      const params = new URLSearchParams()
      if (options?.hubId !== undefined && options?.hubId !== null && options?.hubId !== '') {
        params.set('hub_id', String(options.hubId))
      }
      if (options?.activeOnly) {
        params.set('active_only', 'true')
      }

      const query = params.toString() ? `?${params.toString()}` : ''
      const res: any = await $fetch(`${apiBase}/api/v1/logistics/live-riders${query}`, {
        method: 'GET',
        headers: authHeaders(),
      })

      const list: LiveRiderItem[] = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
      liveRiders.value = list
      return list
    } catch (err: any) {
      console.error('Failed to fetch live riders', err)
      liveRidersError.value = err?.data?.detail || err?.data?.message || 'Failed to load live riders.'
      return liveRiders.value
    } finally {
      isLoadingLiveRiders.value = false
    }
  }

  const upsertLiveRider = (incoming: Partial<LiveRiderItem> & { rider_id: number | string }) => {
  const riderId = normalizeRiderId(incoming.rider_id)
  if (Number.isNaN(riderId)) return

  // Deduplicate first in case duplicates already exist in liveRiders.value
  const cleaned = dedupeRiders(liveRiders.value)
  const idx = cleaned.findIndex((r) => normalizeRiderId(r.rider_id) === riderId)
  const existing = idx >= 0 ? cleaned[idx] : undefined

  const nextRider: LiveRiderItem = {
      rider_id: riderId,
      rider_name:
        incoming.rider_name ??
        existing?.rider_name ??
        `Rider #${riderId}`,
      phone: incoming.phone !== undefined ? incoming.phone : (existing?.phone ?? null),
      status: incoming.status ?? existing?.status ?? 'available',
      base_location_id:
        incoming.base_location_id !== undefined
          ? incoming.base_location_id
          : (existing?.base_location_id ?? null),
      base_location:
        incoming.base_location !== undefined
          ? incoming.base_location
          : (existing?.base_location ?? null),
      latitude:
        incoming.latitude !== undefined
          ? Number(incoming.latitude)
          : Number(existing?.latitude ?? 0),
      longitude:
        incoming.longitude !== undefined
          ? Number(incoming.longitude)
          : Number(existing?.longitude ?? 0),
      age_seconds: 0,
      is_stale: false,
      updated_at:
        incoming.updated_at !== undefined
          ? incoming.updated_at
          : (existing?.updated_at ?? new Date().toISOString()),
    }

    if (idx >= 0) {
      cleaned[idx] = nextRider
    } else {
      cleaned.push(nextRider)
    }

    liveRiders.value = cleaned
  }

  const disconnectLiveRidersStream = (clearCallback = false) => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (clearCallback) {
      onLocationUpdateCb = null
    }
    if (socket) {
      socket.onclose = null
      socket.close()
      socket = null
    }
    isSocketConnected.value = false
  }

  const connectLiveRidersStream = (options?: {
    hubId?: number | string | null
    onUpdate?: (rider: LiveRiderItem) => void
  }) => {
    if (!import.meta.client) return

    activeHubId = options?.hubId ?? null
    if (options?.onUpdate) {
      onLocationUpdateCb = options.onUpdate
    }

    disconnectLiveRidersStream(false)

    const qs = new URLSearchParams()
    if (activeHubId !== null && activeHubId !== '') {
      qs.set('hub_id', String(activeHubId))
    }
    if (authToken.value) {
      qs.set('token', authToken.value)
    }

    const url = `${wsBase}/ws/admin/tracking/${qs.toString() ? `?${qs.toString()}` : ''}`
    socket = new WebSocket(url)

    socket.onopen = () => {
      isSocketConnected.value = true
      liveRidersError.value = null
    }

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data?.event === 'rider_location_update' && data?.rider_id !== undefined) {
          const updatedRider: LiveRiderItem = {
            rider_id: Number(data.rider_id),
            rider_name: data.rider_name || `Rider #${data.rider_id}`,
            status: data.rider_status || 'available',
            base_location_id: data.base_location_id ?? null,
            base_location: data.base_location ?? null,
            latitude: Number(data.latitude),
            longitude: Number(data.longitude),
            updated_at: data.updated_at || new Date().toISOString(),
            age_seconds: 0,
            is_stale: false,
          }
          upsertLiveRider(updatedRider)
          if (onLocationUpdateCb) {
            onLocationUpdateCb(updatedRider)
          }
        }
      } catch (err) {
        console.error('Error parsing rider WebSocket message', err)
      }
    }

    socket.onerror = () => {
      isSocketConnected.value = false
    }

    socket.onclose = () => {
      isSocketConnected.value = false
      socket = null
      if (import.meta.client) {
        reconnectTimer = setTimeout(() => {
          connectLiveRidersStream({
            hubId: activeHubId,
            onUpdate: onLocationUpdateCb ?? undefined,
          })
        }, 4000)
      }
    }
  }

  onBeforeUnmount(() => {
    disconnectLiveRidersStream(true)
  })

  return {
    // Rider GPS tracking
    isTracking,
    trackingStatus,
    assignedHub,
    coverageError,
    startTracking,
    stopTracking,
    checkInitialStatus,

    // Admin live riders snapshot + WebSocket stream
    liveRiders,
    isLoadingLiveRiders,
    liveRidersError,
    isSocketConnected,
    fetchLiveRiders,
    upsertLiveRider,
    connectLiveRidersStream,
    disconnectLiveRidersStream,
  }
}