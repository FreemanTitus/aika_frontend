<!-- pages/customer/bookings/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useCookie, useRuntimeConfig, useNuxtApp } from '#app'
import {
  RefreshCw,
  MapPin,
  Bike,
  Package,
  Calendar,
  ArrowLeft,
  Phone,
  Copy,
  Check,
  Navigation,
  Plus,
  Wallet,
  Search,
  Route,
  XCircle,
  Star,
  RotateCcw,
  Loader2,
  CreditCard,
  X
} from '@lucide/vue'

definePageMeta({
  layout: 'customer',
  middleware: 'auth'
})

const route = useRoute()
const config = useRuntimeConfig()
const apiBase = (config.public.apiBase || '').replace(/\/+$/, '')
const DISPATCH_PREFIX = '/api/v1/dispatch'

const authToken = useCookie('auth_token')
const { $api } = useNuxtApp()

interface BookingItem {
  booking_reference: string
  status: string
  status_label?: string
  fare_amount: number | string
  distance_km?: number | string | null
  pickup_address: string
  dropoff_address: string
  receiver_name?: string | null
  receiver_phone?: string | null
  package_description?: string | null
  is_cash_on_delivery?: boolean
  cod_amount?: number | string
  assigned_rider_id?: number | string | null
  assigned_rider_name?: string | null
  assigned_rider_phone?: string | null
  is_paid?: boolean
  created_at: string
  booking_type: 'ride' | 'package' | 'package_delivery' | 'delivery' | string
}

const bookings = ref<BookingItem[]>([])
const pending = ref<boolean>(true)
const error = ref<any>(null)
const selectedFilter = ref<'all' | 'package' | 'ride'>('all')
const searchQuery = ref<string>('')
const copiedRef = ref<string | null>(null)
const cancellingRef = ref<string | null>(null)
const payingRef = ref<string | null>(null)
const paidByRef = ref<Record<string, boolean>>({})

// Live tracking state (top lookup + per-card inline tracker)
const trackInput = ref<string>(
  typeof route.query.ref === 'string' ? route.query.ref.trim() : ''
)
const activeTrackedRef = ref<string | null>(null)
const trackingRef = ref<string | null>(null)
const trackError = ref<string>('')
const trackedBooking = ref<any | null>(null)

// Rider review modal state
const reviewTarget = ref<BookingItem | null>(null)
const reviewForm = ref({ rating: 5, comment: '' })
const isSubmittingReview = ref(false)

// Transient notification banner state
const notification = ref<{ message: string; type: 'success' | 'error' } | null>(null)

const showPopup = (message: string, type: 'success' | 'error' = 'success') => {
  notification.value = { message, type }
  setTimeout(() => {
    if (notification.value?.message === message) {
      notification.value = null
    }
  }, 4000)
}

const isRideBooking = (item: BookingItem): boolean =>
  String(item?.booking_type || '').toLowerCase() === 'ride'

const rideCount = computed(() => bookings.value.filter(isRideBooking).length)
const packageCount = computed(() => bookings.value.filter((item) => !isRideBooking(item)).length)
const activeTransitCount = computed(
  () =>
    bookings.value.filter((item) =>
      ['pending', 'assigned', 'in_transit'].includes((item.status || '').toLowerCase())
    ).length
)

const filteredBookings = computed(() => {
  let list = bookings.value
  if (selectedFilter.value === 'ride') {
    list = list.filter(isRideBooking)
  } else if (selectedFilter.value === 'package') {
    list = list.filter((item) => !isRideBooking(item))
  }

  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return list

  return list.filter((item) =>
    [
      item.booking_reference,
      item.pickup_address,
      item.dropoff_address,
      item.receiver_name,
      item.assigned_rider_name,
      item.package_description
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q))
  )
})

const copyReference = async (refCode: string) => {
  if (!refCode || typeof navigator === 'undefined') return
  try {
    await navigator.clipboard.writeText(refCode)
    copiedRef.value = refCode
    setTimeout(() => {
      if (copiedRef.value === refCode) copiedRef.value = null
    }, 2000)
  } catch {
    // Ignore clipboard failure
  }
}

const statusStepIndex = (status: string): number => {
  const s = (status || '').toLowerCase()
  if (s === 'pending') return 0
  if (s === 'assigned') return 1
  if (s === 'in_transit') return 2
  if (s === 'completed' || s === 'delivered') return 3
  return -1
}

const trackBookingByRef = async (refCode: string, toggleIfSame = false) => {
  const cleanRef = (refCode || '').trim()
  if (!cleanRef) {
    trackError.value = 'Enter a 15-digit booking reference to track.'
    return
  }

  if (toggleIfSame && activeTrackedRef.value === cleanRef) {
    activeTrackedRef.value = null
    trackedBooking.value = null
    trackError.value = ''
    return
  }

  trackInput.value = cleanRef
  activeTrackedRef.value = cleanRef
  trackingRef.value = cleanRef
  trackError.value = ''
  trackedBooking.value = null

  try {
    const res: any = await $fetch(
      `${apiBase}${DISPATCH_PREFIX}/track/${encodeURIComponent(cleanRef)}`,
      {
        method: 'GET',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      }
    )
    trackedBooking.value = res
  } catch (err: any) {
    trackError.value =
      err?.data?.message ||
      err?.data?.detail ||
      'No ride or package delivery found for that reference.'
  } finally {
    trackingRef.value = null
  }
}

// Fetch unified bookings from backend
const fetchBookings = async () => {
  pending.value = true
  error.value = null

  try {
    const res: any = await $fetch(`${apiBase}/api/v1/customer/bookings-list`, {
      method: 'GET',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
      }
    })
    bookings.value = res?.data || res || []
    hydratePaymentState()
  } catch (err: any) {
    console.error('Bookings fetch error:', err)
    error.value = err
    showPopup(err?.data?.detail || err?.data?.message || 'Failed to load bookings history.', 'error')
  } finally {
    pending.value = false
  }
}

const isPaid = (item: BookingItem): boolean | undefined =>
  item.is_paid ?? paidByRef.value[item.booking_reference]

const isActiveStatus = (status: string): boolean =>
  ['pending', 'assigned', 'in_transit'].includes((status || '').toLowerCase())

const canCancel = (item: BookingItem): boolean =>
  ['pending', 'assigned'].includes((item.status || '').toLowerCase())

const canPay = (item: BookingItem): boolean =>
  isActiveStatus(item.status) && isPaid(item) !== true && Number(item.fare_amount) > 0

const hydratePaymentState = async () => {
  const targets = bookings.value
    .filter((item) => isActiveStatus(item.status) && item.is_paid === undefined)
    .slice(0, 12)
  const results = await Promise.allSettled(
    targets.map((item) => $api<any>(`${DISPATCH_PREFIX}/track/${encodeURIComponent(item.booking_reference)}`))
  )
  const next = { ...paidByRef.value }
  results.forEach((result, index) => {
    const target = targets[index]
    if (target && result.status === 'fulfilled') next[target.booking_reference] = !!result.value?.is_paid
  })
  paidByRef.value = next
}

const payBooking = async (item: BookingItem) => {
  if (payingRef.value) return
  payingRef.value = item.booking_reference

  try {
    const res: any = await $api(`${DISPATCH_PREFIX}/pay/${encodeURIComponent(item.booking_reference)}`, {
      method: 'POST'
    })
    if (res?.checkout_url) {
      window.location.href = res.checkout_url
      return
    }
    showPopup('Could not start the payment. Please try again.', 'error')
  } catch (err: any) {
    const status = apiStatus(err)
    if (status === 400 && /already been paid/i.test(String(err?.data?.message || ''))) {
      paidByRef.value = { ...paidByRef.value, [item.booking_reference]: true }
      showPopup('This booking has already been paid for.', 'success')
    } else if (status !== 401) {
      showPopup(apiErrorMessage(err, 'Unable to start payment for this booking.'), 'error')
    }
  } finally {
    payingRef.value = null
  }
}

const cancelPendingBooking = async (item: BookingItem) => {
  if (cancellingRef.value) return
  cancellingRef.value = item.booking_reference
  const wasPaid = isPaid(item) === true

  try {
    await $api(`${DISPATCH_PREFIX}/cancel/${encodeURIComponent(item.booking_reference)}`, { method: 'POST' })
    showPopup(
      wasPaid
        ? `Booking #${item.booking_reference} cancelled. A refund request has been opened for review.`
        : `Booking #${item.booking_reference} cancelled.`,
      'success'
    )
    await fetchBookings()
  } catch (err: any) {
    if (apiStatus(err) !== 401) {
      showPopup(apiErrorMessage(err, 'Unable to cancel this booking.'), 'error')
    }
  } finally {
    cancellingRef.value = null
  }
}

const openReviewModal = (item: BookingItem) => {
  if (!item.assigned_rider_id) return
  reviewTarget.value = item
  reviewForm.value = { rating: 5, comment: '' }
}

const submitRiderReview = async () => {
  if (!reviewTarget.value?.assigned_rider_id || isSubmittingReview.value) return
  isSubmittingReview.value = true

  try {
    const res: any = await $fetch(
      `${apiBase}/api/v1/customer/rider/${reviewTarget.value.assigned_rider_id}/review`,
      {
        method: 'POST',
        headers: {
          'ngrok-skip-browser-warning': 'true',
          ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
        },
        body: reviewForm.value
      }
    )
    showPopup(res?.message || 'Rider review submitted. Thank you!', 'success')
    reviewTarget.value = null
  } catch (err: any) {
    showPopup(err?.data?.detail || 'Could not submit rider review.', 'error')
  } finally {
    isSubmittingReview.value = false
  }
}

onMounted(async () => {
  await fetchBookings()
  if (trackInput.value) {
    await trackBookingByRef(trackInput.value)
  }
})

const formatStatusLabel = (item: BookingItem): string => {
  if (item.status_label) return item.status_label
  const s = (item.status || '').toLowerCase()
  if (s === 'pending') return 'Searching for Rider'
  if (s === 'assigned') return 'Rider Assigned'
  if (s === 'in_transit') return 'In Transit'
  if (s === 'completed' || s === 'delivered') return 'Completed'
  if (s === 'cancelled' || s === 'failed') return 'Cancelled'
  return item.status || 'Pending'
}

const getStatusBadgeClass = (status: string) => {
  const s = (status || '').toLowerCase()
  if (s === 'completed' || s === 'delivered') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (s === 'in_transit') return 'bg-sky-100 text-sky-800 border-sky-200'
  if (s === 'assigned') return 'bg-indigo-100 text-indigo-800 border-indigo-200'
  if (s === 'cancelled' || s === 'failed') return 'bg-rose-100 text-rose-800 border-rose-200'
  return 'bg-amber-100 text-amber-800 border-amber-200'
}

const isTerminalStatus = (status: string) => {
  const s = (status || '').toLowerCase()
  return ['completed', 'delivered', 'cancelled', 'failed'].includes(s)
}
</script>

<template>
  <div class="max-w-3xl mx-auto py-8 sm:py-10 px-4 sm:px-6 font-sans text-[#0A1128] text-left selection:bg-[#D4F53C] selection:text-[#0A1128]">
    <div class="space-y-6">
      <!-- Popup Banner Notification -->
      <transition
        enter-active-class="transform transition duration-300 ease-out"
        enter-from-class="-translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="notification"
          :class="notification.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'"
          class="p-4 rounded-2xl shadow-xl flex items-center justify-between text-xs font-black uppercase tracking-wider"
        >
          <span>{{ notification.message }}</span>
          <button
            type="button"
            @click="notification = null"
            class="text-white font-bold ml-2 hover:opacity-70 cursor-pointer border-0 bg-transparent"
          >
            &times;
          </button>
        </div>
      </transition>

      <!-- Hero Header Card (Orders & purchases style) -->
      <div class="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#070d1f] via-[#0b1530] to-[#081024] text-white p-6 sm:p-8 shadow-2xl border border-white/10">
        <!-- Soft radial glow orbs -->
        <div class="pointer-events-none absolute -top-20 right-14 h-52 w-52 rounded-full bg-emerald-400/10 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-[#D4F53C]/10 blur-3xl"></div>

        <div class="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div class="space-y-3 max-w-lg">
            <span class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-slate-200">
              <span class="h-1.5 w-1.5 rounded-full bg-[#D4F53C]"></span>
              Your Mobility &amp; Logistics
            </span>

            <h1 class="text-2xl sm:text-4xl font-black tracking-tight text-white">
              My Bookings History
            </h1>

            <p class="text-xs sm:text-sm font-medium leading-relaxed text-slate-300">
              Track your ride hails and package delivery dispatches, check live rider status, and review completed trips.
            </p>
          </div>

          <div class="flex flex-wrap sm:flex-col items-end gap-2.5 shrink-0">
            <div class="flex items-center gap-2.5">
              <button
                type="button"
                @click="fetchBookings"
                :disabled="pending"
                class="h-11 w-11 rounded-2xl border border-white/15 bg-white/[0.06] hover:bg-white/15 text-white flex items-center justify-center transition active:scale-95 disabled:opacity-50 cursor-pointer outline-none"
                title="Refresh Bookings"
              >
                <RefreshCw :class="{ 'animate-spin': pending }" class="w-4 h-4" />
              </button>

              <NuxtLink
                to="/customer/dashboard"
                class="h-11 px-4 rounded-2xl border border-white/15 bg-white/[0.06] hover:bg-white/15 text-white text-[11px] font-black uppercase tracking-wider no-underline inline-flex items-center gap-2 transition"
              >
                <ArrowLeft class="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </NuxtLink>
            </div>

            <NuxtLink
              to="/dispatch"
              class="h-11 px-5 rounded-2xl bg-[#D4F53C] hover:bg-[#c7ea2d] text-[#0A1128] text-[11px] font-black uppercase tracking-wider no-underline inline-flex items-center gap-2 shadow-lg shadow-[#D4F53C]/10 transition"
            >
              <Plus class="w-4 h-4" />
              <span>New Dispatch</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Divider & Bottom KPI Summary -->
        <div class="relative z-10 mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-8 sm:gap-12">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
              Active in Transit
            </p>
            <p class="mt-1 font-mono text-xl sm:text-2xl font-black text-white">
              {{ activeTransitCount }}
            </p>
          </div>

          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
              Total Bookings
            </p>
            <p class="mt-1 font-mono text-xl sm:text-2xl font-black text-[#D4F53C]">
              {{ bookings.length }}
            </p>
          </div>
        </div>
      </div>

      <!-- Direct Live Reference Lookup Bar -->
      <div class="bg-white p-5 sm:p-6 rounded-[28px] border border-gray-100 shadow-sm space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D4F53C]/40 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#0A1128]">
              Live Status
            </span>
            <h2 class="text-sm font-black text-[#0A1128] mt-1">Track by Reference Code</h2>
          </div>
          <button
            v-if="activeTrackedRef"
            type="button"
            @click="activeTrackedRef = null; trackedBooking = null; trackError = ''"
            class="text-[11px] font-bold text-gray-400 hover:text-[#0A1128] cursor-pointer border-0 bg-transparent self-start sm:self-auto"
          >
            Hide tracker
          </button>
        </div>

        <form @submit.prevent="trackBookingByRef(trackInput)" class="flex gap-2">
          <div class="relative flex-1">
            <Search class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              v-model="trackInput"
              type="text"
              placeholder="Enter 15-digit booking reference (e.g. 692625958872702)"
              class="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pr-3 pl-10 font-mono text-xs font-bold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
            />
          </div>
          <button
            type="submit"
            :disabled="trackingRef === trackInput.trim()"
            class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-0 bg-[#0A1128] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#D4F53C] transition hover:bg-[#16224a] disabled:opacity-60"
          >
            <Loader2 v-if="trackingRef && trackingRef === trackInput.trim()" class="h-4 w-4 animate-spin" />
            <span v-else>Track</span>
          </button>
        </form>

        <div
          v-if="trackError && activeTrackedRef === trackInput.trim()"
          class="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700"
        >
          {{ trackError }}
        </div>

        <div
          v-if="trackedBooking && activeTrackedRef === trackedBooking.booking_reference"
          class="rounded-2xl border border-gray-200 bg-gray-50/80 p-4 space-y-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[10px] font-black uppercase tracking-wider text-gray-400">
                {{ trackedBooking.booking_type === 'ride' ? 'Passenger Ride' : 'Package Delivery' }}
              </p>
              <p class="font-mono text-xs font-black text-[#0A1128]">#{{ trackedBooking.booking_reference }}</p>
            </div>
            <span
              :class="getStatusBadgeClass(trackedBooking.status)"
              class="rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider"
            >
              {{ formatStatusLabel(trackedBooking) }}
            </span>
          </div>

          <!-- 4-Step Progress Bar -->
          <div v-if="statusStepIndex(trackedBooking.status) >= 0" class="grid grid-cols-4 gap-1.5">
            <div
              v-for="(stepLabel, idx) in ['Pending', 'Assigned', 'In Transit', 'Delivered']"
              :key="stepLabel"
              class="space-y-1"
            >
              <div
                :class="idx <= statusStepIndex(trackedBooking.status) ? 'bg-emerald-500' : 'bg-gray-200'"
                class="h-1.5 w-full rounded-full transition-colors"
              ></div>
              <p
                :class="idx <= statusStepIndex(trackedBooking.status) ? 'text-[#0A1128]' : 'text-gray-400'"
                class="text-[9px] font-extrabold"
              >
                {{ stepLabel }}
              </p>
            </div>
          </div>

          <div class="space-y-1.5 border-t border-gray-200/80 pt-3 text-xs">
            <p class="font-semibold text-gray-700">
              <span class="font-bold text-gray-400">From:</span> {{ trackedBooking.pickup_address }}
            </p>
            <p class="font-semibold text-gray-700">
              <span class="font-bold text-gray-400">To:</span> {{ trackedBooking.dropoff_address }}
            </p>
            <p class="font-mono font-black text-[#0A1128]">
              Fare: ₦{{ Number(trackedBooking.fare_amount || 0).toLocaleString() }}
              <span v-if="trackedBooking.is_cash_on_delivery" class="ml-2 text-amber-700">
                • COD: ₦{{ Number(trackedBooking.cod_amount || 0).toLocaleString() }}
              </span>
            </p>
          </div>

          <div
            v-if="trackedBooking.assigned_rider_name"
            class="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5"
          >
            <div>
              <p class="text-[10px] font-black uppercase tracking-wider text-indigo-500">Assigned Rider</p>
              <p class="text-xs font-black text-[#0A1128]">{{ trackedBooking.assigned_rider_name }}</p>
            </div>
            <a
              v-if="trackedBooking.assigned_rider_phone"
              :href="`tel:${trackedBooking.assigned_rider_phone}`"
              class="inline-flex items-center gap-1 rounded-lg bg-[#0A1128] px-3 py-1.5 text-[11px] font-bold text-[#D4F53C] no-underline"
            >
              <Phone class="h-3 w-3" /> Call
            </a>
          </div>
        </div>
      </div>

      <!-- Bookings List Container -->
      <div class="bg-white p-6 sm:p-8 rounded-[32px] border border-gray-100 shadow-sm space-y-6">
        <div class="space-y-4 border-b border-gray-100 pb-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                @click="selectedFilter = 'all'"
                :class="selectedFilter === 'all' ? 'bg-[#0A1128] text-[#D4F53C]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'"
                class="px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0 outline-none"
              >
                All ({{ bookings.length }})
              </button>
              <button
                type="button"
                @click="selectedFilter = 'package'"
                :class="selectedFilter === 'package' ? 'bg-[#0A1128] text-[#D4F53C]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'"
                class="px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0 outline-none"
              >
                Packages ({{ packageCount }})
              </button>
              <button
                type="button"
                @click="selectedFilter = 'ride'"
                :class="selectedFilter === 'ride' ? 'bg-[#0A1128] text-[#D4F53C]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'"
                class="px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0 outline-none"
              >
                Rides ({{ rideCount }})
              </button>
            </div>

            <span class="text-[11px] font-bold text-gray-400">
              Showing {{ filteredBookings.length }} {{ filteredBookings.length === 1 ? 'entry' : 'entries' }}
            </span>
          </div>

          <!-- Search Filter -->
          <div class="relative">
            <Search class="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Search by reference, street, landmark, receiver, or rider..."
              class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200/80 text-xs font-semibold text-[#0A1128] placeholder:text-gray-400 focus:bg-white focus:border-[#0A1128] outline-none transition"
            />
          </div>
        </div>

        <!-- Shimmer Loading Skeletons -->
        <div
          v-if="pending && !bookings.length"
          class="space-y-4"
          aria-busy="true"
          aria-label="Loading bookings history"
        >
          <div
            v-for="n in 3"
            :key="n"
            class="p-5 sm:p-6 rounded-[24px] border border-gray-100 bg-gray-50/50 space-y-4"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="space-y-2">
                <div class="flex items-center gap-2">
                  <div class="shimmer h-7 w-7 rounded-lg"></div>
                  <div class="shimmer h-4 w-40 rounded-md"></div>
                  <div class="shimmer h-5 w-20 rounded-full"></div>
                </div>
                <div class="shimmer h-3 w-32 rounded-md"></div>
              </div>
              <div class="shimmer h-9 w-24 rounded-2xl"></div>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-gray-100 space-y-3">
              <div class="shimmer h-4 w-3/4 rounded-md"></div>
              <div class="shimmer h-4 w-2/3 rounded-md"></div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else-if="filteredBookings.length === 0" class="text-center py-16 space-y-4">
          <div class="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto text-gray-400">
            <Bike v-if="selectedFilter === 'ride'" class="w-7 h-7 stroke-[1.5]" />
            <Package v-else class="w-7 h-7 stroke-[1.5]" />
          </div>
          <div class="space-y-1">
            <h4 class="text-sm font-black text-[#0A1128]">No Bookings Found</h4>
            <p class="text-xs text-gray-400">
              {{
                searchQuery
                  ? 'No bookings match your search filter.'
                  : selectedFilter === 'all'
                    ? "You haven't requested any rides or package deliveries yet."
                    : `No ${selectedFilter === 'ride' ? 'bike rides' : 'package deliveries'} recorded yet.`
              }}
            </p>
          </div>
          <div>
            <NuxtLink
              to="/dispatch"
              class="inline-flex items-center gap-2 bg-[#0A1128] text-[#D4F53C] px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider no-underline"
            >
              <Plus class="w-4 h-4" /> Book Dispatch Now
            </NuxtLink>
          </div>
        </div>

        <!-- Bookings Feed -->
        <div v-else class="space-y-4">
          <div
            v-for="item in filteredBookings"
            :key="item.booking_reference"
            class="p-5 sm:p-6 rounded-[24px] border border-gray-100 bg-gray-50/50 flex flex-col gap-4 transition hover:shadow-md hover:bg-white"
          >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="p-1.5 rounded-lg text-white"
                    :class="isRideBooking(item) ? 'bg-indigo-600' : 'bg-emerald-600'"
                  >
                    <Bike v-if="isRideBooking(item)" :size="14" />
                    <Package v-else :size="14" />
                  </span>
                  <span class="font-mono font-black text-sm text-[#0A1128]">
                    #{{ item.booking_reference }}
                  </span>
                  <button
                    type="button"
                    @click="copyReference(item.booking_reference)"
                    class="inline-flex items-center gap-1 text-[10px] font-bold text-gray-500 hover:text-[#0A1128] bg-white border border-gray-200 px-2 py-0.5 rounded-md cursor-pointer"
                    title="Copy reference"
                  >
                    <Check v-if="copiedRef === item.booking_reference" class="w-3 h-3 text-emerald-600" />
                    <Copy v-else class="w-3 h-3" />
                    <span>{{ copiedRef === item.booking_reference ? 'Copied' : 'Copy' }}</span>
                  </button>
                  <span
                    :class="getStatusBadgeClass(item.status)"
                    class="text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider border"
                  >
                    {{ formatStatusLabel(item) }}
                  </span>
                  <span
                    v-if="item.distance_km && Number(item.distance_km) > 0"
                    class="inline-flex items-center gap-1 text-[10px] font-black text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full"
                  >
                    <Route class="w-3 h-3 text-slate-500" /> {{ Number(item.distance_km).toFixed(2) }} km
                  </span>
                </div>

                <p class="text-[11px] text-gray-400 font-medium flex items-center gap-1">
                  <Calendar :size="12" />
                  <span>{{ item.created_at ? new Date(item.created_at).toLocaleString() : 'N/A' }}</span>
                  <span>• {{ isRideBooking(item) ? 'Bike Ride' : 'Package Delivery' }}</span>
                </p>
              </div>

              <div class="flex items-center gap-2 self-start sm:self-auto">
                <div class="font-mono font-black text-base text-[#0A1128] bg-white px-4 py-2 rounded-2xl border border-gray-200/60 shadow-2xs">
                  ₦{{ Number(item.fare_amount || 0).toLocaleString() }}
                </div>
              </div>
            </div>

            <!-- Route Details -->
            <div class="space-y-2 bg-white p-4 rounded-2xl border border-gray-100 text-xs">
              <div class="flex items-start gap-2">
                <MapPin :size="14" class="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span class="text-[10px] font-black uppercase text-gray-400 block">Pickup Location</span>
                  <span class="font-bold text-gray-800">{{ item.pickup_address }}</span>
                </div>
              </div>

              <div class="flex items-start gap-2 pt-2 border-t border-gray-50">
                <MapPin :size="14" class="text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span class="text-[10px] font-black uppercase text-gray-400 block">Dropoff Destination</span>
                  <span class="font-bold text-gray-800">{{ item.dropoff_address }}</span>
                </div>
              </div>
            </div>

            <!-- Package specific details if applicable -->
            <div
              v-if="!isRideBooking(item) && (item.receiver_name || item.package_description || item.is_cash_on_delivery)"
              class="bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-100/60 text-xs space-y-1.5"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p v-if="item.receiver_name" class="font-bold text-emerald-950">
                  Receiver: <span class="font-semibold">{{ item.receiver_name }}</span>
                  <span v-if="item.receiver_phone" class="text-emerald-700 font-mono"> ({{ item.receiver_phone }})</span>
                </p>
                <span
                  v-if="item.is_cash_on_delivery && Number(item.cod_amount || 0) > 0"
                  class="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-800"
                >
                  <Wallet class="w-3 h-3" /> COD: ₦{{ Number(item.cod_amount).toLocaleString() }}
                </span>
              </div>
              <p v-if="item.package_description" class="text-emerald-900 italic">
                "{{ item.package_description }}"
              </p>
            </div>

            <!-- Inline Live Tracker Panel when toggled on this card -->
            <div
              v-if="activeTrackedRef === item.booking_reference"
              class="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-black uppercase tracking-widest text-indigo-700">
                  Live Dispatch Tracker
                </span>
                <button
                  type="button"
                  @click="activeTrackedRef = null; trackedBooking = null; trackError = ''"
                  class="text-[11px] font-bold text-gray-400 hover:text-gray-700 cursor-pointer border-0 bg-transparent"
                >
                  Close
                </button>
              </div>

              <div v-if="trackingRef === item.booking_reference" class="py-3 text-center text-xs font-bold text-indigo-600">
                Fetching live status...
              </div>

              <div v-else-if="trackError" class="text-xs font-semibold text-rose-600">
                {{ trackError }}
              </div>

              <div v-else-if="trackedBooking" class="space-y-3">
                <div v-if="statusStepIndex(trackedBooking.status) >= 0" class="grid grid-cols-4 gap-1.5">
                  <div
                    v-for="(stepLabel, idx) in ['Pending', 'Assigned', 'In Transit', 'Delivered']"
                    :key="stepLabel"
                    class="space-y-1"
                  >
                    <div
                      :class="idx <= statusStepIndex(trackedBooking.status) ? 'bg-emerald-500' : 'bg-gray-200'"
                      class="h-1.5 w-full rounded-full transition-colors"
                    ></div>
                    <p
                      :class="idx <= statusStepIndex(trackedBooking.status) ? 'text-[#0A1128]' : 'text-gray-400'"
                      class="text-[9px] font-extrabold"
                    >
                      {{ stepLabel }}
                    </p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-700">
                  <span>
                    <strong class="text-[#0A1128]">Rider:</strong>
                    {{ trackedBooking.assigned_rider_name || 'Searching for available rider...' }}
                  </span>
                  <a
                    v-if="trackedBooking.assigned_rider_phone"
                    :href="`tel:${trackedBooking.assigned_rider_phone}`"
                    class="inline-flex items-center gap-1 rounded-lg bg-[#0A1128] px-3 py-1 text-[11px] font-bold text-[#D4F53C] no-underline"
                  >
                    <Phone class="h-3 w-3" /> Call Rider
                  </a>
                </div>
              </div>
            </div>

            <!-- Assigned Rider & Actions Footer -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div v-if="item.assigned_rider_name" class="flex items-center gap-2 text-xs">
                <span class="text-[10px] font-black uppercase tracking-wider text-gray-400">Rider:</span>
                <span class="font-black text-[#0A1128]">{{ item.assigned_rider_name }}</span>
                <a
                  v-if="item.assigned_rider_phone"
                  :href="`tel:${item.assigned_rider_phone}`"
                  class="inline-flex items-center gap-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold no-underline transition"
                >
                  <Phone class="w-3 h-3" /> Call
                </a>
              </div>
              <span v-else class="text-[11px] font-semibold text-gray-400">
                Awaiting rider assignment
              </span>

              <div class="flex flex-wrap items-center gap-2">
                <span
                  v-if="isActiveStatus(item.status) && isPaid(item) === true"
                  class="inline-flex items-center gap-1 rounded-xl bg-emerald-50 text-emerald-700 px-3 py-2 text-[11px] font-black uppercase tracking-wider"
                >
                  <Check class="w-3 h-3" />
                  <span>Paid</span>
                </span>

                <button
                  v-if="canPay(item)"
                  type="button"
                  :disabled="payingRef === item.booking_reference"
                  @click="payBooking(item)"
                  class="inline-flex items-center gap-1 rounded-xl bg-[#0A1128] hover:bg-[#111827] text-white px-3 py-2 text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0 disabled:opacity-50"
                >
                  <Loader2 v-if="payingRef === item.booking_reference" class="w-3 h-3 animate-spin" />
                  <CreditCard v-else class="w-3 h-3" />
                  <span>Pay fare</span>
                </button>

                <!-- Cancel button for pending or assigned bookings -->
                <button
                  v-if="canCancel(item)"
                  type="button"
                  :disabled="cancellingRef === item.booking_reference"
                  @click="cancelPendingBooking(item)"
                  class="inline-flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-2 text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0 disabled:opacity-50"
                >
                  <Loader2 v-if="cancellingRef === item.booking_reference" class="w-3 h-3 animate-spin" />
                  <XCircle v-else class="w-3 h-3" />
                  <span>Cancel</span>
                </button>

                <!-- Rate rider on completed trips -->
                <button
                  v-if="item.status?.toLowerCase() === 'completed' && item.assigned_rider_id"
                  type="button"
                  @click="openReviewModal(item)"
                  class="inline-flex items-center gap-1 rounded-xl bg-lime-100 hover:bg-lime-200 text-lime-900 px-3 py-2 text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0"
                >
                  <Star class="w-3 h-3" />
                  <span>Rate Rider</span>
                </button>

                <!-- Rebook route when completed/cancelled -->
                <NuxtLink
                  v-if="isTerminalStatus(item.status)"
                  :to="`/dispatch?type=${isRideBooking(item) ? 'ride' : 'delivery'}&pickup=${encodeURIComponent(item.pickup_address)}&dropoff=${encodeURIComponent(item.dropoff_address)}`"
                  class="inline-flex items-center gap-1 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#0A1128] px-3 py-2 text-[11px] font-black uppercase tracking-wider no-underline transition"
                >
                  <RotateCcw class="w-3 h-3" />
                  <span>Rebook</span>
                </NuxtLink>

                <button
                  type="button"
                  @click="trackBookingByRef(item.booking_reference, true)"
                  class="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1128] hover:bg-[#16224a] text-[#D4F53C] px-3.5 py-2 text-[11px] font-black uppercase tracking-wider transition cursor-pointer border-0"
                >
                  <Loader2 v-if="trackingRef === item.booking_reference" class="w-3 h-3 animate-spin" />
                  <Navigation v-else class="w-3 h-3" />
                  <span>{{ activeTrackedRef === item.booking_reference ? 'Hide Tracker' : 'Track Live' }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Rider Rating Modal -->
    <Teleport to="body">
      <div
        v-if="reviewTarget"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        @click.self="reviewTarget = null"
      >
        <form
          class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-gray-100"
          @submit.prevent="submitRiderReview"
        >
          <div class="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
            <div>
              <span class="bg-[#D4F53C] text-[#0A1128] text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                Rider Feedback
              </span>
              <h3 class="text-lg font-black text-[#0A1128] mt-1">Rate {{ reviewTarget.assigned_rider_name }}</h3>
              <p class="text-xs text-gray-400 font-mono">Ref: #{{ reviewTarget.booking_reference }}</p>
            </div>
            <button
              type="button"
              @click="reviewTarget = null"
              class="p-2 rounded-xl bg-gray-100 text-gray-500 hover:bg-gray-200 cursor-pointer border-0"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-black uppercase tracking-wider text-gray-500 block">Star Rating</label>
            <select
              v-model.number="reviewForm.rating"
              class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs font-bold text-[#0A1128] outline-none"
            >
              <option :value="5">★★★★★ (5 — Excellent)</option>
              <option :value="4">★★★★ (4 — Very Good)</option>
              <option :value="3">★★★ (3 — Good)</option>
              <option :value="2">★★ (2 — Fair)</option>
              <option :value="1">★ (1 — Poor)</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="text-[11px] font-black uppercase tracking-wider text-gray-500 block">Comment (Optional)</label>
            <textarea
              v-model="reviewForm.comment"
              rows="3"
              placeholder="How was the ride or delivery experience?"
              class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs font-medium text-[#0A1128] outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            :disabled="isSubmittingReview"
            class="w-full py-3.5 rounded-2xl bg-[#0A1128] hover:bg-[#16224a] text-[#D4F53C] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border-0 disabled:opacity-50"
          >
            <Loader2 v-if="isSubmittingReview" class="w-4 h-4 animate-spin" />
            <span>{{ isSubmittingReview ? 'Submitting...' : 'Submit Review' }}</span>
          </button>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.shimmer {
  background: linear-gradient(90deg, #eef0f3 25%, #f8f9fb 50%, #eef0f3 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .shimmer { animation: none; }
}
</style>