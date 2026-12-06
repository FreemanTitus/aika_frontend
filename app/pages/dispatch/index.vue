<!-- pages/dispatch.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useCookie, useRuntimeConfig } from '#app'
import {
  Bike,
  Package,
  MapPin,
  Phone,
  User,
  Search,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Copy,
  Check,
  ShieldCheck,
  Wallet,
  Navigation,
  RefreshCw
} from '@lucide/vue'

useHead({
  title: 'Instant Bike Dispatch & Package Delivery — AiKA',
  meta: [
    {
      name: 'description',
      content:
        'Book an instant bike ride or schedule a fast doorstep package delivery with live booking reference tracking on AiKA.'
    }
  ]
})

const config = useRuntimeConfig()
const apiBase = (config.public.apiBase || '').replace(/\/+$/, '')
const DISPATCH_PREFIX = '/api/v1/dispatch' // Update if mounted under /api/v1/dispatch

const route = useRoute()
const authToken = useCookie<string | null>('auth_token')

const activeMode = ref<'delivery' | 'ride'>(
  route.query.mode === 'ride' ? 'ride' : 'delivery'
)

// Fare calculator tiers (Naira)
interface FareTier {
  key: string
  label: string
  amount: number
  eta: string
}

const fareTiers: [FareTier, ...FareTier[]] = [
  { key: 'short', label: 'Within Neighborhood (0 – 4 km)', amount: 800, eta: '15 – 25 mins' },
  { key: 'standard', label: 'Across Town (4 – 10 km)', amount: 1500, eta: '25 – 40 mins' },
  { key: 'extended', label: 'Extended Hub Zone (10+ km)', amount: 2500, eta: '35 – 55 mins' }
]
const selectedTierKey = ref<string>('standard')

const selectedTier = computed<FareTier>(
  () => fareTiers.find((t) => t.key === selectedTierKey.value) ?? fareTiers[0]
)

// Shared form fields
const customerName = ref('')
const customerPhone = ref('')
const pickupAddress = ref('')
const dropoffAddress = ref('')

// Package-specific fields
const receiverName = ref('')
const receiverPhone = ref('')
const packageDescription = ref('')
const isCashOnDelivery = ref(false)
const codAmount = ref<number | null>(null)

// Submission & confirmation states
const isSubmitting = ref(false)
const formError = ref('')
const createdBooking = ref<any | null>(null)
const copiedRef = ref(false)

// Live Reference Tracker state
const trackInput = ref(
  typeof route.query.ref === 'string' ? route.query.ref.trim() : ''
)
const isTracking = ref(false)
const trackError = ref('')
const trackedBooking = ref<any | null>(null)

// Authenticated user's recent bookings
const myBookings = ref<any[]>([])
const isLoadingHistory = ref(false)

const authHeaders = computed(() => ({
  'ngrok-skip-browser-warning': 'true',
  ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
}))

const copyReference = async (refCode: string) => {
  if (!refCode || typeof navigator === 'undefined') return
  try {
    await navigator.clipboard.writeText(refCode)
    copiedRef.value = true
    setTimeout(() => {
      copiedRef.value = false
    }, 2200)
  } catch {
    // Fallback ignored
  }
}

const formatStatusBadge = (status: string) => {
  switch ((status || '').toLowerCase()) {
    case 'pending':
      return { label: 'Searching for Rider', classes: 'bg-amber-50 text-amber-700 border-amber-200' }
    case 'assigned':
      return { label: 'Rider Assigned', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
    case 'in_transit':
      return { label: 'In Transit', classes: 'bg-sky-50 text-sky-700 border-sky-200' }
    case 'completed':
      return { label: 'Completed', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    case 'cancelled':
      return { label: 'Cancelled', classes: 'bg-rose-50 text-rose-700 border-rose-200' }
    default:
      return { label: status || 'Pending', classes: 'bg-gray-100 text-gray-700 border-gray-200' }
  }
}

const statusStepIndex = (status: string): number => {
  const s = (status || '').toLowerCase()
  if (s === 'pending') return 0
  if (s === 'assigned') return 1
  if (s === 'in_transit') return 2
  if (s === 'completed') return 3
  return -1
}

const fetchMyBookings = async () => {
  if (!authToken.value) return
  isLoadingHistory.value = true
  try {
    const res: any = await $fetch(`${apiBase}${DISPATCH_PREFIX}/my-bookings`, {
      method: 'GET',
      headers: authHeaders.value
    })
    myBookings.value = res?.data || []
  } catch {
    // Silent fallback if unauthenticated or endpoint unavailable
  } finally {
    isLoadingHistory.value = false
  }
}

const trackBooking = async (overrideRef?: string) => {
  const queryRef = (overrideRef ?? trackInput.value).trim()
  if (!queryRef) {
    trackError.value = 'Enter a 15-digit booking reference to track.'
    return
  }

  trackInput.value = queryRef
  isTracking.value = true
  trackError.value = ''
  trackedBooking.value = null

  try {
    const res: any = await $fetch(
      `${apiBase}${DISPATCH_PREFIX}/track/${encodeURIComponent(queryRef)}`,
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
    isTracking.value = false
  }
}

const validateForm = (): string | null => {
  if (customerName.value.trim().length < 2) {
    return activeMode.value === 'ride'
      ? 'Please enter the passenger name.'
      : 'Please enter the sender name.'
  }
  if (customerPhone.value.trim().length < 7) {
    return 'Please enter a valid phone number.'
  }
  if (pickupAddress.value.trim().length < 3) {
    return 'Please enter a clear pickup address or landmark.'
  }
  if (dropoffAddress.value.trim().length < 3) {
    return 'Please enter a clear drop-off address or landmark.'
  }

  if (activeMode.value === 'delivery') {
    if (receiverName.value.trim().length < 2) {
      return 'Please enter the receiver name.'
    }
    if (receiverPhone.value.trim().length < 7) {
      return 'Please enter the receiver phone number.'
    }
    if (packageDescription.value.trim().length < 2) {
      return 'Please describe the package being delivered.'
    }
    if (isCashOnDelivery.value && (!codAmount.value || Number(codAmount.value) <= 0)) {
      return 'Enter the Cash on Delivery (COD) amount greater than ₦0.'
    }
  }

  return null
}

const resetFormFields = () => {
  pickupAddress.value = ''
  dropoffAddress.value = ''
  receiverName.value = ''
  receiverPhone.value = ''
  packageDescription.value = ''
  isCashOnDelivery.value = false
  codAmount.value = null
}

const submitDispatchRequest = async () => {
  formError.value = ''
  const validationMessage = validateForm()
  if (validationMessage) {
    formError.value = validationMessage
    return
  }

  isSubmitting.value = true
  try {
    const isDelivery = activeMode.value === 'delivery'
    const endpoint = isDelivery
      ? `${apiBase}${DISPATCH_PREFIX}/create/delivery`
      : `${apiBase}${DISPATCH_PREFIX}/create/ride`

    const payload = isDelivery
      ? {
          customer_name: customerName.value.trim(),
          customer_phone: customerPhone.value.trim(),
          pickup_address: pickupAddress.value.trim(),
          dropoff_address: dropoffAddress.value.trim(),
          fare_amount: selectedTier.value.amount,
          receiver_name: receiverName.value.trim(),
          receiver_phone: receiverPhone.value.trim(),
          package_description: packageDescription.value.trim(),
          is_cash_on_delivery: isCashOnDelivery.value,
          cod_amount: isCashOnDelivery.value ? Number(codAmount.value || 0) : 0
        }
      : {
          customer_name: customerName.value.trim(),
          customer_phone: customerPhone.value.trim(),
          pickup_address: pickupAddress.value.trim(),
          dropoff_address: dropoffAddress.value.trim(),
          fare_amount: selectedTier.value.amount
        }

    const res: any = await $fetch(endpoint, {
      method: 'POST',
      headers: authHeaders.value,
      body: payload
    })

    createdBooking.value = res
    if (res?.booking_reference) {
      trackInput.value = res.booking_reference
      trackedBooking.value = res
    }
    resetFormFields()
    await fetchMyBookings()
  } catch (err: any) {
    if (err?.status === 401 || err?.response?.status === 401) {
      formError.value = 'Please sign in to your AiKA account to submit a dispatch booking.'
    } else {
      formError.value =
        err?.data?.message ||
        err?.data?.detail ||
        'Could not create your booking right now. Please try again.'
    }
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  if (trackInput.value) {
    trackBooking(trackInput.value)
  }
  fetchMyBookings()
})
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] pb-20 text-left font-sans text-[#0A1128] selection:bg-[#D4F53C] selection:text-[#0A1128]">
    <!-- HERO HEADER -->
    <section class="relative overflow-hidden bg-[#0A1128] pt-12 pb-16 text-white sm:pt-16 sm:pb-20">
      <div class="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#D4F53C]/10 blur-3xl"></div>
      <div class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"></div>

      <div class="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div class="max-w-2xl space-y-3">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D4F53C] px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#0A1128]">
              <Navigation class="h-3.5 w-3.5" /> Live Hub Dispatch
            </span>
            <h1 class="text-3xl font-black tracking-tight sm:text-5xl">
              Send a Package or Book a Bike Ride.
            </h1>
            <p class="text-xs font-medium leading-relaxed text-gray-300 sm:text-sm">
              Instant local dispatch broadcast directly to vetted riders in your operational hub—with real-time status tracking from pickup to doorstep handoff.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs font-bold text-gray-300">
            <span class="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5">
              <Clock class="h-4 w-4 text-[#D4F53C]" /> 15–45m Hub ETA
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5">
              <ShieldCheck class="h-4 w-4 text-emerald-400" /> Vetted Riders
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- MAIN WORKSPACE GRID -->
    <div class="mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <!-- LEFT COLUMN: DISPATCH BOOKING FORM (7 cols) -->
        <div class="space-y-6 lg:col-span-7">
          <div class="rounded-[32px] border border-gray-200/80 bg-white p-6 shadow-sm sm:p-8">
            <!-- Mode Switcher -->
            <div class="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-gray-100 p-1.5">
              <button
                type="button"
                @click="activeMode = 'delivery'; formError = ''"
                :class="
                  activeMode === 'delivery'
                    ? 'bg-[#0A1128] text-[#D4F53C] shadow-sm'
                    : 'bg-transparent text-gray-600 hover:text-[#0A1128]'
                "
                class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-0 py-3 text-xs font-black uppercase tracking-wider transition outline-none"
              >
                <Package class="h-4 w-4" />
                <span>Send Package</span>
              </button>

              <button
                type="button"
                @click="activeMode = 'ride'; formError = ''"
                :class="
                  activeMode === 'ride'
                    ? 'bg-[#0A1128] text-[#D4F53C] shadow-sm'
                    : 'bg-transparent text-gray-600 hover:text-[#0A1128]'
                "
                class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-0 py-3 text-xs font-black uppercase tracking-wider transition outline-none"
              >
                <Bike class="h-4 w-4" />
                <span>Book a Ride</span>
              </button>
            </div>

            <!-- Booking Created Confirmation Banner -->
            <div
              v-if="createdBooking"
              class="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 space-y-3"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-start gap-2.5">
                  <CheckCircle2 class="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <h3 class="text-sm font-black text-[#0A1128]">
                      {{ createdBooking.booking_type === 'ride' ? 'Bike Ride Broadcasted!' : 'Package Dispatch Broadcasted!' }}
                    </h3>
                    <p class="mt-0.5 text-xs font-medium text-gray-600">
                      Nearby riders in your hub have been alerted. Save your reference code to track live progress.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="createdBooking = null"
                  class="cursor-pointer border-0 bg-transparent text-[11px] font-bold text-gray-400 hover:text-gray-700"
                >
                  Dismiss
                </button>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-white px-4 py-3">
                <div>
                  <p class="text-[10px] font-black uppercase tracking-wider text-gray-400">Booking Reference</p>
                  <p class="font-mono text-sm font-black text-[#0A1128]">{{ createdBooking.booking_reference }}</p>
                </div>
                <button
                  type="button"
                  @click="copyReference(createdBooking.booking_reference)"
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-[11px] font-extrabold text-[#0A1128] transition hover:bg-gray-100"
                >
                  <Check v-if="copiedRef" class="h-3.5 w-3.5 text-emerald-600" />
                  <Copy v-else class="h-3.5 w-3.5" />
                  <span>{{ copiedRef ? 'Copied' : 'Copy Ref' }}</span>
                </button>
              </div>
            </div>

            <!-- Error Alert -->
            <div
              v-if="formError"
              class="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700"
            >
              <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
              <div class="flex-1">
                <span>{{ formError }}</span>
                <NuxtLink
                  v-if="!authToken"
                  to="/auth/login?redirect=/dispatch"
                  class="ml-2 font-black underline text-[#0A1128]"
                >
                  Sign in now
                </NuxtLink>
              </div>
            </div>

            <form @submit.prevent="submitDispatchRequest" class="space-y-6">
              <!-- Section 1: Sender / Passenger -->
              <div class="space-y-3.5">
                <h2 class="text-xs font-black uppercase tracking-widest text-gray-400">
                  {{ activeMode === 'ride' ? 'Passenger Contact' : 'Sender Details' }}
                </h2>
                <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">
                      {{ activeMode === 'ride' ? 'Passenger Name' : 'Sender Name' }}
                    </label>
                    <div class="relative">
                      <User class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        v-model="customerName"
                        type="text"
                        required
                        placeholder="e.g. Chinedu Okafor"
                        class="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pr-3.5 pl-10 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">Phone Number</label>
                    <div class="relative">
                      <Phone class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        v-model="customerPhone"
                        type="tel"
                        required
                        placeholder="e.g. 08012345678"
                        class="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pr-3.5 pl-10 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Section 2: Pickup & Dropoff -->
              <div class="space-y-3.5 border-t border-gray-100 pt-5">
                <h2 class="text-xs font-black uppercase tracking-widest text-gray-400">Route Locations</h2>

                <div class="space-y-3.5">
                  <div>
                    <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">
                      Pickup Address &amp; Hub Landmark
                    </label>
                    <div class="relative">
                      <MapPin class="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-emerald-600" />
                      <input
                        v-model="pickupAddress"
                        type="text"
                        required
                        placeholder="Include area/hub name, e.g. Wuse 2, Adetokunbo Ademola Crescent"
                        class="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pr-3.5 pl-10 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">
                      Drop-off Destination
                    </label>
                    <div class="relative">
                      <MapPin class="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-rose-500" />
                      <input
                        v-model="dropoffAddress"
                        type="text"
                        required
                        placeholder="e.g. Gwarinpa 3rd Avenue, Opposite Total Filling Station"
                        class="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pr-3.5 pl-10 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Section 3: Package & Receiver Details (Package Delivery only) -->
              <div v-if="activeMode === 'delivery'" class="space-y-4 border-t border-gray-100 pt-5">
                <h2 class="text-xs font-black uppercase tracking-widest text-gray-400">Receiver &amp; Parcel Info</h2>

                <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">Receiver Name</label>
                    <input
                      v-model="receiverName"
                      type="text"
                      required
                      placeholder="Recipient full name"
                      class="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-3 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">Receiver Phone</label>
                    <input
                      v-model="receiverPhone"
                      type="tel"
                      required
                      placeholder="Recipient phone number"
                      class="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-3 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label class="mb-1.5 block text-xs font-extrabold text-[#0A1128]">Package Description</label>
                  <input
                    v-model="packageDescription"
                    type="text"
                    required
                    placeholder="e.g. Sealed electronics box, documents, clothes parcel"
                    class="w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-3 text-xs font-semibold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                  />
                </div>

                <!-- Cash on Delivery Toggle -->
                <div class="rounded-2xl border border-gray-200/80 bg-gray-50/60 p-4 space-y-3">
                  <label class="flex cursor-pointer items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5">
                      <Wallet class="h-4 w-4 text-[#0A1128]" />
                      <div>
                        <p class="text-xs font-extrabold text-[#0A1128]">Cash on Delivery (COD)</p>
                        <p class="text-[11px] font-medium text-gray-500">
                          Have the rider collect item payment from the receiver on drop-off.
                        </p>
                      </div>
                    </div>
                    <input
                      v-model="isCashOnDelivery"
                      type="checkbox"
                      class="h-4 w-4 accent-[#0A1128] cursor-pointer"
                    />
                  </label>

                  <div v-if="isCashOnDelivery" class="pt-1">
                    <label class="mb-1 block text-[11px] font-extrabold text-[#0A1128]">
                      Amount to Collect from Receiver (₦)
                    </label>
                    <input
                      v-model.number="codAmount"
                      type="number"
                      min="1"
                      step="50"
                      placeholder="e.g. 15000"
                      class="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 font-mono text-xs font-bold text-[#0A1128] outline-none focus:border-[#0A1128]"
                    />
                  </div>
                </div>
              </div>

              <!-- Section 4: Distance / Fare Tier -->
              <div class="space-y-3 border-t border-gray-100 pt-5">
                <div class="flex items-center justify-between">
                  <h2 class="text-xs font-black uppercase tracking-widest text-gray-400">Distance &amp; Fare Estimate</h2>
                  <span class="text-[11px] font-bold text-emerald-700">ETA: {{ selectedTier.eta }}</span>
                </div>

                <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    v-for="tier in fareTiers"
                    :key="tier.key"
                    type="button"
                    @click="selectedTierKey = tier.key"
                    :class="
                      selectedTierKey === tier.key
                        ? 'border-[#0A1128] bg-[#0A1128] text-white shadow-sm'
                        : 'border-gray-200 bg-gray-50/70 text-[#0A1128] hover:border-gray-300'
                    "
                    class="cursor-pointer rounded-2xl border p-3.5 text-left transition outline-none"
                  >
                    <p
                      :class="selectedTierKey === tier.key ? 'text-[#D4F53C]' : 'text-[#0A1128]'"
                      class="font-mono text-base font-black"
                    >
                      ₦{{ tier.amount.toLocaleString() }}
                    </p>
                    <p
                      :class="selectedTierKey === tier.key ? 'text-gray-200' : 'text-gray-600'"
                      class="mt-1 text-[11px] font-bold leading-snug"
                    >
                      {{ tier.label }}
                    </p>
                  </button>
                </div>
              </div>

              <!-- Submit CTA -->
              <div class="pt-2">
                <button
                  type="submit"
                  :disabled="isSubmitting"
                  class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-0 bg-[#0A1128] py-4 text-xs font-black uppercase tracking-wider text-[#D4F53C] shadow-lg transition hover:bg-[#16224a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Loader2 v-if="isSubmitting" class="h-4 w-4 animate-spin" />
                  <span>
                    {{
                      isSubmitting
                        ? 'Broadcasting to Hub Riders...'
                        : activeMode === 'ride'
                          ? `Confirm Bike Ride • ₦${selectedTier.amount.toLocaleString()}`
                          : `Request Package Dispatch • ₦${selectedTier.amount.toLocaleString()}`
                    }}
                  </span>
                  <ArrowRight v-if="!isSubmitting" class="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- RIGHT COLUMN: LIVE REFERENCE TRACKER & RECENT BOOKINGS (5 cols) -->
        <div class="space-y-6 lg:col-span-5">
          <!-- Live Tracker Card -->
          <div class="rounded-[32px] border border-gray-200/80 bg-white p-6 shadow-sm space-y-5">
            <div class="space-y-1">
              <span class="inline-flex items-center gap-1 rounded-full bg-[#D4F53C]/40 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#0A1128]">
                Live Status
              </span>
              <h2 class="text-lg font-black tracking-tight text-[#0A1128]">Track a Dispatch Reference</h2>
              <p class="text-xs font-medium text-gray-500">
                Enter any 15-digit ride or delivery reference to check rider assignment and transit status.
              </p>
            </div>

            <form @submit.prevent="trackBooking()" class="flex gap-2">
              <div class="relative flex-1">
                <Search class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  v-model="trackInput"
                  type="text"
                  placeholder="e.g. 492018472910482"
                  class="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-3 pr-3 pl-10 font-mono text-xs font-bold text-[#0A1128] outline-none transition focus:border-[#0A1128] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                :disabled="isTracking"
                class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-0 bg-[#0A1128] px-4 py-3 text-xs font-black uppercase tracking-wider text-[#D4F53C] transition hover:bg-[#16224a] disabled:opacity-60"
              >
                <Loader2 v-if="isTracking" class="h-4 w-4 animate-spin" />
                <span v-else>Track</span>
              </button>
            </form>

            <div
              v-if="trackError"
              class="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700"
            >
              {{ trackError }}
            </div>

            <!-- Tracked Booking Result -->
            <div
              v-if="trackedBooking"
              class="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 space-y-4"
            >
              <div class="flex items-center justify-between gap-2">
                <div>
                  <p class="text-[10px] font-black uppercase tracking-wider text-gray-400">
                    {{ trackedBooking.booking_type === 'ride' ? 'Passenger Ride' : 'Package Delivery' }}
                  </p>
                  <p class="font-mono text-xs font-black text-[#0A1128]">#{{ trackedBooking.booking_reference }}</p>
                </div>
                <span
                  :class="formatStatusBadge(trackedBooking.status).classes"
                  class="rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider"
                >
                  {{ formatStatusBadge(trackedBooking.status).label }}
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

              <div class="space-y-2 border-t border-gray-200/80 pt-3 text-xs">
                <p class="font-semibold text-gray-700">
                  <span class="font-bold text-gray-400">From:</span> {{ trackedBooking.pickup_address }}
                </p>
                <p class="font-semibold text-gray-700">
                  <span class="font-bold text-gray-400">To:</span> {{ trackedBooking.dropoff_address }}
                </p>
                <p v-if="trackedBooking.package_description" class="font-semibold text-gray-700">
                  <span class="font-bold text-gray-400">Item:</span> {{ trackedBooking.package_description }}
                </p>
                <p class="font-mono font-black text-[#0A1128]">
                  Fare: ₦{{ Number(trackedBooking.fare_amount || 0).toLocaleString() }}
                  <span v-if="trackedBooking.is_cash_on_delivery" class="ml-2 text-amber-700">
                    • COD: ₦{{ Number(trackedBooking.cod_amount || 0).toLocaleString() }}
                  </span>
                </p>
              </div>

              <!-- Assigned Rider Card -->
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

          <!-- Recent User Bookings (when logged in) -->
          <div
            v-if="authToken"
            class="rounded-[32px] border border-gray-200/80 bg-white p-6 shadow-sm space-y-4"
          >
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-black tracking-tight text-[#0A1128]">Your Recent Dispatches</h3>
              <button
                type="button"
                @click="fetchMyBookings"
                class="cursor-pointer border-0 bg-transparent p-1 text-gray-400 hover:text-[#0A1128]"
                aria-label="Refresh history"
              >
                <RefreshCw :class="isLoadingHistory ? 'animate-spin' : ''" class="h-4 w-4" />
              </button>
            </div>

            <div v-if="isLoadingHistory && myBookings.length === 0" class="py-6 text-center text-xs font-bold text-gray-400">
              Loading recent bookings...
            </div>

            <div v-else-if="myBookings.length === 0" class="rounded-2xl bg-gray-50 py-6 text-center text-xs font-bold text-gray-400">
              No dispatch history yet.
            </div>

            <div v-else class="space-y-2.5">
              <button
                v-for="item in myBookings.slice(0, 5)"
                :key="item.booking_reference"
                type="button"
                @click="trackBooking(item.booking_reference)"
                class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-3.5 text-left transition hover:border-gray-300 hover:bg-white"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="font-mono text-[11px] font-black text-[#0A1128]">#{{ item.booking_reference }}</span>
                    <span class="text-[10px] font-bold uppercase text-gray-400">
                      • {{ item.booking_type === 'ride' ? 'Ride' : 'Package' }}
                    </span>
                  </div>
                  <p class="mt-0.5 truncate text-xs font-semibold text-gray-600">
                    {{ item.dropoff_address }}
                  </p>
                </div>
                <span
                  :class="formatStatusBadge(item.status).classes"
                  class="shrink-0 rounded-full border px-2.5 py-0.5 text-[9px] font-extrabold uppercase"
                >
                  {{ formatStatusBadge(item.status).label }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>