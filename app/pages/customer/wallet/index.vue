<!-- pages/customer/wallet/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useNuxtApp } from '#app'
import { Wallet, Loader2, Plus, ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, RefreshCw } from '@lucide/vue'

definePageMeta({ layout: 'customer', middleware: 'auth' })

const { $api } = useNuxtApp()

interface WalletTxn {
  id: number
  reference: string
  type: string
  amount: number
  description: string
  created_at: string
}

const MIN_TOPUP = 100
const MAX_TOPUP = 1000000
const PRESETS = [1000, 2000, 5000, 10000]
const PAGE_SIZE = 15

const TYPE_FILTERS = [
  { value: '', label: 'All' },
  { value: 'fund_deposit', label: 'Top-ups' },
  { value: 'referral_bonus', label: 'Referral bonus' },
  { value: 'order_payment', label: 'Order payments' },
  { value: 'credit', label: 'Credits' },
  { value: 'debit', label: 'Debits' }
]
const CREDIT_TYPES = ['fund_deposit', 'referral_bonus', 'credit']

const balance = ref(0)
const transactions = ref<WalletTxn[]>([])
const page = ref(1)
const total = ref(0)
const typeFilter = ref('')
const loading = ref(true)
const loadError = ref('')

const amount = ref<number | null>(null)
const isToppingUp = ref(false)
const topUpError = ref('')

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

const fetchTransactions = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const params: Record<string, any> = { page: page.value, page_size: PAGE_SIZE }
    if (typeFilter.value) params.transaction_type = typeFilter.value
    const res: any = await $api('/api/v1/customer/wallet/transactions', { params })
    balance.value = Number(res?.balance || 0)
    total.value = Number(res?.total || 0)
    transactions.value = res?.data || []
  } catch (err: any) {
    loadError.value = apiErrorMessage(err, 'Could not load your wallet history.')
  } finally {
    loading.value = false
  }
}

const setFilter = (value: string) => {
  typeFilter.value = value
  page.value = 1
  fetchTransactions()
}

const goToPage = (next: number) => {
  if (next < 1 || next > totalPages.value || next === page.value) return
  page.value = next
  fetchTransactions()
}

const startTopUp = async () => {
  topUpError.value = ''
  const value = Number(amount.value)
  if (!Number.isFinite(value) || value < MIN_TOPUP || value > MAX_TOPUP) {
    topUpError.value = `Enter an amount between ${formatMoney(MIN_TOPUP)} and ${formatMoney(MAX_TOPUP)}.`
    return
  }
  if (isToppingUp.value) return
  isToppingUp.value = true
  try {
    const res: any = await $api('/api/v1/customer/wallet/topup', { method: 'POST', body: { amount: value } })
    if (res?.checkout_url) {
      window.location.href = res.checkout_url
      return
    }
    topUpError.value = 'Could not start the payment. Please try again.'
  } catch (err: any) {
    if (apiStatus(err) !== 401) topUpError.value = apiErrorMessage(err, 'Could not start the top-up. Please try again.')
  } finally {
    isToppingUp.value = false
  }
}

const isCredit = (t: WalletTxn) => CREDIT_TYPES.includes(t.type)
const typeLabel = (type: string) => TYPE_FILTERS.find((f) => f.value === type)?.label || type.replace(/_/g, ' ')
const formatMoney = (v: number) => '₦' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatDate = (iso: string) => (iso ? new Date(iso).toLocaleString() : '')

onMounted(fetchTransactions)
</script>

<template>
  <div class="max-w-3xl mx-auto py-8 sm:py-10 px-4 sm:px-6 font-sans text-[#0A1128] text-left space-y-6">
    <div class="rounded-[32px] bg-gradient-to-br from-[#070d1f] via-[#0b1530] to-[#081024] text-white p-6 sm:p-8 shadow-2xl border border-white/10">
      <div class="flex items-center gap-3">
        <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10"><Wallet class="h-5 w-5" /></span>
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Wallet balance</p>
          <p class="text-3xl font-black font-mono">{{ formatMoney(balance) }}</p>
        </div>
      </div>
      <p class="mt-3 text-[11px] font-medium text-slate-400">Wallet credit is applied to your delivery fee at checkout.</p>
    </div>

    <div class="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
      <h2 class="text-sm font-black uppercase tracking-wider">Add funds</h2>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="p in PRESETS"
          :key="p"
          type="button"
          @click="amount = p"
          :class="amount === p ? 'bg-[#0A1128] text-white border-[#0A1128]' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'"
          class="rounded-full border px-4 py-2 text-xs font-black cursor-pointer outline-none"
        >
          {{ formatMoney(p).replace('.00', '') }}
        </button>
      </div>
      <div class="flex flex-col sm:flex-row gap-3">
        <input
          v-model.number="amount"
          type="number"
          :min="MIN_TOPUP"
          :max="MAX_TOPUP"
          inputmode="numeric"
          placeholder="Enter amount in ₦"
          @keyup.enter="startTopUp"
          class="flex-1 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold outline-none focus:border-[#0A1128] focus:bg-white"
        />
        <button
          type="button"
          @click="startTopUp"
          :disabled="isToppingUp"
          class="rounded-2xl bg-[#0A1128] px-6 py-3 text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer border-0 outline-none disabled:opacity-50"
        >
          <Loader2 v-if="isToppingUp" class="w-4 h-4 animate-spin" />
          <Plus v-else class="w-4 h-4" />
          Top up securely
        </button>
      </div>
      <p v-if="topUpError" class="text-xs font-bold text-rose-600">{{ topUpError }}</p>
    </div>

    <div class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
      <div class="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 class="text-sm font-black uppercase tracking-wider">Transaction history</h2>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="f in TYPE_FILTERS"
            :key="f.value"
            type="button"
            @click="setFilter(f.value)"
            :class="typeFilter === f.value ? 'bg-[#0A1128] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'"
            class="rounded-full px-3 py-1.5 text-[11px] font-bold cursor-pointer border-0 outline-none"
          >
            {{ f.label }}
          </button>
        </div>
      </div>

      <div v-if="loading" class="py-16 text-center">
        <Loader2 class="w-7 h-7 animate-spin mx-auto text-[#0A1128]" />
      </div>
      <div v-else-if="loadError" class="py-12 text-center space-y-3">
        <p class="text-xs font-bold text-rose-600">{{ loadError }}</p>
        <button type="button" @click="fetchTransactions" class="inline-flex items-center gap-1.5 text-xs font-black text-[#0A1128] bg-transparent border-0 cursor-pointer underline">
          <RefreshCw class="w-3.5 h-3.5" /> Try again
        </button>
      </div>
      <div v-else-if="!transactions.length" class="py-14 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">
        No transactions yet.
      </div>
      <ul v-else class="divide-y divide-gray-100">
        <li v-for="t in transactions" :key="t.id" class="flex items-center justify-between gap-3 px-5 py-4">
          <div class="flex items-center gap-3 min-w-0">
            <span
              :class="isCredit(t) ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'"
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            >
              <ArrowDownLeft v-if="isCredit(t)" class="w-4 h-4" />
              <ArrowUpRight v-else class="w-4 h-4" />
            </span>
            <div class="min-w-0">
              <p class="text-xs font-black capitalize truncate">{{ typeLabel(t.type) }}</p>
              <p class="text-[11px] text-gray-500 font-medium truncate">{{ t.description || t.reference }}</p>
              <p class="text-[10px] text-gray-400 font-medium">{{ formatDate(t.created_at) }}</p>
            </div>
          </div>
          <p :class="isCredit(t) ? 'text-emerald-600' : 'text-rose-600'" class="font-mono text-sm font-black shrink-0">
            {{ isCredit(t) ? '+' : '-' }}{{ formatMoney(t.amount) }}
          </p>
        </li>
      </ul>

      <div v-if="total > PAGE_SIZE" class="flex items-center justify-between px-5 py-3 border-t border-gray-100 text-xs font-bold text-gray-500">
        <button type="button" :disabled="page <= 1" @click="goToPage(page - 1)" class="inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer disabled:opacity-30">
          <ChevronLeft class="w-4 h-4" /> Previous
        </button>
        <span>Page {{ page }} of {{ totalPages }}</span>
        <button type="button" :disabled="page >= totalPages" @click="goToPage(page + 1)" class="inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer disabled:opacity-30">
          Next <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
