<!-- pages/merchant/dashboard.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useCookie, useRuntimeConfig } from '#app'
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Clock,
  ArrowUpRight,
  Plus,
  Layers,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Lock,
  Wallet,
  RefreshCw,
  Receipt
} from '@lucide/vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

definePageMeta({
  layout: 'merchant',
  middleware: 'auth'
})

const config = useRuntimeConfig()
const apiBase = config.public.apiBase

type OrderFilter = 'all' | 'pending' | 'completed' | 'cancelled'
const activeFilter = ref<OrderFilter>('all')
const selectedTimeframe = ref<'days' | 'months'>('days')

const dashboardPayload = ref<any>(null)
const pending = ref<boolean>(true)
const error = ref<any>(null)

const transactionsPayload = ref<{
  escrow_balance: number
  available_balance: number
  pending_count: number
  transactions: any[]
}>({
  escrow_balance: 0,
  available_balance: 0,
  pending_count: 0,
  transactions: []
})
const transactionsLoading = ref<boolean>(false)
const transactionsError = ref<string | null>(null)

const fetchDashboardTransactions = async () => {
  transactionsLoading.value = true
  transactionsError.value = null

  const authToken = useCookie('auth_token')

  try {
    const res: any = await $fetch(`${apiBase}/api/v1/merchant/dashboard/transactions`, {
      method: 'GET',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
      }
    })

    const raw = res?.data || res || {}
    transactionsPayload.value = {
      escrow_balance: Number(raw.escrow_balance ?? 0),
      available_balance: Number(raw.available_balance ?? 0),
      pending_count: Number(raw.pending_count ?? 0),
      transactions: Array.isArray(raw.transactions) ? raw.transactions : []
    }
  } catch (err: any) {
    console.error('Merchant dashboard transactions error:', err)
    transactionsError.value = err?.data?.detail || err?.message || 'Unable to load order transactions.'
  } finally {
    transactionsLoading.value = false
  }
}

const fetchDashboardData = async () => {
  pending.value = true
  error.value = null

  const authToken = useCookie('auth_token')

  try {
    const [summaryRes] = await Promise.all([
      $fetch(`${apiBase}/api/v1/merchant/dashboard/summary`, {
        method: 'GET',
        headers: {
          'ngrok-skip-browser-warning': 'true',
          ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
        }
      }),
      fetchDashboardTransactions()
    ])

    const res: any = summaryRes
    const rawData = res?.data || res || {}
    dashboardPayload.value = {
      metrics: rawData.metrics || {
        total_revenue: 0,
        orders_count: 0,
        success_rate: 0,
        active_deliveries: 0
      },
      orders: rawData.recent_orders || [],
      trends: rawData.chart_trends || { days_labels: [], days_revenue: [], days_volumes: [] },
      subscription: rawData.subscription || {
        has_valid_access: false,
        plan_name: 'No Active Plan',
        remaining_orders: 0,
        is_on_trial: false,
        trial_days_remaining: 0,
        trial_ends_at: null,
        access_reason: 'none'
      }
    }
  } catch (err: any) {
    console.error('Merchant dashboard resolution error:', err)
    error.value = err
  } finally {
    pending.value = false
  }
}

onMounted(() => {
  fetchDashboardData()
})

const subStatus = computed(() => dashboardPayload.value?.subscription || {})
const isOnFreeTrial = computed(() => Boolean(subStatus.value?.is_on_trial))
const hasValidAccess = computed(() => Boolean(subStatus.value?.has_valid_access))
const trialDaysLeft = computed(() => Number(subStatus.value?.trial_days_remaining || 0))

const formattedTrialEndDate = computed(() => {
  const rawDate = subStatus.value?.trial_ends_at
  if (!rawDate) return null
  const parsed = new Date(rawDate)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
})

const filteredOrders = computed(() => {
  if (!dashboardPayload.value?.orders) return []
  if (activeFilter.value === 'all') return dashboardPayload.value.orders
  return dashboardPayload.value.orders.filter((order: any) => order.status === activeFilter.value)
})

const chartData = computed(() => {
  const isDays = selectedTimeframe.value === 'days'
  const trends = dashboardPayload.value?.trends || {}

  return {
    labels: isDays
      ? (trends.days_labels?.length ? trends.days_labels : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    datasets: [
      {
        label: 'Store Revenue (₦)',
        data: isDays
          ? (trends.days_revenue?.length ? trends.days_revenue : [0, 0, 0, 0, 0, 0, 0])
          : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        borderColor: '#84cc16',
        backgroundColor: 'rgba(132, 204, 22, 0.12)',
        fill: true,
        tension: 0.4,
        yAxisID: 'y'
      },
      {
        label: 'Order Volume',
        data: isDays
          ? (trends.days_volumes?.length ? trends.days_volumes : [0, 0, 0, 0, 0, 0, 0])
          : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        borderColor: '#0A1128',
        backgroundColor: 'rgba(10, 17, 40, 0.05)',
        fill: true,
        tension: 0.4,
        yAxisID: 'y1'
      }
    ]
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top' as const }
  },
  scales: {
    y: {
      type: 'linear' as const,
      display: true,
      position: 'left' as const,
      title: { display: true, text: 'Revenue (₦)' }
    },
    y1: {
      type: 'linear' as const,
      display: true,
      position: 'right' as const,
      grid: { drawOnChartArea: false },
      title: { display: true, text: 'Order Count' }
    }
  }
}

const formatCurrency = (value: number) =>
  '₦' + Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const getStatusClass = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'pending':
    case 'assigned':
    case 'in_transit':
    case 'processing':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    default:
      return 'bg-gray-50 text-gray-600 border-gray-200'
  }
}

const getTxStatusClass = (status: string) => {
  if (status?.toLowerCase() === 'pending') {
    return 'bg-amber-50 text-amber-800 border-amber-200'
  }
  return 'bg-emerald-50 text-emerald-700 border-emerald-200'
}
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6 lg:px-8 text-left">
    <div class="max-w-7xl mx-auto space-y-8">

      <!-- TOP LEVEL ACTIONS BAR -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200/80 pb-6">
        <div>
          <span class="inline-block text-[10px] font-black uppercase tracking-widest bg-[#D4F53C] text-[#0A1128] px-3 py-1 rounded-full mb-2">
            Merchant Workspace
          </span>
          <h1 class="text-2xl sm:text-3xl font-black text-[#0A1128] tracking-tight">Vendor Dashboard</h1>
          <p class="text-sm text-gray-500 font-medium mt-1">
            Track orders, escrow settlements, subscription quotas, and store performance.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            @click="fetchDashboardData"
            :disabled="pending"
            class="bg-white hover:bg-gray-50 text-[#0A1128] border border-gray-200 font-bold text-xs uppercase tracking-wider px-3.5 py-3 rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Refresh Dashboard"
          >
            <RefreshCw :class="{ 'animate-spin': pending }" class="w-4 h-4 text-gray-500" />
            <span class="hidden md:inline">Sync</span>
          </button>

          <NuxtLink
            to="/merchant/subscriptions"
            class="bg-white hover:bg-gray-50 text-[#0A1128] border border-gray-200 font-black text-sm px-4 py-3 rounded-xl shadow-xs transition flex items-center gap-2 no-underline"
          >
            <Layers class="w-4 h-4 text-indigo-600" />
            <span>{{ isOnFreeTrial ? 'Trial & Plans' : 'Subscription & Billing' }}</span>
          </NuxtLink>

          <NuxtLink
            to="/merchant/products/create"
            class="bg-[#D4F53C] hover:bg-[#c6ea2c] text-[#0A1128] font-black text-sm px-4 py-3 rounded-xl shadow-xs transition flex items-center gap-2 no-underline"
          >
            <Plus class="w-4 h-4 stroke-[3]" />
            <span>Add New Product</span>
          </NuxtLink>
        </div>
      </div>

      <!-- LOADING STATE -->
      <div v-if="pending" class="py-24 text-center bg-white rounded-[28px] border border-gray-100 shadow-xs">
        <div class="animate-spin rounded-full h-11 w-11 border-b-2 border-[#0A1128] mx-auto"></div>
        <p class="text-gray-500 text-sm mt-4 font-bold">Loading your store overview...</p>
      </div>

      <!-- ERROR STATE WITH RETRY -->
      <div
        v-else-if="error"
        class="py-16 text-center bg-white border border-rose-100 rounded-[28px] p-6 shadow-xs max-w-md mx-auto space-y-3"
      >
        <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle class="w-6 h-6" />
        </div>
        <p class="text-rose-600 font-black text-sm uppercase tracking-wider">Couldn’t Refresh Overview</p>
        <p class="text-xs text-gray-500 font-semibold leading-relaxed">
          {{ error.data?.detail || error.message || 'Please check your connection and try again.' }}
        </p>
        <button
          type="button"
          @click="fetchDashboardData"
          class="mt-2 inline-flex items-center gap-2 bg-[#0A1128] hover:bg-[#16224a] text-[#D4F53C] text-xs font-black uppercase tracking-wider px-5 py-3 rounded-xl transition cursor-pointer border-0"
        >
          <RefreshCw class="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      </div>

      <!-- DASHBOARD CONTENT -->
      <div v-else-if="dashboardPayload" class="space-y-8">

        <!-- 30-DAY FREE TRIAL / SUBSCRIPTION STATUS BANNER -->
        <div
          :class="
            isOnFreeTrial
              ? 'bg-gradient-to-r from-[#0A1128] via-[#111f42] to-[#1b2d5c] border-[#D4F53C]/40'
              : hasValidAccess
                ? 'bg-gradient-to-r from-emerald-950 to-emerald-900 border-emerald-700/60'
                : 'bg-gradient-to-r from-rose-950 to-[#0A1128] border-rose-700/60'
          "
          class="p-6 sm:p-7 rounded-[28px] text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 shadow-md border"
        >
          <div class="flex items-start sm:items-center gap-4">
            <div
              :class="
                isOnFreeTrial
                  ? 'bg-[#D4F53C]/20 text-[#D4F53C]'
                  : hasValidAccess
                    ? 'bg-emerald-400/20 text-emerald-300'
                    : 'bg-rose-400/20 text-rose-300'
              "
              class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
            >
              <Sparkles v-if="isOnFreeTrial" class="w-6 h-6" />
              <ShieldCheck v-else-if="hasValidAccess" class="w-6 h-6" />
              <AlertTriangle v-else class="w-6 h-6" />
            </div>

            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span
                  :class="
                    isOnFreeTrial
                      ? 'bg-[#D4F53C] text-[#0A1128]'
                      : hasValidAccess
                        ? 'bg-emerald-400/20 text-emerald-200'
                        : 'bg-rose-400/20 text-rose-200'
                  "
                  class="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-md"
                >
                  {{
                    isOnFreeTrial
                      ? `30-Day Free Trial · ${trialDaysLeft} ${trialDaysLeft === 1 ? 'Day' : 'Days'} Left`
                      : `Tier: ${subStatus?.plan_name || 'No Active Plan'}`
                  }}
                </span>
                <span v-if="isOnFreeTrial && formattedTrialEndDate" class="text-[11px] text-gray-300 font-semibold">
                  Ends {{ formattedTrialEndDate }}
                </span>
              </div>

              <h3 class="text-base sm:text-lg font-black tracking-tight mt-1.5">
                <template v-if="isOnFreeTrial">
                  You’re on Your 30-Day Free Trial — Storefront &amp; Listings Active
                </template>
                <template v-else-if="hasValidAccess">
                  Subscription Active &amp; Operational
                </template>
                <template v-else-if="subStatus?.access_reason === 'trial_expired'">
                  Your 30-Day Free Trial Has Ended
                </template>
                <template v-else>
                  Subscription Required / Expired
                </template>
              </h3>

              <p class="text-xs text-gray-300 font-medium mt-1 max-w-2xl leading-relaxed">
                <template v-if="isOnFreeTrial">
                  Enjoy full access during your 30-day trial window. Choose a subscription plan anytime before your trial ends so your store stays visible without interruption.
                </template>
                <template v-else-if="hasValidAccess">
                  Remaining order capacity: <strong class="text-white">{{ subStatus?.remaining_orders ?? 'Unlimited' }}</strong>
                </template>
                <template v-else-if="subStatus?.access_reason === 'trial_expired'">
                  Your 30-day free trial expired. Subscribe to a plan to keep your storefront visible, add new products, and receive new orders.
                </template>
                <template v-else>
                  Subscribe to an active plan to publish new products and accept new customer orders.
                </template>
              </p>
            </div>
          </div>

          <NuxtLink
            to="/merchant/subscriptions"
            :class="
              isOnFreeTrial || !hasValidAccess
                ? 'bg-[#D4F53C] text-[#0A1128] hover:bg-[#c6ea2c]'
                : 'bg-white text-emerald-950 hover:bg-emerald-50'
            "
            class="px-5 py-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition shadow-sm flex items-center gap-2 shrink-0 no-underline"
          >
            <Sparkles class="w-4 h-4" />
            <span>
              {{
                isOnFreeTrial
                  ? 'Upgrade Before Trial Ends'
                  : hasValidAccess
                    ? 'Manage Plan'
                    : 'Subscribe / Renew Now'
              }}
            </span>
          </NuxtLink>
        </div>

        <!-- METRICS GRID CARDS -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs hover:shadow-sm transition flex items-center justify-between">
            <div class="space-y-1">
              <span class="text-[11px] font-black uppercase text-gray-400 tracking-wider block">Gross Revenue</span>
              <span class="text-2xl font-black text-[#0A1128] tracking-tight block font-mono">
                {{ formatCurrency(dashboardPayload.metrics.total_revenue) }}
              </span>
            </div>
            <div class="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
              <DollarSign class="w-5 h-5" />
            </div>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs hover:shadow-sm transition flex items-center justify-between">
            <div class="space-y-1">
              <span class="text-[11px] font-black uppercase text-gray-400 tracking-wider block">Total Orders</span>
              <span class="text-2xl font-black text-[#0A1128] tracking-tight block font-mono">
                {{ dashboardPayload.metrics.orders_count }} Vol
              </span>
            </div>
            <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
              <ShoppingBag class="w-5 h-5" />
            </div>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs hover:shadow-sm transition flex items-center justify-between">
            <div class="space-y-1">
              <span class="text-[11px] font-black uppercase text-gray-400 tracking-wider block">Fulfillment Rate</span>
              <span class="text-2xl font-black text-[#0A1128] tracking-tight block font-mono">
                {{ dashboardPayload.metrics.success_rate }}%
              </span>
            </div>
            <div class="w-12 h-12 bg-lime-50 text-[#65a30d] rounded-2xl flex items-center justify-center shrink-0">
              <TrendingUp class="w-5 h-5" />
            </div>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs hover:shadow-sm transition flex items-center justify-between">
            <div class="space-y-1">
              <span class="text-[11px] font-black uppercase text-gray-400 tracking-wider block">Active Runs</span>
              <span class="text-2xl font-black text-[#0A1128] tracking-tight block font-mono">
                {{ dashboardPayload.metrics.active_deliveries }} Active
              </span>
            </div>
            <div class="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center shrink-0">
              <Clock class="w-5 h-5" />
            </div>
          </div>
        </div>

        <!-- ESCROW & ORDER TRANSACTIONS -->
        <div class="bg-white border border-gray-100 rounded-[28px] shadow-xs overflow-hidden">
          <div class="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 class="text-lg font-black text-[#0A1128] tracking-tight flex items-center gap-2">
                <Receipt class="w-4 h-4 text-amber-600" />
                <span>Order Escrow &amp; Settlement Transactions</span>
              </h2>
              <p class="text-xs text-gray-500 font-medium mt-0.5">
                Paid orders stay <strong class="text-amber-700">Pending</strong> in escrow until the customer confirms receipt.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              <div class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-black flex items-center gap-1.5">
                <Lock class="w-3.5 h-3.5 text-amber-700" />
                <span>Escrow: {{ formatCurrency(transactionsPayload.escrow_balance) }}</span>
              </div>
              <div class="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-black flex items-center gap-1.5">
                <Wallet class="w-3.5 h-3.5 text-emerald-700" />
                <span>Available: {{ formatCurrency(transactionsPayload.available_balance) }}</span>
              </div>
              <button
                type="button"
                @click="fetchDashboardTransactions"
                :disabled="transactionsLoading"
                class="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition cursor-pointer disabled:opacity-50"
                title="Refresh Order Transactions"
              >
                <RefreshCw :class="{ 'animate-spin': transactionsLoading }" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div v-if="transactionsError" class="p-6 text-xs font-bold text-rose-600">
            {{ transactionsError }}
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-50/80 text-[10px] font-black uppercase tracking-wider text-gray-400 border-b border-gray-100">
                  <th class="py-3.5 px-6">Order / Reference</th>
                  <th class="py-3.5 px-6">Customer</th>
                  <th class="py-3.5 px-6">Amount</th>
                  <th class="py-3.5 px-6">Status</th>
                  <th class="py-3.5 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100/70 text-sm font-semibold text-gray-600">
                <tr v-for="tx in transactionsPayload.transactions" :key="tx.id" class="hover:bg-gray-50/70 transition">
                  <td class="py-3.5 px-6">
                    <div class="flex flex-col">
                      <span class="font-black text-[#0A1128] text-xs">{{ tx.title }}</span>
                      <span class="font-mono text-[11px] text-gray-400">{{ tx.reference }}</span>
                    </div>
                  </td>
                  <td class="py-3.5 px-6 text-xs font-bold text-gray-800">{{ tx.customer_name }}</td>
                  <td class="py-3.5 px-6 font-mono font-black text-[#0A1128]">{{ formatCurrency(tx.amount) }}</td>
                  <td class="py-3.5 px-6">
                    <span
                      :class="getTxStatusClass(tx.status)"
                      class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md border inline-block"
                    >
                      {{ tx.status_label || tx.status }}
                    </span>
                  </td>
                  <td class="py-3.5 px-6 text-right text-xs text-gray-400 font-mono">
                    {{ tx.created_at ? new Date(tx.created_at).toLocaleDateString('en-NG') : '—' }}
                  </td>
                </tr>
                <tr v-if="!transactionsPayload.transactions.length && !transactionsLoading">
                  <td colspan="5" class="text-center py-12 text-gray-400 text-xs font-bold uppercase tracking-wider">
                    No paid order transactions yet.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- ANALYTICS CHART SECTION -->
        <div class="bg-white p-6 sm:p-7 rounded-[28px] border border-gray-100 shadow-xs space-y-6">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
            <div>
              <h3 class="font-black text-sm uppercase tracking-wider text-[#0A1128] flex items-center gap-2">
                <TrendingUp class="w-4 h-4 text-[#84cc16]" /> Revenue &amp; Store Performance Trends
              </h3>
              <p class="text-xs text-gray-400 mt-0.5">Visualizing sales revenue and order volume over time</p>
            </div>

            <div class="bg-gray-100/80 p-1 rounded-2xl flex items-center gap-1">
              <button
                type="button"
                @click="selectedTimeframe = 'days'"
                :class="selectedTimeframe === 'days' ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs' : 'text-gray-600 hover:text-[#0A1128]'"
                class="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition cursor-pointer border-0"
              >
                Days
              </button>
              <button
                type="button"
                @click="selectedTimeframe = 'months'"
                :class="selectedTimeframe === 'months' ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs' : 'text-gray-600 hover:text-[#0A1128]'"
                class="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition cursor-pointer border-0"
              >
                Months
              </button>
            </div>
          </div>

          <div class="h-80 w-full relative">
            <Line :data="chartData" :options="chartOptions" />
          </div>
        </div>

        <!-- RECENT ORDERS TABLE -->
        <div class="bg-white border border-gray-100 rounded-[28px] shadow-xs overflow-hidden">
          <div class="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h2 class="text-lg font-black text-[#0A1128] tracking-tight">Recent Orders</h2>
            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                v-for="status in ['all', 'pending', 'completed', 'cancelled'] as OrderFilter[]"
                :key="status"
                type="button"
                @click="activeFilter = status"
                :class="[
                  activeFilter === status
                    ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs'
                    : 'bg-gray-100/80 text-gray-600 hover:bg-gray-200/70'
                ]"
                class="px-3.5 py-1.5 rounded-xl text-xs font-black capitalize transition cursor-pointer border-0"
              >
                {{ status }}
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-50/80 text-[10px] font-black uppercase tracking-wider text-gray-400 border-b border-gray-100">
                  <th class="py-4 px-6">Reference ID</th>
                  <th class="py-4 px-6">Customer</th>
                  <th class="py-4 px-6">Total</th>
                  <th class="py-4 px-6">Status</th>
                  <th class="py-4 px-6 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100/70 text-sm font-semibold text-gray-600">
                <tr v-for="order in filteredOrders" :key="order.id" class="hover:bg-gray-50/70 transition">
                  <td class="py-4 px-6 font-mono font-bold text-[#0A1128] text-xs">{{ order.order_reference }}</td>
                  <td class="py-4 px-6">
                    <div class="flex flex-col text-left">
                      <span class="font-black text-[#0A1128]">{{ order.customer_name }}</span>
                      <span class="text-xs text-gray-400 font-medium">{{ order.customer_phone }}</span>
                    </div>
                  </td>
                  <td class="py-4 px-6 font-black text-[#0A1128] font-mono">{{ formatCurrency(order.total_amount) }}</td>
                  <td class="py-4 px-6">
                    <span
                      :class="getStatusClass(order.status)"
                      class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md border inline-block"
                    >
                      {{ order.status }}
                    </span>
                  </td>
                  <td class="py-4 px-6 text-right">
                    <NuxtLink
                      :to="`/merchant/receipts/${order.id}`"
                      class="text-gray-400 hover:text-[#0A1128] p-1.5 inline-flex items-center justify-center rounded-lg hover:bg-gray-100 transition"
                    >
                      <ArrowUpRight class="w-4 h-4" />
                    </NuxtLink>
                  </td>
                </tr>
                <tr v-if="filteredOrders.length === 0">
                  <td colspan="5" class="text-center py-14 text-gray-400 text-xs font-bold uppercase tracking-wider">
                    No orders match this filter.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>