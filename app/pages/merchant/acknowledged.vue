<!-- pages/vendor/acknowledged.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useCookie, useRuntimeConfig } from '#app'
import {
  Loader2,
  RefreshCw,
  Package,
  Truck,
  MapPin,
  Phone,
  User,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Store,
} from '@lucide/vue'

definePageMeta({
  layout: 'merchant',
  middleware: 'auth'
})

const config = useRuntimeConfig()
const apiBase = config.public.apiBase
const authToken = useCookie('auth_token', { maxAge: 60 * 60 * 24 * 7 })

interface OrderItemLine {
  id?: string | number
  product_name?: string
  name?: string
  quantity: number
  price?: number
  subtotal?: number
}

interface AcknowledgedOrderItem {
  id?: string | number
  order_id?: string | number
  order_reference?: string
  status: string
  fulfillment_type?: string
  is_delivery?: boolean
  customer_name?: string
  customer_phone?: string
  delivery_address?: string
  total_amount?: number
  delivery_fee?: number
  notes?: string
  created_at?: string
  updated_at?: string
  items?: OrderItemLine[]
  rider_assigned?: boolean
  rider_name?: string | null
}

const getOrderApiId = (order: AcknowledgedOrderItem): string => {
  const raw = order.id ?? order.order_id ?? order.order_reference
  if (raw === undefined || raw === null) return ''
  const str = String(raw).trim()
  return str === '' || str === 'undefined' || str === 'null' ? '' : str
}

const getOrderRef = (order: AcknowledgedOrderItem): string =>
  String(order.order_reference || order.id || order.order_id || '')

const orders = ref<AcknowledgedOrderItem[]>([])
const isLoading = ref(true)
const deliveryOnly = ref(false)
const searchQuery = ref('')
const sendingOrderIds = ref<Record<string, boolean>>({})
const confirmSendOrder = ref<AcknowledgedOrderItem | null>(null)

const alertModal = ref<{ title: string; message: string; type: 'error' | 'success' } | null>(null)

const triggerAlert = (title: string, message: string, type: 'error' | 'success' = 'error') => {
  alertModal.value = { title, message, type }
}

const getAuthHeaders = () => ({
  'ngrok-skip-browser-warning': 'true',
  ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {}),
})

const isDeliveryOrder = (order: AcknowledgedOrderItem): boolean => {
  if (typeof order.is_delivery === 'boolean') return order.is_delivery
  const fType = String(order.fulfillment_type || '').toLowerCase()
  if (fType === 'pickup' || fType === 'self_pickup') return false
  return Boolean(order.delivery_address)
}

const filteredOrders = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return orders.value
  return orders.value.filter((o) => {
    const refMatch = getOrderRef(o).toLowerCase().includes(q)
    const custMatch = String(o.customer_name || '').toLowerCase().includes(q)
    const phoneMatch = String(o.customer_phone || '').toLowerCase().includes(q)
    const addrMatch = String(o.delivery_address || '').toLowerCase().includes(q)
    return refMatch || custMatch || phoneMatch || addrMatch
  })
})

const sentForm = ref({
  carrier_name: '',
  waybill_number: '',
  driver_phone: '',
})

const openSendModal = (order: AcknowledgedOrderItem) => {
  sentForm.value = {
    carrier_name: '',
    waybill_number: '',
    driver_phone: '',
  }
  confirmSendOrder.value = order
}

const fetchAcknowledgedOrders = async () => {
  isLoading.value = true
  try {
    const res = await $fetch<AcknowledgedOrderItem[]>(`${apiBase}/api/v1/merchant/acknowledged`, {
      headers: getAuthHeaders(),
      query: { delivery_only: deliveryOnly.value },
    })
    orders.value = Array.isArray(res) ? res : []
  } catch (err: any) {
    console.error('Failed to fetch acknowledged orders', err)
    triggerAlert(
      'Load Failed',
      err?.data?.detail || 'Could not load acknowledged orders right now.'
    )
  } finally {
    isLoading.value = false
  }
}

const toggleDeliveryFilter = async (val: boolean) => {
  if (deliveryOnly.value === val) return
  deliveryOnly.value = val
  await fetchAcknowledgedOrders()
}

const markOrderAsSent = async (order: AcknowledgedOrderItem) => {
  const targetId = getOrderApiId(order)
  if (!targetId) {
    triggerAlert('Missing Order ID', 'This order item is missing a valid ID from the API response.')
    return
  }
  if (sendingOrderIds.value[targetId]) return

  sendingOrderIds.value[targetId] = true
  try {
    const res: any = await $fetch(
      `${apiBase}/api/v1/merchant/orders/${encodeURIComponent(targetId)}/mark-sent`,
      {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: {
          carrier_name: sentForm.value.carrier_name.trim(),
          waybill_number: sentForm.value.waybill_number.trim(),
          driver_phone: sentForm.value.driver_phone.trim(),
        },
      }
    )

    orders.value = orders.value.filter((item) => getOrderApiId(item) !== targetId)
    confirmSendOrder.value = null
    triggerAlert(
      'Order Marked Sent',
      res?.message ||
        `Order #${getOrderRef(order)} marked as ${res?.order_status || 'waybill_sent'}${
          res?.sms_sent ? ' (customer SMS sent)' : ''
        }.`,
      'success'
    )
  } catch (err: any) {
    triggerAlert(
      'Action Failed',
      err?.data?.detail || err?.data?.message || 'Could not mark this order as sent.'
    )
  } finally {
    sendingOrderIds.value[targetId] = false
  }
}

const formatTimeAgo = (iso?: string): string => {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onMounted(fetchAcknowledgedOrders)
</script>

<template>
  <div class="max-w-3xl mx-auto py-8 px-4 font-sans text-[#0A1128] text-left space-y-6">
    <!-- Header Banner -->
    <div class="bg-[#0A1128] text-white p-6 rounded-[32px] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <span class="bg-[#D4F53C] text-[#0A1128] text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            Ready to Dispatch
          </span>
          <span class="text-xs font-bold text-gray-300">
            {{ orders.length }} {{ orders.length === 1 ? 'Order' : 'Orders' }}
          </span>
        </div>
        <h1 class="text-xl font-black tracking-tight mt-1.5">Acknowledged Orders</h1>
        <p class="text-xs text-gray-300 mt-0.5">
          Orders currently in processing. Mark an order as <span class="text-[#D4F53C] font-bold">Sent</span> once handed over or ready for dispatch.
        </p>
      </div>

      <button
        type="button"
        @click="fetchAcknowledgedOrders"
        :disabled="isLoading"
        class="self-start sm:self-center inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer border-0 outline-none disabled:opacity-50"
      >
        <RefreshCw :class="{ 'animate-spin': isLoading }" class="w-4 h-4 text-[#D4F53C]" />
        <span>Refresh</span>
      </button>
    </div>

    <!-- Filter & Search Controls -->
    <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      <div class="grid grid-cols-2 gap-1.5 bg-gray-100 p-1 rounded-2xl shrink-0">
        <button
          type="button"
          @click="toggleDeliveryFilter(false)"
          :class="!deliveryOnly ? 'bg-white shadow-sm text-[#0A1128]' : 'text-gray-500'"
          class="px-4 py-2 font-black text-[10px] uppercase tracking-widest rounded-xl transition cursor-pointer border-0 outline-none bg-transparent"
        >
          All Acknowledged
        </button>
        <button
          type="button"
          @click="toggleDeliveryFilter(true)"
          :class="deliveryOnly ? 'bg-white shadow-sm text-[#0A1128]' : 'text-gray-500'"
          class="px-4 py-2 font-black text-[10px] uppercase tracking-widest rounded-xl transition cursor-pointer border-0 outline-none bg-transparent"
        >
          Delivery Only
        </button>
      </div>

      <input
        v-model="searchQuery"
        type="text"
        placeholder="Search by order ref, customer, phone..."
        class="w-full sm:max-w-xs px-4 py-2.5 rounded-2xl border border-gray-200 bg-white text-xs font-semibold text-[#0A1128] focus:outline-none focus:border-[#84cc16]"
      />
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center py-20">
      <Loader2 class="w-7 h-7 animate-spin text-[#84cc16]" />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredOrders.length === 0"
      class="bg-white border border-gray-100 rounded-[28px] p-10 text-center space-y-2 shadow-sm"
    >
      <div class="bg-gray-100 w-12 h-12 rounded-2xl flex items-center justify-center mx-auto text-gray-400">
        <Package class="w-6 h-6" />
      </div>
      <h3 class="text-sm font-black text-[#0A1128]">No Acknowledged Orders</h3>
      <p class="text-xs font-semibold text-gray-500">
        {{
          searchQuery
            ? 'No orders matched your search filter.'
            : deliveryOnly
              ? 'There are no delivery orders currently waiting to be sent.'
              : 'All acknowledged orders have already been sent out.'
        }}
      </p>
    </div>

    <!-- Orders List -->
    <div v-else class="space-y-4">
      <div
        v-for="order in filteredOrders"
        :key="getOrderApiId(order) || getOrderRef(order)"
        class="bg-white p-5 rounded-[28px] border border-gray-100 shadow-sm space-y-4"
      >
        <!-- Top Row: Reference, Badges, Timestamp -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-xs font-black bg-[#0A1128] text-[#D4F53C] px-2.5 py-1 rounded-lg">
              #{{ getOrderRef(order) }}
            </span>

            <span
              :class="
                isDeliveryOrder(order)
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-sky-50 text-sky-700'
              "
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider"
            >
              <Truck v-if="isDeliveryOrder(order)" class="w-3 h-3" />
              <Store v-else class="w-3 h-3" />
              {{ isDeliveryOrder(order) ? 'Delivery' : 'Store Pickup' }}
            </span>

            <span class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-black uppercase tracking-wider">
              {{ order.status || 'Processing' }}
            </span>
          </div>

          <span v-if="order.created_at" class="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400">
            <Clock class="w-3 h-3" /> {{ formatTimeAgo(order.created_at) }}
          </span>
        </div>

        <!-- Customer & Address Details -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50/80 p-3.5 rounded-2xl text-xs font-bold text-gray-700">
          <div class="space-y-1">
            <p v-if="order.customer_name" class="flex items-center gap-1.5 text-[#0A1128]">
              <User class="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span>{{ order.customer_name }}</span>
            </p>
            <p v-if="order.customer_phone" class="flex items-center gap-1.5 text-gray-600">
              <Phone class="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span>{{ order.customer_phone }}</span>
            </p>
          </div>

          <div class="space-y-1">
            <p v-if="order.delivery_address" class="flex items-start gap-1.5 text-gray-600">
              <MapPin class="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
              <span>{{ order.delivery_address }}</span>
            </p>
            <p v-if="order.rider_name" class="text-[11px] text-emerald-700">
              Assigned Rider: {{ order.rider_name }}
            </p>
          </div>
        </div>

        <!-- Line Items Breakdown -->
        <div v-if="order.items && order.items.length > 0" class="space-y-1.5 border-t border-b border-gray-100 py-3">
          <p class="text-[10px] font-black uppercase tracking-wider text-gray-400">Order Items</p>
          <div
            v-for="(item, idx) in order.items"
            :key="item.id || idx"
            class="flex items-center justify-between text-xs font-bold text-gray-700"
          >
            <span>
              <span class="font-mono text-[#0A1128]">{{ item.quantity }}x</span>
              {{ item.product_name || item.name }}
            </span>
            <span v-if="item.subtotal !== undefined || item.price !== undefined" class="font-mono text-gray-600">
              ₦{{ Number(item.subtotal ?? (item.price || 0) * item.quantity).toLocaleString() }}
            </span>
          </div>
        </div>

        <!-- Footer: Total & 'Sent' Action Button -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <p class="text-[10px] font-black uppercase tracking-wider text-gray-400">Order Total</p>
            <p class="text-base font-black font-mono text-[#0A1128]">
              ₦{{ Number(order.total_amount || 0).toLocaleString() }}
            </p>
          </div>

          <button
            type="button"
            @click="openSendModal(order)"
            :disabled="sendingOrderIds[getOrderApiId(order)]"
            class="inline-flex items-center justify-center gap-2 bg-[#84cc16] hover:bg-[#77b713] disabled:opacity-50 text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg transition cursor-pointer border-0 outline-none"
          >
            <Loader2 v-if="sendingOrderIds[getOrderApiId(order)]" class="w-4 h-4 animate-spin" />
            <Send v-else class="w-4 h-4" />
            <span>{{ sendingOrderIds[getOrderApiId(order)] ? 'Updating...' : 'Mark as Sent' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Confirm 'Sent' Modal -->
    <div
      v-if="confirmSendOrder"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1128]/80 backdrop-blur-sm"
    >
      <div class="bg-white w-full max-w-sm rounded-[32px] p-6 space-y-4 text-left shadow-2xl">
        <div class="flex items-center gap-3">
          <div class="bg-[#84cc16]/15 text-[#65a30d] p-3 rounded-2xl">
            <Send class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-black text-base text-[#0A1128]">Confirm Order Dispatch</h3>
            <p class="text-[11px] font-semibold text-gray-500">
              Order <span class="font-mono font-bold text-[#0A1128]">#{{ getOrderRef(confirmSendOrder) }}</span>
            </p>
          </div>
        </div>

        <p class="text-xs font-semibold text-gray-600 leading-relaxed">
          Optionally add carrier or waybill details before marking this order as <span class="font-bold text-[#0A1128]">Sent</span>:
        </p>

        <div class="space-y-2.5 text-xs">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
              Carrier / Logistics Name
            </label>
            <input
              v-model="sentForm.carrier_name"
              type="text"
              placeholder="e.g. GIGL, Dispatch Bike"
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-[#0A1128] focus:outline-none focus:border-[#84cc16]"
            />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
              Waybill Number
            </label>
            <input
              v-model="sentForm.waybill_number"
              type="text"
              placeholder="Optional waybill ref"
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-[#0A1128] font-mono focus:outline-none focus:border-[#84cc16]"
            />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
              Driver / Rider Phone
            </label>
            <input
              v-model="sentForm.driver_phone"
              type="text"
              placeholder="e.g. 08012345678"
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-[#0A1128] font-mono focus:outline-none focus:border-[#84cc16]"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            @click="confirmSendOrder = null"
            :disabled="sendingOrderIds[getOrderApiId(confirmSendOrder)]"
            class="py-3 rounded-xl bg-gray-100 font-black text-xs uppercase cursor-pointer border-0 outline-none disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="markOrderAsSent(confirmSendOrder)"
            :disabled="sendingOrderIds[getOrderApiId(confirmSendOrder)]"
            class="py-3 rounded-xl bg-[#84cc16] hover:bg-[#77b713] text-white font-black text-xs uppercase shadow-lg cursor-pointer border-0 outline-none disabled:opacity-50"
          >
            {{ sendingOrderIds[getOrderApiId(confirmSendOrder)] ? 'Sending...' : 'Confirm Sent' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Global Alert Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="alertModal" class="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-white w-full max-w-sm rounded-[28px] shadow-2xl border border-gray-100 p-6 text-center space-y-4 animate-scale-up">
            <div
              :class="[alertModal.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600']"
              class="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-inner"
            >
              <CheckCircle2 v-if="alertModal.type === 'success'" class="w-6 h-6 stroke-[2.5]" />
              <XCircle v-else class="w-6 h-6 stroke-[2.5]" />
            </div>
            <div class="space-y-1">
              <h3 class="text-xs font-black uppercase tracking-wider text-gray-400">{{ alertModal.title }}</h3>
              <p class="text-xs text-gray-700 font-semibold leading-relaxed">{{ alertModal.message }}</p>
            </div>
            <button
              type="button"
              @click="alertModal = null"
              class="w-full py-3.5 bg-[#0A1128] text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md cursor-pointer border-0 outline-none"
            >
              Acknowledge
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
@keyframes scaleUp {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
.animate-scale-up {
  animation: scaleUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>