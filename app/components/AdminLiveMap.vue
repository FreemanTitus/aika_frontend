<!-- components/AdminLiveMap.vue -->
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Navigation, CheckCircle, Wifi, WifiOff, RefreshCw } from '@lucide/vue'
import { useRiderTracker, type LiveRiderItem } from '~/composables/useRiderTracker'

const props = withDefaults(
  defineProps<{
    hubId?: number | string | null
    activeOnly?: boolean
    autoConnect?: boolean
    socketConnected?: boolean
  }>(),
  {
    hubId: null,
    activeOnly: false,
    autoConnect: true,
    socketConnected: undefined,
  }
)

const {
  liveRiders,
  isLoadingLiveRiders,
  isSocketConnected: internalSocketConnected,
  fetchLiveRiders,
  connectLiveRidersStream,
  disconnectLiveRidersStream,
} = useRiderTracker()

const effectiveSocketConnected = () =>
  props.socketConnected !== undefined ? props.socketConnected : internalSocketConnected.value

const mapContainer = ref<HTMLElement | null>(null)
const onlineCount = ref(0)

let L: any = null
let map: any = null
const markers = new Map<number | string, any>()
const animations = new Map<number | string, number>()
let tempMarker: any = null

const clickedCoords = ref<{ lat: number; lng: number } | null>(null)
const defaultCenter = ref<{ lat: number; lng: number }>({ lat: 8.9167, lng: 8.4000 })
const successMessage = ref('')

if (import.meta.client) {
  const savedCenter = localStorage.getItem('admin_map_default_center')
  if (savedCenter) {
    try {
      const parsed = JSON.parse(savedCenter)
      if (typeof parsed?.lat === 'number' && typeof parsed?.lng === 'number') {
        defaultCenter.value = parsed
      }
    } catch (e) {
      console.error('Failed to parse saved map center', e)
    }
  }
}

const buildPopupHtml = (rider: {
  riderId: number | string
  name?: string
  status?: string
  hub?: string | null
  lat: number
  lng: number
  isStale?: boolean
}) => {
  const displayName = rider.name || `Agent #${rider.riderId}`
  const statusText = rider.isStale
    ? 'Stale Signal'
    : (rider.status || 'online').replace(/_/g, ' ')
  const statusColor = rider.isStale
    ? '#dc2626'
    : (rider.status || '').toLowerCase() === 'offline'
      ? '#64748b'
      : '#059669'

  return `
    <div style="font-family:sans-serif; min-width:165px; color:#0A1128; line-height:1.4;">
      <div style="font-weight:800; font-size:13px;">🚴 ${displayName}</div>
      <div style="font-size:11px; font-weight:700; color:${statusColor}; text-transform:uppercase; margin-top:2px;">
        ● ${statusText}
      </div>
      ${rider.hub ? `<div style="font-size:11px; color:#475569; margin-top:2px;">Hub: <strong>${rider.hub}</strong></div>` : ''}
      <div style="font-family:monospace; font-size:10px; color:#64748b; margin-top:4px;">
        ${rider.lat.toFixed(5)}, ${rider.lng.toFixed(5)}
      </div>
    </div>
  `
}

const animateMarkerTo = (
  riderId: number | string,
  marker: any,
  toLat: number,
  toLng: number,
  durationMs = 600
) => {
  const existingFrame = animations.get(riderId)
  if (existingFrame) {
    cancelAnimationFrame(existingFrame)
  }

  const current = marker.getLatLng()
  const fromLat = current.lat
  const fromLng = current.lng

  if (Math.abs(fromLat - toLat) < 1e-7 && Math.abs(fromLng - toLng) < 1e-7) {
    marker.setLatLng([toLat, toLng])
    return
  }

  const start = performance.now()

  const step = (now: number) => {
    const progress = Math.min((now - start) / durationMs, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    const lat = fromLat + (toLat - fromLat) * eased
    const lng = fromLng + (toLng - fromLng) * eased

    marker.setLatLng([lat, lng])

    if (progress < 1) {
      animations.set(riderId, requestAnimationFrame(step))
    } else {
      animations.delete(riderId)
    }
  }

  animations.set(riderId, requestAnimationFrame(step))
}

const applyRiderPosition = (
  riderId: number | string,
  lat: number,
  lng: number,
  name?: string,
  meta?: { status?: string; hub?: string | null; isStale?: boolean; animate?: boolean }
) => {
  if (!map || !L) return
  if (Number.isNaN(lat) || Number.isNaN(lng)) return

  const popupHtml = buildPopupHtml({
    riderId,
    name,
    lat,
    lng,
    status: meta?.status,
    hub: meta?.hub,
    isStale: meta?.isStale,
  })

  if (markers.has(riderId)) {
    const marker = markers.get(riderId)
    marker.setPopupContent(popupHtml)
    if (meta?.animate === false) {
      marker.setLatLng([lat, lng])
    } else {
      animateMarkerTo(riderId, marker, lat, lng)
    }
  } else {
    const marker = L.marker([lat, lng], {
      opacity: meta?.isStale ? 0.55 : 1,
    }).addTo(map)
    marker.bindPopup(popupHtml)
    markers.set(riderId, marker)
  }

  if (markers.get(riderId)) {
    markers.get(riderId).setOpacity(meta?.isStale ? 0.55 : 1)
  }

  onlineCount.value = markers.size
}

const updateRiderPosition = (
  riderId: number | string,
  lat: number,
  lng: number,
  name?: string,
  meta?: { status?: string; hub?: string | null; isStale?: boolean; animate?: boolean }
) => {
  applyRiderPosition(riderId, lat, lng, name, meta)
}

const syncFromList = (list: LiveRiderItem[], animate = false) => {
  if (!map || !L) return
  for (const r of list) {
    if (r.latitude != null && r.longitude != null) {
      applyRiderPosition(r.rider_id, Number(r.latitude), Number(r.longitude), r.rider_name, {
        status: r.status,
        hub: r.base_location,
        isStale: Boolean(r.is_stale),
        animate,
      })
    }
  }
}

const refreshRiders = async () => {
  const list = await fetchLiveRiders({
    hubId: props.hubId,
    activeOnly: props.activeOnly,
  })
  syncFromList(list, false)
}

const saveAsDefaultCenter = () => {
  if (!clickedCoords.value) return

  defaultCenter.value = { ...clickedCoords.value }
  localStorage.setItem('admin_map_default_center', JSON.stringify(defaultCenter.value))

  if (map) {
    map.setView([defaultCenter.value.lat, defaultCenter.value.lng], map.getZoom())
  }

  if (tempMarker && map) {
    map.removeLayer(tempMarker)
    tempMarker = null
  }

  successMessage.value = `Default center updated to (${defaultCenter.value.lat.toFixed(4)}, ${defaultCenter.value.lng.toFixed(4)})!`
  setTimeout(() => {
    successMessage.value = ''
  }, 4000)

  clickedCoords.value = null
}

onMounted(async () => {
  if (!import.meta.client) return

  const leafletModule = await import('leaflet')
  L = leafletModule.default || leafletModule
  await import('leaflet/dist/leaflet.css')

  if (!mapContainer.value) return

  map = L.map(mapContainer.value).setView(
    [defaultCenter.value.lat, defaultCenter.value.lng],
    14
  )

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map)

  map.on('click', (e: any) => {
    const { lat, lng } = e.latlng
    clickedCoords.value = { lat, lng }

    if (tempMarker) {
      tempMarker.setLatLng([lat, lng])
    } else {
      tempMarker = L.marker([lat, lng]).addTo(map)
    }
    tempMarker
      .bindPopup(
        `<div style="font-family:sans-serif; font-weight:800; color:#0A1128;">📍 Selected Location<br/>Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}</div>`
      )
      .openPopup()
  })

  if (props.autoConnect) {
    await refreshRiders()
    connectLiveRidersStream({
      hubId: props.hubId,
      onUpdate: (rider) => {
        applyRiderPosition(rider.rider_id, rider.latitude, rider.longitude, rider.rider_name, {
          status: rider.status,
          hub: rider.base_location,
          isStale: false,
          animate: true,
        })
      },
    })
  } else if (liveRiders.value.length) {
    syncFromList(liveRiders.value, false)
  }
})

watch(
  () => [props.hubId, props.activeOnly],
  async () => {
    if (!map || !props.autoConnect) return
    await refreshRiders()
    connectLiveRidersStream({
      hubId: props.hubId,
      onUpdate: (rider) => {
        applyRiderPosition(rider.rider_id, rider.latitude, rider.longitude, rider.rider_name, {
          status: rider.status,
          hub: rider.base_location,
          isStale: false,
          animate: true,
        })
      },
    })
  }
)

onBeforeUnmount(() => {
  for (const frameId of animations.values()) {
    cancelAnimationFrame(frameId)
  }
  animations.clear()
  markers.clear()

  if (props.autoConnect) {
    disconnectLiveRidersStream(true)
  }

  if (map) {
    map.remove()
    map = null
  }
})

defineExpose({ updateRiderPosition, refreshRiders })
</script>

<template>
  <div class="space-y-3 text-left w-full max-w-none">
    <!-- Telemetry Status Bar -->
    <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-2xs">
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
          <Navigation class="w-4 h-4 animate-pulse" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-xs font-black text-gray-900 uppercase tracking-wider">Live Fleet Telemetry Grid</h3>
            <span
              class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
              :class="
                effectiveSocketConnected()
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  : 'bg-amber-50 text-amber-700 border border-amber-100'
              "
            >
              <Wifi v-if="effectiveSocketConnected()" class="w-3 h-3" />
              <WifiOff v-else class="w-3 h-3" />
              {{ effectiveSocketConnected() ? 'Stream Live' : 'Reconnecting' }}
            </span>
          </div>
          <p class="text-xs text-gray-500 font-medium mt-0.5">
            Tracked Riders: <span class="font-bold text-[#0A1128]">{{ onlineCount }} on Map</span>
            <span class="text-gray-400 mx-2">|</span>
            Default Center: <span class="font-mono text-gray-700">{{ defaultCenter.lat.toFixed(4) }}, {{ defaultCenter.lng.toFixed(4) }}</span>
          </p>
        </div>
      </div>

      <!-- Action controls -->
      <div class="flex flex-wrap items-center gap-2">
        <div
          v-if="successMessage"
          class="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
        >
          <CheckCircle class="w-4 h-4 shrink-0" /> {{ successMessage }}
        </div>

        <button
          v-if="clickedCoords"
          type="button"
          @click="saveAsDefaultCenter"
          class="px-4 py-1.5 bg-[#0A1128] hover:bg-black text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-sm cursor-pointer border-0"
        >
          Set Pin as Default Center
        </button>

        <button
          type="button"
          @click="refreshRiders"
          :disabled="isLoadingLiveRiders"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-black uppercase tracking-wider rounded-xl transition cursor-pointer disabled:opacity-50"
          title="Sync live rider positions"
        >
          <RefreshCw :class="{ 'animate-spin': isLoadingLiveRiders }" class="w-3.5 h-3.5" />
          <span>Sync</span>
        </button>

        <div class="flex items-center space-x-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          <span class="text-[10px] font-black tracking-wider uppercase text-emerald-700">Click Map to Re-anchor</span>
        </div>
      </div>
    </div>

    <!-- Unframed Map Canvas -->
    <div class="w-full h-[72vh] min-h-[600px] overflow-hidden border border-gray-200 relative cursor-crosshair">
      <div ref="mapContainer" class="w-full h-full z-10"></div>
    </div>
  </div>
</template>