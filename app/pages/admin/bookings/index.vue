<!-- pages/admin/bookings/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useNuxtApp } from '#app'
import { Bike, Package, RefreshCw, Loader2, Search, XCircle, UserCheck, X, CheckCircle2 } from '@lucide/vue'

definePageMeta({ layout: 'admin', middleware: 'auth' })

const { $api } = useNuxtApp()

interface AdminBooking {
  booking_type: 'ride' | 'delivery' | string
  booking_reference: string
  status: string
  status_label?: string
  customer_name?: string | null
  customer_phone?: string | null
  pickup_address: string
  dropoff_address: string
  fare_amount: number
  assigned_rider_name?: string | null
  assigned_rider_phone?: string | null
  is_paid?: boolean
  created_at: string
}

interface RiderOption {
  id: string | number
  full_name: string
  phone_number?: string
  is_active?: boolean
}

const bookings = ref<AdminBooking[]>([])
const riders = ref<RiderOption[]>([])
const pending = ref(true)
const loadError = ref('')
const statusFilter = ref('')
const typeFilter = ref('')
const searchQuery = ref('')

const assignTarget = ref<AdminBooking | null>(null)
const selectedRiderId = ref('')
const isAssigning = ref(false)
const cancellingRef = ref<string | null>(null)
const notice = ref<{ message: string; type: 'success' | 'error' } | null>(null)

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending assignment' },
  { value: 'assigned', label: 'Rider assigned' },
  { value: 'in_transit', label: 'In transit' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
]

const showNotice = (message: string, type: 'success' | 'error' = 'success') => {
  notice.value = { message, type }
  setTimeout(() => {
    if (notice.value?.message === message) notice.value = null
  }, 4000)
}

const fetchBookings = async () => {
  pending.value = true
  loadError.value = ''
  try {
    const params: Record<string, string> = {}
    if (statusFilter.value) params.status = statusFilter.value
    if (typeFilter.value) params.booking_type = typeFilter.value
    const res: any = await $api('/api/v1/admin/bookings', { params })
    bookings.value = res?.data || []
  } catch (err: any) {
    loadError.value = apiErrorMessage(err, 'Failed to load bookings.')
  } finally {
    pending.value = false
  }
}

const fetchRiders = async () => {
  try {
    const res: any = await $api('/api/v1/admin/riders')
    riders.value = (Array.isArray(res) ? res : res?.data || []).filter((r: RiderOption) => r.is_active !== false)
  } catch {
    riders.value = []
  }
}

const filteredBookings = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return bookings.value
  return bookings.value.filter((b) =>
    [b.booking_reference, b.customer_name, b.customer_phone, b.pickup_address, b.dropoff_address, b.assigned_rider_name]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q))
  )
})

const canManage = (b: AdminBooking) => ['pending', 'assigned'].includes((b.status || '').toLowerCase())

const openAssign = (b: AdminBooking) => {
  assignTarget.value = b
  selectedRiderId.value = ''
  if (!riders.value.length) fetchRiders()
}

const submitAssign = async () => {
  if (!assignTarget.value || !selectedRiderId.value || isAssigning.value) return
  isAssigning.value = true
  const ref = assignTarget.value.booking_reference
  try {
    await $api(`/api/v1/admin/bookings/${encodeURIComponent(ref)}/assign`, {
      method: 'POST',
      body: { rider_id: String(selectedRiderId.value) }
    })
    showNotice(`Booking #${ref} assigned.`)
    assignTarget.value = null
    await fetchBookings()
  } catch (err: any) {
    if (apiStatus(err) !== 401) showNotice(apiErrorMessage(err, 'Unable to assign this booking.'), 'error')
  } finally {
    isAssigning.value = false
  }
}

const cancelBooking = async (b: AdminBooking) => {
  if (cancellingRef.value) return
  if (!window.confirm(`Cancel booking #${b.booking_reference}?${b.is_paid ? ' A refund request will be opened.' : ''}`)) return
  cancellingRef.value = b.booking_reference
  try {
    await $api(`/api/v1/admin/bookings/${encodeURIComponent(b.booking_reference)}/cancel`, { method: 'POST' })
    showNotice(`Booking #${b.booking_reference} cancelled.`)
    await fetchBookings()
  } catch (err: any) {
    if (apiStatus(err) !== 401) showNotice(apiErrorMessage(err, 'Unable to cancel this booking.'), 'error')
  } finally {
    cancellingRef.value = null
  }
}

const formatMoney = (v: number) => '₦' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
const formatDate = (iso: string) => (iso ? new Date(iso).toLocaleString() : '')

const statusClass = (status: string) => {
  const s = (status || '').toLowerCase()
  if (s === 'completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (s === 'in_transit') return 'bg-sky-50 text-sky-700 border-sky-200'
  if (s === 'assigned') return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  if (s === 'cancelled') return 'bg-rose-50 text-rose-700 border-rose-200'
  return 'bg-amber-50 text-amber-700 border-amber-200'
}

onMounted(() => {
  fetchBookings()
  fetchRiders()
})
</script>

<template>
  <div class="min-h-screen bg-gray-50/50 p-6 lg:p-10 text-left">
    <div class="max-w-7xl mx-auto space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-black text-gray-900 tracking-tight">Ride &amp; Package Bookings</h1>
          <p class="text-xs text-gray-500 font-medium mt-0.5">Assign riders to pending bookings, reassign, or cancel.</p>
        </div>
        <button
          @click="fetchBookings"
          :disabled="pending"
          class="bg-white border border-gray-200 text-gray-700 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:bg-gray-50 cursor-pointer outline-none shrink-0"
        >
          <RefreshCw :class="{ 'animate-spin': pending }" class="w-4 h-4 text-indigo-600" />
          Refresh
        </button>
      </div>

      <transition name="fade">
        <div
          v-if="notice"
          :class="notice.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'"
          class="p-4 rounded-2xl text-white text-xs font-black uppercase tracking-wider flex items-center justify-between"
        >
          <span>{{ notice.message }}</span>
          <button @click="notice = null" class="text-white bg-transparent border-0 cursor-pointer font-bold">&times;</button>
        </div>
      </transition>

      <div class="flex flex-col lg:flex-row gap-3 lg:items-center">
        <select
          v-model="statusFilter"
          @change="fetchBookings"
          class="bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-700 outline-none"
        >
          <option v-for="o in STATUS_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <select
          v-model="typeFilter"
          @change="fetchBookings"
          class="bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-700 outline-none"
        >
          <option value="">Rides &amp; packages</option>
          <option value="ride">Rides</option>
          <option value="delivery">Packages</option>
        </select>
        <div class="bg-white border border-gray-200 rounded-xl px-4 py-2.5 flex items-center gap-3 lg:w-80">
          <Search :size="16" class="text-gray-400 shrink-0" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Reference, customer, address..."
            class="w-full text-xs font-semibold text-gray-800 outline-none bg-transparent placeholder:text-gray-400"
          />
        </div>
      </div>

      <div v-if="pending && !bookings.length" class="py-24 text-center bg-white border border-gray-100 rounded-3xl">
        <Loader2 class="w-8 h-8 animate-spin mx-auto text-indigo-600" />
      </div>
      <div v-else-if="loadError" class="py-16 text-center bg-white border border-rose-100 rounded-3xl text-xs font-bold text-rose-600">
        {{ loadError }}
      </div>

      <div v-else class="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-gray-50/75 text-gray-400 uppercase text-[10px] font-black tracking-wider border-b border-gray-100">
                <th class="py-4 px-6">Booking</th>
                <th class="py-4 px-6">Route</th>
                <th class="py-4 px-6">Fare</th>
                <th class="py-4 px-6">Rider</th>
                <th class="py-4 px-6">Status</th>
                <th class="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 font-semibold text-gray-700">
              <tr v-for="b in filteredBookings" :key="b.booking_reference" class="hover:bg-indigo-50/20 transition-colors align-top">
                <td class="py-4 px-6">
                  <div class="flex items-start gap-2">
                    <Bike v-if="b.booking_type === 'ride'" :size="16" class="text-indigo-600 mt-0.5" />
                    <Package v-else :size="16" class="text-emerald-600 mt-0.5" />
                    <div>
                      <p class="font-mono font-black text-gray-900">#{{ b.booking_reference }}</p>
                      <p class="text-[11px] text-gray-400 font-medium">{{ b.customer_name }} • {{ b.customer_phone }}</p>
                      <p class="text-[10px] text-gray-300 font-medium">{{ formatDate(b.created_at) }}</p>
                    </div>
                  </div>
                </td>
                <td class="py-4 px-6 max-w-[260px]">
                  <p class="truncate"><span class="text-gray-400">From</span> {{ b.pickup_address }}</p>
                  <p class="truncate"><span class="text-gray-400">To</span> {{ b.dropoff_address }}</p>
                </td>
                <td class="py-4 px-6 font-mono font-black text-gray-900">
                  {{ formatMoney(b.fare_amount) }}
                  <span
                    :class="b.is_paid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-50 text-gray-500 border-gray-200'"
                    class="ml-1 px-2 py-0.5 rounded-lg border text-[9px] font-black uppercase tracking-wider"
                  >{{ b.is_paid ? 'Paid' : 'Unpaid' }}</span>
                </td>
                <td class="py-4 px-6">
                  <template v-if="b.assigned_rider_name">
                    <p class="font-black text-gray-900">{{ b.assigned_rider_name }}</p>
                    <p class="text-[11px] text-gray-400 font-medium">{{ b.assigned_rider_phone }}</p>
                  </template>
                  <span v-else class="text-gray-400">Unassigned</span>
                </td>
                <td class="py-4 px-6">
                  <span :class="statusClass(b.status)" class="px-3 py-1 rounded-xl border text-[10px] font-black uppercase tracking-wider">
                    {{ b.status_label || b.status }}
                  </span>
                </td>
                <td class="py-4 px-6">
                  <div v-if="canManage(b)" class="flex justify-end gap-2">
                    <button
                      @click="openAssign(b)"
                      class="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black uppercase rounded-xl flex items-center gap-1.5 cursor-pointer outline-none border-0"
                    >
                      <UserCheck :size="13" />
                      {{ b.assigned_rider_name ? 'Reassign' : 'Assign' }}
                    </button>
                    <button
                      @click="cancelBooking(b)"
                      :disabled="cancellingRef === b.booking_reference"
                      class="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-black uppercase rounded-xl flex items-center gap-1.5 cursor-pointer outline-none border-0 disabled:opacity-50"
                    >
                      <Loader2 v-if="cancellingRef === b.booking_reference" class="w-3.5 h-3.5 animate-spin" />
                      <XCircle v-else :size="13" />
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!filteredBookings.length">
                <td colspan="6" class="py-20 text-center text-gray-400 font-bold uppercase tracking-wider">No bookings match the filters.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="assignTarget" class="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40" @click="assignTarget = null"></div>
      <div class="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-5">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="text-base font-black text-gray-900">Assign rider</h3>
            <p class="text-[11px] text-gray-500 font-medium">Booking #{{ assignTarget.booking_reference }}</p>
          </div>
          <button @click="assignTarget = null" class="bg-transparent border-0 cursor-pointer text-gray-400 hover:text-gray-700">
            <X :size="18" />
          </button>
        </div>

        <select
          v-model="selectedRiderId"
          class="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-3 text-xs font-bold text-gray-800 outline-none"
        >
          <option value="" disabled>Select a rider</option>
          <option v-for="r in riders" :key="String(r.id)" :value="String(r.id)">
            {{ r.full_name }}{{ r.phone_number ? ` • ${r.phone_number}` : '' }}
          </option>
        </select>

        <button
          @click="submitAssign"
          :disabled="!selectedRiderId || isAssigning"
          class="w-full py-3.5 bg-[#0A1128] text-white text-xs font-black rounded-2xl flex items-center justify-center gap-2 cursor-pointer outline-none border-0 disabled:opacity-50"
        >
          <Loader2 v-if="isAssigning" class="w-4 h-4 animate-spin" />
          <CheckCircle2 v-else :size="14" />
          Confirm assignment
        </button>
      </div>
    </div>
  </div>
</template>
