<!-- pages/rider/payouts.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useNuxtApp } from '#app'
import { Wallet, Loader2, Banknote, CheckCircle2, Clock, XCircle, ArrowLeft, RefreshCw, Landmark } from '@lucide/vue'

definePageMeta({ layout: 'rider', middleware: 'auth' })

const { $api } = useNuxtApp()

interface PayoutRequest {
  reference: string
  amount: number
  status: 'pending' | 'paid' | 'rejected' | string
  note?: string
  requested_at: string
  resolved_at?: string | null
}

interface SettlementAccount {
  bank_name?: string
  account_number?: string
  account_name?: string
  is_verified?: boolean
}

const MIN_PAYOUT_HINT = 1000

const balance = ref(0)
const hasAccount = ref(true)
const settlementAccount = ref<SettlementAccount | null>(null)
const requests = ref<PayoutRequest[]>([])
const loading = ref(true)
const loadError = ref('')
const amount = ref<number | null>(null)
const isSubmitting = ref(false)
const notification = ref<{ message: string; type: 'success' | 'error' } | null>(null)

const numericAmount = computed(() => Number(amount.value || 0))
const hasPending = computed(() => requests.value.some((r) => r.status === 'pending'))
const exceedsBalance = computed(() => numericAmount.value > balance.value)
const canSubmit = computed(
  () =>
    !isSubmitting.value &&
    !hasPending.value &&
    hasAccount.value &&
    numericAmount.value > 0 &&
    !exceedsBalance.value
)

const showPopup = (message: string, type: 'success' | 'error' = 'success') => {
  notification.value = { message, type }
  setTimeout(() => {
    if (notification.value?.message === message) notification.value = null
  }, 4500)
}

const load = async () => {
  loading.value = true
  loadError.value = ''
  const [dashboard, prefs, list] = await Promise.allSettled([
    $api<any>('/api/v1/rider/dashboard'),
    $api<any>('/api/v1/rider/preferences'),
    $api<any>('/api/v1/rider/payout/requests')
  ])

  if (dashboard.status === 'fulfilled') {
    balance.value = Number(dashboard.value?.wallet?.wallet_balance || 0)
  }
  if (prefs.status === 'fulfilled') {
    const acct = prefs.value?.settlement_account || null
    settlementAccount.value = acct
    hasAccount.value = Boolean(acct)
  }
  if (list.status === 'fulfilled') {
    requests.value = list.value?.data || []
  } else {
    loadError.value = apiErrorMessage(list.reason, 'Could not load your payout requests.')
  }
  loading.value = false
}

const useFullBalance = () => {
  amount.value = Math.floor(balance.value)
}

const submitRequest = async () => {
  if (!canSubmit.value) return
  isSubmitting.value = true
  try {
    const res: any = await $api('/api/v1/rider/payout/request', {
      method: 'POST',
      body: { amount: numericAmount.value }
    })
    showPopup(`Payout request ${res?.reference || ''} submitted for review.`.trim(), 'success')
    amount.value = null
    await load()
  } catch (err: any) {
    if (apiStatus(err) !== 401) {
      showPopup(apiErrorMessage(err, 'Could not submit your payout request.'), 'error')
    }
  } finally {
    isSubmitting.value = false
  }
}

const formatMoney = (v: number) =>
  '₦' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : '')

const statusMeta = (status: string) => {
  if (status === 'paid') return { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  if (status === 'rejected') return { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
  return { label: 'Pending review', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
}

onMounted(load)
</script>

<template>
  <div class="max-w-xl mx-auto px-4 py-6 space-y-5 text-left font-sans text-[#0A1128]">
    <NuxtLink to="/rider/dashboard" class="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#0A1128]">
      <ArrowLeft :size="14" /> Back to dashboard
    </NuxtLink>

    <transition name="fade">
      <div
        v-if="notification"
        :class="notification.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'"
        class="p-4 rounded-2xl text-white text-xs font-black uppercase tracking-wider flex items-center justify-between"
      >
        <span>{{ notification.message }}</span>
        <button @click="notification = null" class="bg-transparent border-0 text-white font-bold cursor-pointer">&times;</button>
      </div>
    </transition>

    <div class="rounded-[28px] bg-[#0A1128] text-white p-6 shadow-xl">
      <div class="flex items-center gap-3">
        <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10"><Wallet class="h-5 w-5" /></span>
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Available balance</p>
          <p class="text-3xl font-black font-mono">{{ formatMoney(balance) }}</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-black uppercase tracking-wider">Request a payout</h2>
        <NuxtLink to="/rider/settings" class="text-[11px] font-bold text-gray-500 hover:text-[#0A1128] underline">
          Payout settings
        </NuxtLink>
      </div>

      <div v-if="!hasAccount" class="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">
        Add a settlement bank account before requesting a payout.
        <NuxtLink to="/rider/settings" class="underline">Open settings</NuxtLink>
      </div>
      <div v-else-if="hasPending" class="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">
        You already have a payout request awaiting review. You can request another once it is resolved.
      </div>

      <div v-if="settlementAccount" class="rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3 flex items-center gap-3">
        <Landmark class="w-4 h-4 text-gray-500 shrink-0" />
        <div class="min-w-0 text-xs">
          <p class="font-black text-gray-900 truncate">{{ settlementAccount.account_name || 'Verified Account' }}</p>
          <p class="text-[11px] text-gray-500 font-medium truncate">
            {{ settlementAccount.bank_name || 'Bank account' }}
            <template v-if="settlementAccount.account_number"> • {{ settlementAccount.account_number }}</template>
          </p>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-3">
        <input
          v-model.number="amount"
          type="number"
          min="1"
          :max="balance > 0 ? balance : undefined"
          inputmode="numeric"
          :placeholder="`Amount (min ₦${MIN_PAYOUT_HINT.toLocaleString()})`"
          :disabled="hasPending || !hasAccount"
          @keyup.enter="submitRequest"
          class="flex-1 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold outline-none focus:border-[#0A1128] focus:bg-white disabled:opacity-50"
        />
        <button
          type="button"
          @click="submitRequest"
          :disabled="!canSubmit"
          class="rounded-2xl bg-[#0A1128] px-5 py-3 text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer border-0 outline-none disabled:opacity-40"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <Banknote v-else class="w-4 h-4" />
          Request payout
        </button>
      </div>

      <p v-if="exceedsBalance && numericAmount > 0" class="text-[11px] font-bold text-rose-600">
        Amount cannot exceed your available balance ({{ formatMoney(balance) }}).
      </p>

      <button
        type="button"
        @click="useFullBalance"
        :disabled="hasPending || !hasAccount || balance < 1"
        class="text-[11px] font-black text-emerald-700 underline bg-transparent border-0 cursor-pointer p-0 disabled:opacity-40"
      >
        Use full balance
      </button>
      <p class="text-[11px] font-medium text-gray-400">
        The amount is set aside from your balance while the request is reviewed. If it is rejected, it is returned.
      </p>
    </div>

    <div class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
      <div class="p-5 border-b border-gray-100 flex items-center justify-between">
        <h2 class="text-sm font-black uppercase tracking-wider">Payout requests</h2>
        <button type="button" @click="load" :disabled="loading" class="inline-flex items-center gap-1.5 text-[11px] font-black text-gray-500 bg-transparent border-0 cursor-pointer">
          <RefreshCw :class="{ 'animate-spin': loading }" class="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div v-if="loading && !requests.length" class="py-12 text-center"><Loader2 class="w-6 h-6 animate-spin mx-auto" /></div>
      <p v-else-if="loadError" class="py-10 text-center text-xs font-bold text-rose-600">{{ loadError }}</p>
      <p v-else-if="!requests.length" class="py-12 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">No payout requests yet.</p>
      <ul v-else class="divide-y divide-gray-100">
        <li v-for="r in requests" :key="r.reference" class="px-5 py-4 space-y-1.5">
          <div class="flex items-center justify-between gap-3">
            <p class="font-mono text-sm font-black">{{ formatMoney(r.amount) }}</p>
            <span :class="statusMeta(r.status).cls" class="px-3 py-1 rounded-xl border text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
              <Clock v-if="r.status === 'pending'" :size="11" />
              <CheckCircle2 v-else-if="r.status === 'paid'" :size="11" />
              <XCircle v-else :size="11" />
              {{ statusMeta(r.status).label }}
            </span>
          </div>
          <p class="text-[10px] font-mono text-gray-400">{{ r.reference }}</p>
          <p class="text-[11px] text-gray-500 font-medium">
            Requested {{ formatDate(r.requested_at) }}<template v-if="r.resolved_at"> • Resolved {{ formatDate(r.resolved_at) }}</template>
          </p>
          <p v-if="r.status === 'rejected' && r.note" class="text-[11px] font-bold text-rose-600">Reason: {{ r.note }}</p>
        </li>
      </ul>
    </div>
  </div>
</template>