<!-- pages/customer/wallet/verify.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter, useNuxtApp } from '#app'
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, RefreshCw } from '@lucide/vue'

definePageMeta({ layout: 'customer', middleware: 'auth' })

type VerifyState = 'verifying' | 'success' | 'pending' | 'error'

const { $api } = useNuxtApp()
const route = useRoute()
const router = useRouter()

const reference = String(route.query.reference || route.query.trxref || '').trim()
const state = ref<VerifyState>('verifying')
const errorKind = ref<'failed' | 'unauthorized' | 'missing'>('failed')
const message = ref('Confirming your top-up with the gateway...')
const balance = ref<number | null>(null)
const amount = ref<number | null>(null)
const attempts = ref(0)
const MAX_AUTO_ATTEMPTS = 4
let retryTimer: ReturnType<typeof setTimeout> | null = null

const title = computed(() => {
  if (state.value === 'success') return 'Wallet Funded'
  if (state.value === 'pending') return 'Payment Not Confirmed Yet'
  if (state.value === 'error') {
    if (errorKind.value === 'unauthorized') return 'Session Expired'
    if (errorKind.value === 'missing') return 'Top-up Not Found'
    return 'Verification Failed'
  }
  return 'Verifying Top-up'
})

const formatMoney = (v: number) => '₦' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const verify = async () => {
  if (!reference) {
    state.value = 'error'
    errorKind.value = 'missing'
    message.value = 'No payment reference was supplied.'
    return
  }

  state.value = 'verifying'
  attempts.value += 1

  try {
    const res: any = await $api(`/api/v1/customer/wallet/topup/verify/${encodeURIComponent(reference)}`)
    amount.value = Number(res?.amount || 0)
    balance.value = Number(res?.balance || 0)

    if (res?.status === 'success') {
      state.value = 'success'
      message.value = `${formatMoney(amount.value)} has been added to your wallet.`
    } else if (res?.status === 'failed') {
      state.value = 'error'
      errorKind.value = 'failed'
      message.value = 'This top-up was not completed. You have not been charged.'
    } else {
      state.value = 'pending'
      message.value = 'The gateway has not confirmed this payment yet. If you were charged, your balance will update automatically.'
      if (attempts.value < MAX_AUTO_ATTEMPTS) retryTimer = setTimeout(verify, 4000)
    }
  } catch (err: any) {
    const status = apiStatus(err)
    state.value = 'error'
    errorKind.value = status === 401 ? 'unauthorized' : status === 404 ? 'missing' : 'failed'
    message.value = apiErrorMessage(err, 'Top-up verification failed. Please try again.')
  }
}

const retryNow = () => {
  if (retryTimer) clearTimeout(retryTimer)
  attempts.value = 0
  verify()
}

const goToWallet = () => router.push('/customer/wallet')
const signInAgain = () => router.push({ path: '/auth/login', query: { redirect: route.fullPath } })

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
            'bg-emerald-50 text-emerald-600': state === 'success',
            'bg-amber-50 text-amber-600': state === 'pending',
            'bg-rose-50 text-rose-600': state === 'error'
          }"
          class="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto shadow-sm"
        >
          <Loader2 v-if="state === 'verifying'" :size="32" class="animate-spin" />
          <CheckCircle2 v-else-if="state === 'success'" :size="32" />
          <AlertCircle v-else :size="32" />
        </div>
        <div class="space-y-1">
          <h1 class="text-xl font-black text-gray-900 tracking-tight">{{ title }}</h1>
          <p class="text-xs text-gray-500 font-medium leading-relaxed px-4">{{ message }}</p>
          <p v-if="state === 'success' && balance !== null" class="text-xs font-black text-emerald-700">New balance: {{ formatMoney(balance) }}</p>
          <p v-if="reference" class="text-[10px] font-mono text-gray-400 break-all px-4">Ref: {{ reference }}</p>
        </div>
      </div>

      <div class="space-y-2">
        <button
          v-if="state === 'pending' || (state === 'error' && errorKind === 'failed')"
          @click="retryNow"
          class="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
        >
          <RefreshCw :size="14" /> Check Again
        </button>
        <button
          v-if="state === 'error' && errorKind === 'unauthorized'"
          @click="signInAgain"
          class="w-full py-3.5 bg-indigo-600 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
        >
          Sign In Again <ArrowRight :size="14" />
        </button>
        <button
          v-else
          @click="goToWallet"
          class="w-full py-3.5 bg-gray-900 text-white text-xs font-bold rounded-2xl shadow-md hover:bg-gray-800 transition-all flex items-center justify-center gap-2 cursor-pointer outline-none border-0"
        >
          Back to Wallet <ArrowRight :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>
