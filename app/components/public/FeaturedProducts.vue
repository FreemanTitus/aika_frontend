<!-- components/public/FeaturedProducts.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import { ShoppingBag, Star, ArrowRight, Tag, Clock } from '@lucide/vue'

const props = defineProps({
  products: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  categories: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const selectedCategory = ref('All')

const filteredProducts = computed(() => {
  if (selectedCategory.value === 'All') return props.products
  return props.products.filter((item) => item.category === selectedCategory.value)
})

const getDisplayPrice = (product: any) => Number(product.current_price ?? product.price ?? 0)

const isDiscountedBonanza = (product: any) => {
  if (!product.bonanza_mode) return false
  const original = Number(product.price ?? 0)
  const current = getDisplayPrice(product)
  return original > 0 && current < original
}

const getDeliveryWindow = (product: any): string => {
  const raw =
    product?.estimated_delivery_time ??
    product?.vendor?.estimated_delivery_time ??
    product?.same_region_delivery_time ??
    product?.vendor?.same_region_delivery_time ??
    product?.inter_region_delivery_time ??
    product?.vendor?.inter_region_delivery_time
  return raw ? String(raw).trim() : ''
}

const getStoreItemUrl = (product: any) => {
  const vendorId =
    product?.vendor_id ??
    product?.vendor?.id ??
    product?.vendor_code ??
    product?.store_code ??
    product?.vendor_slug ??
    product?.vendor?.store_slug

  if (!vendorId) {
    return '/marketplace'
  }

  const basePath = `/store/${encodeURIComponent(String(vendorId))}`
  if (product?.id != null && String(product.id).trim() !== '') {
    return `${basePath}?item=${encodeURIComponent(String(product.id))}`
  }

  return basePath
}
</script>

<template>
  <section id="featured-products" class="py-16 md:py-24 bg-white border-b border-gray-100">
    <div class="max-w-6xl mx-auto px-3.5 sm:px-6">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-10">
        <div class="space-y-2">
          <span class="inline-flex items-center gap-1.5 text-[10px] font-black tracking-widest uppercase text-[#0A1128] bg-[#D4F53C] px-3.5 py-1 rounded-full">
            <ShoppingBag class="w-3.5 h-3.5" /> Featured Picks
          </span>
          <h2 class="text-3xl sm:text-4xl font-black text-[#0A1128] tracking-tight">Featured Store Products</h2>
          <p class="text-gray-500 text-sm font-medium">Gadgets, apparel, home appliances &amp; beauty essentials from verified stores.</p>
        </div>

        <!-- Dynamic Category Tabs (Driven by API product_categories) -->
        <div v-if="categories.length > 0" class="flex flex-wrap gap-2">
          <button
            type="button"
            @click="selectedCategory = 'All'"
            :class="[
              selectedCategory === 'All'
                ? 'bg-[#0A1128] text-[#D4F53C] shadow-md'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200/80'
            ]"
            class="px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer"
          >
            All
          </button>
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            @click="selectedCategory = cat.key"
            :class="[
              selectedCategory === cat.key
                ? 'bg-[#0A1128] text-[#D4F53C] shadow-md'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200/80'
            ]"
            class="px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <div v-if="loading && products.length === 0" class="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        <div
          v-for="n in 3"
          :key="n"
          class="bg-gray-50 rounded-2xl sm:rounded-[28px] border border-gray-100 h-64 animate-pulse"
        ></div>
      </div>

      <div v-else-if="filteredProducts.length === 0" class="text-center py-12 bg-gray-50/70 rounded-3xl border border-gray-100">
        <p class="text-sm font-bold text-gray-400">No featured store products available right now. Check back soon!</p>
      </div>

      <div v-else class="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
        <NuxtLink
          v-for="product in filteredProducts"
          :key="product.id"
          :to="getStoreItemUrl(product)"
          :class="product.bonanza_mode ? 'ring-2 ring-rose-500/70 border-rose-200' : 'border-gray-100'"
          class="group bg-white rounded-2xl sm:rounded-[28px] border overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between no-underline text-[#0A1128]"
        >
          <div>
            <div class="relative h-32 sm:h-52 overflow-hidden bg-gray-100">
              <img
                :src="getMediaUrl(product.image) || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop'"
                :alt="product.name"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div class="absolute top-2 left-2 sm:top-3.5 sm:left-3.5 flex flex-wrap items-center gap-1 sm:gap-1.5">
                <span class="bg-[#0A1128]/90 backdrop-blur-md text-[#D4F53C] text-[8px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 sm:px-3 sm:py-1 rounded-full">
                  {{ product.badge || 'Featured' }}
                </span>
                <span
                  v-if="product.bonanza_mode"
                  class="inline-flex items-center gap-0.5 sm:gap-1 bg-rose-600 text-white text-[8px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-xs"
                >
                  <Tag class="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Bonanza
                </span>
              </div>
            </div>

            <div class="p-3 sm:p-5 space-y-1 sm:space-y-2">
              <div class="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-gray-400">
                <span class="truncate">{{ product.vendor_name }}</span>
                <span class="inline-flex items-center gap-0.5 sm:gap-1 text-[#0A1128] font-black shrink-0">
                  <Star class="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 fill-amber-400" /> {{ Number(product.vendor_rating || 0).toFixed(1) }}
                </span>
              </div>
              <h3 class="text-xs sm:text-base font-black text-[#0A1128] group-hover:text-emerald-700 transition line-clamp-1">
                {{ product.name }}
              </h3>
              <div v-if="getDeliveryWindow(product)" class="pt-0.5">
                <span
                  :title="`Estimated delivery: ${getDeliveryWindow(product)}`"
                  class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[9px] sm:text-[11px] font-bold text-gray-600 max-w-full"
                >
                  <Clock class="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 text-gray-400" />
                  <span class="truncate">{{ getDeliveryWindow(product) }}</span>
                </span>
              </div>
            </div>
          </div>

          <div class="px-3 pb-3 pt-2 sm:px-5 sm:pb-5 sm:pt-2 flex items-center justify-between gap-1.5 border-t border-gray-50">
            <div class="flex flex-col min-w-0">
              <span
                :class="product.bonanza_mode ? 'text-rose-600' : 'text-[#0A1128]'"
                class="text-sm sm:text-lg font-black font-mono leading-none truncate"
              >
                ₦{{ getDisplayPrice(product).toLocaleString() }}
              </span>
              <span
                v-if="isDiscountedBonanza(product)"
                class="text-[10px] sm:text-xs font-bold text-gray-400 line-through font-mono mt-0.5 truncate"
              >
                ₦{{ Number(product.price).toLocaleString() }}
              </span>
            </div>
            <span class="bg-[#D4F53C] group-hover:bg-[#0A1128] text-[#0A1128] group-hover:text-[#D4F53C] text-[10px] sm:text-xs font-black px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl transition inline-flex items-center gap-1 sm:gap-1.5 shrink-0">
              View <ArrowRight class="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </span>
          </div>
        </NuxtLink>
      </div>

      <div class="mt-10 text-center">
        <NuxtLink
          to="/marketplace"
          class="inline-flex items-center gap-2 bg-[#0A1128] hover:bg-[#16224a] text-[#D4F53C] font-black text-xs uppercase tracking-wider px-7 py-4 rounded-2xl shadow-lg transition no-underline"
        >
          <span>Explore All Stores</span>
          <ArrowRight class="w-4 h-4" />
        </NuxtLink>
      </div>
    </div>
  </section>
</template>