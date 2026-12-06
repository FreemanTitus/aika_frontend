<!-- pages/admin/tracking.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import AdminLiveMap from '~/components/AdminLiveMap.vue'
import { useAdminSocket } from '~/composables/useAdminSocket'
import { useRiderTracker, type LiveRiderItem } from '~/composables/useRiderTracker'
import { RefreshCw, Radio } from '@lucide/vue'

definePageMeta({ layout: 'admin', middleware: 'auth' })

const liveMapRef = ref<any>(null)
const selectedHubId = ref<string>('')
const activeOnly = ref<boolean>(false)

const { isConnected: isAdminSocketConnected, riderLocationPayload } = useAdminSocket()
const {
  liveRiders,
  isLoadingLiveRiders,
  fetchLiveRiders,
  upsertLiveRider,
} = useRiderTracker()

const uniqueLiveRiders = computed(() => {
  const map = new Map<number, LiveRiderItem>()
  for (const r of liveRiders.value) {
    const id = Number(r.rider_id)
    if (!Number.isNaN(id)) {
      map.set(id, { ...r, rider_id: id })
    }
  }
  return Array.from(map.values())
})

const activeFleetCount = computed(
  () =>
    uniqueLiveRiders.value.filter(
      (r) => !r.is_stale && (r.status || '').toLowerCase() !== 'offline'
    ).length
)

const hubOptions = computed(() => {
  const seen = new Map<string, string>()
  for (const r of uniqueLiveRiders.value) {
    if (r.base_location_id != null && r.base_location) {
      seen.set(String(r.base_location_id), r.base_location)
    }
  }
  return Array.from(seen.entries()).map(([id, name]) => ({ id, name }))
})

const syncInitialRiders = async () => {
  const list = await fetchLiveRiders({
    hubId: selectedHubId.value || null,
    activeOnly: activeOnly.value,
  })
  if (liveMapRef.value) {
    for (const rider of list) {
      liveMapRef.value.updateRiderPosition(
        Number(rider.rider_id),
        Number(rider.latitude),
        Number(rider.longitude),
        rider.rider_name,
        {
          status: rider.status,
          hub: rider.base_location,
          isStale: Boolean(rider.is_stale),
          animate: false,
        }
      )
    }
  }
}

onMounted(async () => {
  await syncInitialRiders()
})

watch([selectedHubId, activeOnly], async () => {
  await syncInitialRiders()
})

// Watcher: Catch live coordinate transmissions from ANY active rider in the fleet
watch(riderLocationPayload, (locationUpdate) => {
  if (!locationUpdate) return

  const {
    rider_id,
    latitude,
    longitude,
    rider_name,
    status,
    rider_status,
    base_location_id,
    base_location,
    updated_at,
  } = locationUpdate

  if (rider_id == null || latitude == null || longitude == null) return

  if (
    selectedHubId.value &&
    base_location_id != null &&
    String(base_location_id) !== String(selectedHubId.value)
  ) {
    return
  }

  const numericRiderId = Number(rider_id)
  if (Number.isNaN(numericRiderId)) return

  const nextStatus = status || rider_status || 'available'

  upsertLiveRider({
    rider_id: numericRiderId,
    rider_name: rider_name || `Agent #${numericRiderId}`,
    status: nextStatus,
    base_location_id: base_location_id ?? null,
    base_location: base_location ?? null,
    latitude: Number(latitude),
    longitude: Number(longitude),
    updated_at: updated_at || new Date().toISOString(),
  })

  if (liveMapRef.value) {
    liveMapRef.value.updateRiderPosition(
      numericRiderId,
      Number(latitude),
      Number(longitude),
      rider_name,
      {
        status: nextStatus,
        hub: base_location ?? null,
        isStale: false,
        animate: true,
      }
    )
  }
})

const focusRider = (rider: LiveRiderItem) => {
  if (!liveMapRef.value) return
  liveMapRef.value.updateRiderPosition(
    Number(rider.rider_id),
    Number(rider.latitude),
    Number(rider.longitude),
    rider.rider_name,
    {
      status: rider.status,
      hub: rider.base_location,
      isStale: Boolean(rider.is_stale),
      animate: false,
    }
  )
}
</script>

<template>
  <div class="min-h-screen bg-gray-50/50 px-4 py-5 sm:px-6 lg:px-8 text-left">
    <div class="w-full max-w-none space-y-4">
      <!-- Clean Stacked Toolbar (Never Overlaps Map or Telemetry Header) -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-gray-100 rounded-2xl px-5 py-3.5 shadow-2xs">
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 class="text-xl font-black text-gray-900 tracking-tight">
            Fleet Live Tracking Map
          </h1>
          <p class="text-xs text-gray-500 font-medium">
            <span class="font-bold text-emerald-700">{{ activeFleetCount }} Active</span> /
            <span class="font-bold text-gray-700">{{ uniqueLiveRiders.length }} Tracked</span>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            v-model="selectedHubId"
            class="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-bold text-[#0A1128] outline-none"
          >
            <option value="">All Hubs</option>
            <option v-for="hub in hubOptions" :key="hub.id" :value="hub.id">
              {{ hub.name }}
            </option>
          </select>

          <button
            type="button"
            @click="activeOnly = !activeOnly"
            :class="
              activeOnly
                ? 'bg-[#0A1128] text-[#D4F53C]'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            "
            class="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black uppercase tracking-wider transition cursor-pointer"
          >
            <Radio class="w-3.5 h-3.5" />
            <span>{{ activeOnly ? 'Active Only' : 'All Riders' }}</span>
          </button>

          <button
            type="button"
            @click="syncInitialRiders"
            :disabled="isLoadingLiveRiders"
            class="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-gray-700 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw :class="{ 'animate-spin': isLoadingLiveRiders }" class="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <!-- Rider Filter Pills (Only shown when riders are present, zero empty space when 0) -->
      <div v-if="uniqueLiveRiders.length" class="flex flex-wrap items-center gap-2">
        <button
          v-for="rider in uniqueLiveRiders"
          :key="rider.rider_id"
          type="button"
          @click="focusRider(rider)"
          class="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white hover:border-[#0A1128] px-3.5 py-1.5 text-xs font-bold text-[#0A1128] shadow-2xs transition cursor-pointer"
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="
              rider.is_stale
                ? 'bg-rose-500'
                : (rider.status || '').toLowerCase() === 'offline'
                  ? 'bg-slate-400'
                  : 'bg-emerald-500'
            "
          />
          <span>{{ rider.rider_name }}</span>
          <span v-if="rider.base_location" class="text-[10px] text-gray-400 font-semibold">
            · {{ rider.base_location }}
          </span>
        </button>
      </div>

      <!-- Full-Width Telemetry Grid & Map -->
      <AdminLiveMap
        ref="liveMapRef"
        :hub-id="selectedHubId || null"
        :active-only="activeOnly"
        :auto-connect="false"
        :socket-connected="isAdminSocketConnected"
      />
    </div>
  </div>
</template>