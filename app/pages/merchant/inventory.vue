<!-- pages/merchant/inventory/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useCookie, useRuntimeConfig } from '#app'
import {
  Plus,
  Search,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  Edit3,
  Layers,
  Save,
  X,
  Loader2,
  CheckCircle2,
  Tag,
  Package,
  AlertCircle,
  Trash2,
  RefreshCw
} from '@lucide/vue'

definePageMeta({
  layout: 'merchant',
  middleware: 'auth'
})

const config = useRuntimeConfig()
const apiBase = config.public.apiBase

const authToken = useCookie('auth_token')
const backendHost = apiBase

const resolveProductImage = (imagePath: string | null) => {
  if (!imagePath) return '/images/placeholder.png'
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) return imagePath
  return `${backendHost}${imagePath}`
}

const searchQuery = ref('')
const selectedCategory = ref('all')
const isBatchUpdating = ref(false)
const notificationMessage = ref<string | null>(null)

const activeMatrixProduct = ref<any | null>(null)
const matrixSkuItems = ref<any[]>([])

const isDeletingId = ref<string | null>(null)
const productAwaitingDeletion = ref<{ id: string; name: string } | null>(null)

const catalogData = ref<any[]>([])
const pending = ref<boolean>(true)
const error = ref<any>(null)

const fetchInventoryCatalog = async () => {
  pending.value = true
  error.value = null

  try {
    const res: any = await $fetch(`${apiBase}/api/v1/merchant/inventory`, {
      method: 'GET',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
      }
    })
    catalogData.value = res?.data || res || []
  } catch (err: any) {
    console.error('Merchant inventory catalog resolution error:', err)
    error.value = err
  } finally {
    pending.value = false
  }
}

onMounted(() => {
  fetchInventoryCatalog()
})

const filteredProducts = computed(() => {
  if (!catalogData.value || !Array.isArray(catalogData.value)) return []

  return catalogData.value.filter((prod: any) => {
    const nameStr = (prod?.name || '').toLowerCase()
    const idStr = (prod?.id || '').toUpperCase()
    const matchesSearch =
      nameStr.includes(searchQuery.value.toLowerCase()) ||
      idStr.includes(searchQuery.value.toUpperCase())

    const rawCategory = prod?.category || prod?.sub_category?.category || 'ecommerce'
    const productCategoryNorm = String(rawCategory).toLowerCase()

    if (selectedCategory.value === 'all') return matchesSearch
    return matchesSearch && productCategoryNorm.includes(selectedCategory.value.toLowerCase())
  })
})

const showToast = (msg: string) => {
  notificationMessage.value = msg
  setTimeout(() => {
    notificationMessage.value = null
  }, 4000)
}

const triggerDeleteConfirmationPrompt = (productId: string, productName: string) => {
  productAwaitingDeletion.value = { id: productId, name: productName }
}

const executePermanentCatalogItemPurge = async () => {
  if (!productAwaitingDeletion.value) return

  const targetId = productAwaitingDeletion.value.id
  isDeletingId.value = targetId

  try {
    const response: any = await $fetch(`${apiBase}/api/v1/merchant/inventory/delete/${targetId}`, {
      method: 'DELETE',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        Authorization: authToken.value ? `Bearer ${authToken.value}` : ''
      }
    })

    if (response.status === 'success') {
      showToast(response.message || 'Product listing removed from catalog.')
      productAwaitingDeletion.value = null
      await fetchInventoryCatalog()
    }
  } catch (err: any) {
    const errorDetail = err?.data?.detail || err?.message || 'Unable to delete product right now.'
    showToast(typeof errorDetail === 'string' ? errorDetail : 'Deletion blocked by server.')
  } finally {
    isDeletingId.value = null
  }
}

const handleToggleAvailability = async (product: any) => {
  const originalState = product.is_available
  product.is_available = !originalState

  try {
    const res: any = await $fetch(`${apiBase}/api/v1/merchant/inventory/toggle-status/${product.id}`, {
      method: 'POST',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        Authorization: `Bearer ${authToken.value}`
      }
    })
    showToast(res.message || 'Stock status updated.')
  } catch {
    product.is_available = originalState
    showToast('Failed to update stock status.')
  }
}

const openPricingMatrixDrawer = (product: any) => {
  activeMatrixProduct.value = product
  matrixSkuItems.value = JSON.parse(JSON.stringify(product.sku_items || []))
}

const handleSavePricingMatrix = async () => {
  isBatchUpdating.value = true
  const payload = matrixSkuItems.value.map((sku: any) => ({
    item_id: sku.id,
    stock_qty: parseInt(sku.stock_qty as any) || 0,
    price_override: sku.price_override ? parseFloat(sku.price_override as any) : null,
    is_active: sku.is_active
  }))

  try {
    const res: any = await $fetch(`${apiBase}/api/v1/merchant/inventory/variant-pricing/update`, {
      method: 'POST',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        Authorization: `Bearer ${authToken.value}`
      },
      body: payload
    })
    showToast(res.message || 'SKU variant pricing saved.')
    activeMatrixProduct.value = null
    fetchInventoryCatalog()
  } catch (err: any) {
    showToast(err?.data?.detail || 'Could not save variant pricing.')
  } finally {
    isBatchUpdating.value = false
  }
}

const formatMoney = (val: number) =>
  '₦' + Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6 lg:px-10 relative text-left">
    <!-- TOAST NOTIFICATION -->
    <Transition name="fade">
      <div
        v-if="notificationMessage"
        class="fixed bottom-8 right-8 z-[100] bg-[#0A1128] text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10"
      >
        <CheckCircle2 class="w-5 h-5 text-[#D4F53C] shrink-0" />
        <span class="text-xs font-bold tracking-tight">{{ notificationMessage }}</span>
      </div>
    </Transition>

    <!-- DELETE CONFIRMATION MODAL -->
    <Transition name="fade">
      <div
        v-if="productAwaitingDeletion"
        class="fixed inset-0 bg-[#0A1128]/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4"
      >
        <div class="bg-white rounded-[28px] border border-gray-100 p-6 max-w-sm w-full text-center shadow-2xl animate-scale-up space-y-5">
          <div class="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 mx-auto">
            <Trash2 class="w-6 h-6" />
          </div>

          <div class="space-y-1.5">
            <h3 class="text-base font-black text-[#0A1128] tracking-tight">Delete Product?</h3>
            <p class="text-xs text-gray-500 font-medium leading-relaxed">
              Remove <span class="text-[#0A1128] font-bold">"{{ productAwaitingDeletion.name }}"</span> and its SKU variants from your catalog? This cannot be undone.
            </p>
          </div>

          <div class="flex items-center gap-3 pt-1">
            <button
              :disabled="isDeletingId !== null"
              @click="productAwaitingDeletion = null"
              type="button"
              class="flex-1 bg-gray-100 hover:bg-gray-200/80 text-gray-600 text-xs font-black py-3.5 rounded-xl transition cursor-pointer border-0 disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              :disabled="isDeletingId !== null"
              @click="executePermanentCatalogItemPurge"
              type="button"
              class="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black py-3.5 rounded-xl transition flex items-center justify-center gap-2 shadow-xs cursor-pointer border-0 disabled:bg-rose-400"
            >
              <Loader2 v-if="isDeletingId !== null" class="w-3.5 h-3.5 animate-spin" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <div class="max-w-6xl mx-auto space-y-8">
      <!-- HEADER BAR -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200/80 pb-6">
        <div class="space-y-1">
          <span class="inline-block text-[10px] font-black uppercase tracking-widest bg-[#D4F53C] text-[#0A1128] px-3 py-1 rounded-full">
            Catalog &amp; Stock
          </span>
          <h1 class="text-2xl sm:text-3xl font-black text-[#0A1128] tracking-tight">Inventory</h1>
          <p class="text-sm text-gray-500 font-medium">
            Manage products, toggle live availability, and configure SKU pricing.
          </p>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <button
            type="button"
            @click="fetchInventoryCatalog"
            :disabled="pending"
            class="bg-white hover:bg-gray-50 text-[#0A1128] border border-gray-200 font-bold text-xs uppercase tracking-wider px-3.5 py-3 rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Refresh Catalog"
          >
            <RefreshCw :class="{ 'animate-spin': pending }" class="w-4 h-4 text-gray-500" />
            <span class="hidden md:inline">Refresh</span>
          </button>

          <NuxtLink
            to="/merchant/products/create"
            class="bg-[#D4F53C] hover:bg-[#c6ea2c] text-[#0A1128] font-black text-sm px-5 py-3 rounded-xl shadow-xs transition flex items-center gap-2 no-underline"
          >
            <Plus class="w-4 h-4 stroke-[3]" />
            <span>Add New Product</span>
          </NuxtLink>
        </div>
      </div>

      <!-- SEARCH & CATEGORY FILTER BAR -->
      <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
        <div class="relative flex-1 w-full">
          <Search class="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by product name or ID..."
            class="w-full bg-gray-50/80 border border-gray-200/80 rounded-xl pl-10 pr-4 py-3 text-xs font-semibold text-[#0A1128] placeholder-gray-400 focus:outline-none focus:border-[#0A1128] focus:bg-white transition"
          />
        </div>

        <div class="relative w-full sm:w-64 shrink-0">
          <SlidersHorizontal class="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            v-model="selectedCategory"
            class="w-full bg-gray-50/80 border border-gray-200/80 rounded-xl pl-10 pr-8 py-3 text-xs font-black text-gray-700 focus:outline-none focus:border-[#0A1128] focus:bg-white transition appearance-none cursor-pointer truncate"
          >
            <option value="all">All Categories</option>
            <option value="ecommerce">E-Commerce Retail</option>
            <option value="restaurant">Restaurant Menu</option>
          </select>
          <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-gray-400 text-[10px]">
            ▼
          </div>
        </div>
      </div>

      <!-- LOADING STATE -->
      <div v-if="pending" class="py-24 bg-white rounded-[28px] border border-gray-100 shadow-xs text-center space-y-3">
        <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0A1128] mx-auto"></div>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-widest">Loading catalog items...</p>
      </div>

      <!-- PRODUCT LIST -->
      <div v-else class="space-y-3.5">
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          :class="[!product.is_available ? 'bg-gray-50/80 border-gray-200/70' : 'bg-white border-gray-100']"
          class="p-4 sm:p-5 rounded-2xl border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 transition hover:shadow-sm group"
        >
          <!-- Image + Details -->
          <div class="flex items-center gap-4 min-w-0 flex-1">
            <div class="w-16 h-16 bg-gray-100 rounded-xl border border-gray-200/60 overflow-hidden shrink-0 relative">
              <img
                :src="resolveProductImage(product.image)"
                :alt="product.name"
                class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span
                v-if="product.bonanza_mode"
                class="absolute top-1 left-1 bg-rose-600 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md tracking-wider"
              >
                Promo
              </span>
            </div>

            <div class="space-y-1.5 min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm sm:text-base font-black text-[#0A1128] truncate">
                  {{ product.name }}
                </h3>
                <span
                  :class="
                    product.is_available
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                      : 'bg-gray-100 text-gray-500 border-gray-200'
                  "
                  class="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border"
                >
                  {{ product.is_available ? 'Available' : 'Hidden' }}
                </span>
              </div>

              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 font-semibold">
                <span class="font-mono text-[11px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                  {{ product.id }}
                </span>
                <span class="inline-flex items-center gap-1">
                  <Tag class="w-3 h-3 text-gray-400" />
                  <span class="capitalize">{{ product.category || 'Retail' }}</span>
                </span>
                <span v-if="product.sku_items?.length" class="inline-flex items-center gap-1 text-emerald-700 font-bold">
                  <Package class="w-3 h-3" />
                  <span>{{ product.sku_items.length }} Variants</span>
                </span>
              </div>
            </div>
          </div>

          <!-- Price -->
          <div class="flex flex-row md:flex-col items-baseline md:items-end justify-between border-t md:border-t-0 pt-3 md:pt-0 border-gray-100 shrink-0">
            <span class="text-[10px] font-black uppercase text-gray-400 tracking-wider md:hidden">Price</span>
            <div class="text-right">
              <p
                :class="[
                  product.bonanza_mode && product.discount_price
                    ? 'line-through text-xs text-gray-400 font-bold font-mono'
                    : 'text-base font-black text-[#0A1128] font-mono'
                ]"
              >
                {{ formatMoney(product.price) }}
              </p>
              <p v-if="product.bonanza_mode && product.discount_price" class="text-base font-black text-rose-600 font-mono">
                {{ formatMoney(product.discount_price) }}
              </p>
            </div>
          </div>

          <!-- Availability Toggle & Action Buttons -->
          <div class="flex items-center justify-between md:justify-end gap-5 border-t md:border-t-0 pt-3 md:pt-0 border-gray-100 shrink-0">
            <button
              @click="handleToggleAvailability(product)"
              type="button"
              :title="product.is_available ? 'Hide product' : 'Make product available'"
              class="focus:outline-none transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5 bg-transparent border-0"
            >
              <ToggleRight v-if="product.is_available" class="w-8 h-8 text-[#65a30d]" />
              <ToggleLeft v-else class="w-8 h-8 text-gray-300" />
            </button>

            <div class="flex items-center gap-2">
              <button
                v-if="String(product.category).toLowerCase() !== 'restaurant'"
                @click="openPricingMatrixDrawer(product)"
                type="button"
                title="Configure SKU Variants"
                class="p-2.5 border border-gray-200 rounded-xl bg-white text-gray-600 hover:text-[#0A1128] hover:border-gray-300 transition flex items-center justify-center cursor-pointer"
              >
                <Layers class="w-4 h-4" />
              </button>

              <NuxtLink
                :to="`/merchant/products/edit/${product.id}`"
                title="Edit Product"
                class="p-2.5 border border-gray-200 rounded-xl bg-white text-gray-600 hover:text-[#0A1128] hover:border-gray-300 transition flex items-center justify-center"
              >
                <Edit3 class="w-4 h-4" />
              </NuxtLink>

              <button
                @click="triggerDeleteConfirmationPrompt(product.id, product.name)"
                type="button"
                title="Delete Product"
                class="p-2.5 border border-gray-200 text-gray-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 rounded-xl transition bg-white cursor-pointer"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <!-- EMPTY STATE -->
        <div
          v-if="filteredProducts.length === 0"
          class="py-20 bg-white rounded-[28px] border border-gray-100 text-center p-6 shadow-xs max-w-md mx-auto space-y-2"
        >
          <AlertCircle class="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p class="text-sm font-black text-[#0A1128]">No matching products</p>
          <p class="text-xs text-gray-400 font-medium">
            Try clearing your search or switching the category filter.
          </p>
        </div>
      </div>
    </div>

    <!-- SKU VARIANT PRICING DRAWER -->
    <div
      v-if="activeMatrixProduct"
      class="fixed inset-0 z-50 flex justify-end bg-[#0A1128]/45 backdrop-blur-xs transition-all"
      @click.self="activeMatrixProduct = null"
    >
      <div class="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col p-6 text-left animate-slide-left border-l border-gray-100">
        <div class="flex items-center justify-between border-b border-gray-100 pb-5">
          <div class="space-y-0.5 min-w-0">
            <span class="text-[10px] font-black uppercase tracking-widest bg-[#D4F53C] text-[#0A1128] px-2.5 py-0.5 rounded-full">
              SKU Variants
            </span>
            <h3 class="text-lg font-black text-[#0A1128] tracking-tight pt-1">Variant Pricing &amp; Stock</h3>
            <p class="text-xs text-gray-500 font-semibold truncate max-w-[380px]">
              {{ activeMatrixProduct.name }}
            </p>
          </div>
          <button
            type="button"
            @click="activeMatrixProduct = null"
            class="p-2 hover:bg-gray-100 rounded-xl transition cursor-pointer border-0 bg-transparent"
          >
            <X class="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto py-5 space-y-4 custom-scrollbar">
          <div
            v-for="(sku, index) in matrixSkuItems"
            :key="sku.id"
            :class="[!sku.is_active ? 'opacity-65 bg-gray-100/60' : 'bg-gray-50/80']"
            class="p-5 border border-gray-200/70 rounded-2xl space-y-4 flex flex-col transition"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span
                  class="w-2 h-2 rounded-full"
                  :class="[sku.is_active ? 'bg-emerald-500' : 'bg-gray-300']"
                ></span>
                <span class="text-xs font-mono font-black text-[#0A1128]">
                  {{ sku.sku_code || `Variant #${index + 1}` }}
                </span>
              </div>

              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  v-model="sku.is_active"
                  class="w-4 h-4 rounded border-gray-300 text-[#0A1128] focus:ring-0 cursor-pointer"
                />
                <span class="text-[11px] font-black uppercase text-gray-600 tracking-wider">Active</span>
              </label>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label class="text-[10px] font-black uppercase text-gray-400 tracking-wider">Stock Quantity</label>
                <input
                  type="number"
                  v-model="sku.stock_qty"
                  :disabled="!sku.is_active"
                  class="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0A1128] focus:outline-none focus:border-[#0A1128] disabled:bg-gray-100 disabled:text-gray-400 transition"
                />
              </div>
              <div class="space-y-1.5">
                <label class="text-[10px] font-black uppercase text-gray-400 tracking-wider">Price Override (₦)</label>
                <input
                  type="number"
                  v-model="sku.price_override"
                  :disabled="!sku.is_active"
                  placeholder="Use base price"
                  class="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0A1128] focus:outline-none focus:border-[#0A1128] disabled:bg-gray-100 disabled:text-gray-400 transition"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="border-t border-gray-100 pt-5 flex items-center gap-3">
          <button
            type="button"
            @click="activeMatrixProduct = null"
            class="flex-1 bg-gray-100 hover:bg-gray-200/80 text-gray-600 font-black text-xs py-3.5 rounded-xl transition cursor-pointer border-0"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="handleSavePricingMatrix"
            :disabled="isBatchUpdating"
            class="flex-1 bg-[#0A1128] hover:bg-[#16224a] text-[#D4F53C] font-black text-xs py-3.5 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer border-0"
          >
            <Loader2 v-if="isBatchUpdating" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e5e7eb;
  border-radius: 4px;
}

@keyframes slideLeft {
  from {
    transform: translateX(100%);
  }
  to {
    transform: translateX(0);
  }
}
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

.animate-slide-left {
  animation: slideLeft 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.animate-scale-up {
  animation: scaleUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>