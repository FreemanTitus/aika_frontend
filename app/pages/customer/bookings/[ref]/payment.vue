<!-- pages/customer/bookings/[ref]/payment.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, useNuxtApp } from '#app'
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, RefreshCw } from '@lucide/vue'

definePageMeta({
  layout: 'customer',
  middleware: 'auth'
})

type PaymentState = 'verifying' | 'paid' | 'pending' | 'refund' | 'error'

const { $api } = useNuxtApp()
const route = useRoute()
const router = useRouter()

const bookingRef = String(route.params.ref || '').trim()
const paymentReference = String(route.query.reference || route.query.trxref || '').trim()

const state = ref<PaymentState>('verifying')
const message = ref('Confirming your payment with the gateway...')
const errorKind = ref<'failed' | 'unauthorized' | 'forbidden' | 'missing'>('failed')
const attempts = ref(0)
const MAX_AUTO_ATTEMPTS = 4
let retryTimer: ReturnType<typeof setTimeout> | null = null

const title = computed(() => {
  if (state.value === 'paid') return 'Payment Confirmed'
  if (state.value === 'pending') return 'Payment Not Confirmed Yet'
  if (state.value === 'refund') return 'Refund Requested'
  if (state.value === 'error') {
    if (errorKind.value === 'unauthorized') return 'Session Expired'
    if (errorKind.value === 'forbidden') return 'Access Denied'
    if (errorKind.value === 'missing') return 'Payment Not Found'
    return 'Verification Failed'
  }
  return 'Verifying Payment'
})

const verify = async () => {
  if (!paymentReference) {
    state.value = 'error'
    errorKind.value = 'missing'
    message.value = 'No payment reference was supplied.'
    return
  }

  state.value = 'verifying'
  attempts.value += 1

  try {
    const res: any = await $api(`/api/v1/dispatch/pay/verify/${encodeURIComponent(paymentReference)}`)
    const outcome = String(res?.status || '')

    if (outcome === 'paid' || outcome === 'already_paid') {
      state.value = 'paid'
      message.value = `Your fare for booking #${res?.booking_reference || bookingRef} has been paid.`
    } else if (outcome === 'refund_queued') {
      state.value = 'refund'
      message.value = 'This payment could not be applied to the booking, so a refund request has been opened for review.'
    } else if (outcome === 'unverified') {
      state.value = 'pending'
      message.value = 'The gateway has not confirmed this payment yet. If you were charged, it will update automatically.'
      if (attempts.value < MAX_AUTO_ATTEMPTS) {
        retryTimer = setTimeout(verify, 4000)
      }
    } else {
      state.value = 'error'
      errorKind.value = 'missing'
      message.value = 'We could not find this payment.'
    }
  } catch (err: any) {
    const status = apiStatus(err)
    state.value = 'error'
    errorKind.value = status === 401 ? 'unauthorized' : status === 403 ? 'forbidden' : status === 404 ? 'missing' : 'failed'
    message.value = apiErrorMessage(err, 'Payment verification failed. Please try again.')
  }
}

const retryNow = () => {
  if (retryTimer) clearTimeout(retryTimer)
  attempts.value = 0
  verify()
}

const goToBookings = () => {
  router.push({ path: '/customer/bookings', query: { ref: bookingRef } })
}

const signInAgain = () => {
  router.push({ path: '/auth/login', query: { redirect: route.fullPath } })
}

onMounted(verify)

onBeforeUnmount(() => {
  if (retryTimer) clearTimeout(retryTimer)
})
</script>

<template>
  <div class="min-h-[70vh] flex items-center justify-center p-6 text-left">
    <div class="max-w-md w-full bg-white border border-gray-100 rounded-3xl shadow-sm p-8 text-center space-y-6">
      <div class="space-y-4 py-4">
        <div
          :class="{
            'bg-indigo-50 text-indigo-600': state === 'verifying',
            'bg-emerald-50 text-emerald-600': state === 'paid',
            'bg-amber-50 text-amber-600': state === 'pending' || state === 'refund',
            'bg-rose-50 text-rose-600': state === 'error'
          }"
          class="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto shadow-sm"
        >
          <Loader2 v-if="state === 'verifying'" :size="32" class="animate-spin" />
          <CheckCircle2 v-else-if="state === 'paid'" :size="32" />
          <AlertCircle v-else :size="32" />
        </div>

        <div class="space-y-1">
          <h1 class="text-xl font-black text-gray-900 tracking-tight">{{ title }}</h1>
          <p class="text-xs text-gray-500 font-medium leading-relaxed px-4">{{ message }}</p>
          <p v-if="paymentReference" class="text-[10px] font-mono text-gray-400 break-all px-4">Ref: {{ paymentReference }}</p>
        </div>
      </div>

      <div class="space-y-2">
        <button
          v-if="state === 'pending' || (state === 'error' && errorKind === 'failed')"
          @click="retryNow"
          class="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
        >
          <RefreshCw :size="14" />
          Check Again
        </button>
        <button
          v-if="state === 'error' && errorKind === 'unauthorized'"
          @click="signInAgain"
          class="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
        >
          Sign In Again
          <ArrowRight :size="14" />
        </button>
        <button
          v-else
          @click="goToBookings"
          class="w-full py-3.5 bg-gray-900 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-gray-800 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
        >
          Back to My Bookings
          <ArrowRight :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>
