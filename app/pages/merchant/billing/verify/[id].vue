<!-- pages/merchant/billing/verify/[id].vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, useNuxtApp } from '#app'
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from '@lucide/vue'

definePageMeta({
  layout: 'merchant',
  middleware: 'auth'
})

const { $api } = useNuxtApp()

const route = useRoute()
const router = useRouter()

const invoiceId = String(route.params.id || '').trim()

const verificationStatus = ref<'verifying' | 'success' | 'error'>('verifying')
const errorKind = ref<'failed' | 'unauthorized' | 'forbidden' | 'missing'>('failed')
const message = ref('Contacting the secure payment gateway to verify transaction status...')

const errorTitle = computed(() => {
  if (errorKind.value === 'unauthorized') return 'Session Expired'
  if (errorKind.value === 'forbidden') return 'Access Denied'
  if (errorKind.value === 'missing') return 'Invoice Not Found'
  return 'Verification Failed'
})

// Execute verification request on mount with explicit headers
const verifyPayment = async () => {
  verificationStatus.value = 'verifying'
  message.value = 'Contacting the secure payment gateway to verify transaction status...'

  if (!/^\d+$/.test(invoiceId)) {
    verificationStatus.value = 'error'
    errorKind.value = 'missing'
    message.value = 'This verification link is not valid.'
    return
  }

  try {
    const response: any = await $api(`/api/v1/payment/billing/verify/${invoiceId}`, { method: 'POST' })

    verificationStatus.value = 'success'
    message.value = response?.message || 'Payment verified successfully! Your corporate tier has been upgraded.'
  } catch (err: any) {
    const status = apiStatus(err)
    verificationStatus.value = 'error'
    errorKind.value = status === 401 ? 'unauthorized' : status === 403 ? 'forbidden' : status === 404 ? 'missing' : 'failed'
    message.value = apiErrorMessage(err, 'Payment verification failed or was declined by the gateway.')
  }
}

onMounted(() => {
  verifyPayment()
})

const goToBilling = () => {
  router.push('/merchant/billing')
}

const signInAgain = () => {
  router.push({ path: '/auth/login', query: { redirect: route.fullPath } })
}
</script>

<template>
  <div class="min-h-[80vh] flex items-center justify-center p-6 text-left">
    <div class="max-w-md w-full bg-white border border-gray-100 rounded-3xl shadow-sm p-8 text-center space-y-6">
      
      <!-- Verifying Loading State -->
      <div v-if="verificationStatus === 'verifying'" class="space-y-4 py-6">
        <div class="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
          <Loader2 :size="32" class="animate-spin" />
        </div>
        <div class="space-y-1">
          <h1 class="text-xl font-black text-gray-900 tracking-tight">Verifying Payment</h1>
          <p class="text-xs text-gray-500 font-medium leading-relaxed px-4">{{ message }}</p>
        </div>
      </div>

      <!-- Success State -->
      <div v-else-if="verificationStatus === 'success'" class="space-y-4 py-6">
        <div class="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 :size="32" />
        </div>
        <div class="space-y-1">
          <h1 class="text-xl font-black text-gray-900 tracking-tight">Verification Confirmed</h1>
          <p class="text-xs text-emerald-700 font-bold leading-relaxed px-4">{{ message }}</p>
        </div>

        <div class="pt-4">
          <button 
            @click="goToBilling"
            class="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl shadow-md shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
          >
            Return to Subscriptions
            <ArrowRight :size="14" />
          </button>
        </div>
      </div>

      <!-- Error State -->
      <div v-else class="space-y-4 py-6">
        <div class="w-16 h-16 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
          <AlertCircle :size="32" />
        </div>
        <div class="space-y-1">
          <h1 class="text-xl font-black text-gray-900 tracking-tight">{{ errorTitle }}</h1>
          <p class="text-xs text-rose-700 font-bold leading-relaxed px-4">{{ message }}</p>
        </div>

        <div class="pt-4">
          <button 
            v-if="errorKind === 'unauthorized'"
            @click="signInAgain"
            class="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
          >
            Sign In Again
            <ArrowRight :size="14" />
          </button>
          <button 
            v-else
            @click="goToBilling"
            class="w-full py-3.5 bg-gray-900 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-gray-800 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
          >
            Back to Billing Dashboard
            <ArrowRight :size="14" />
          </button>
        </div>
      </div>

    </div>
  </div>
</template>