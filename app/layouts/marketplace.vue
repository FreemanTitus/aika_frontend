<!-- layouts/marketplace.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useCookie, useRouter, useRoute } from '#app'
import { ShoppingCart, Plus, Minus, X, ArrowRight, UtensilsCrossed, LogOut } from '@lucide/vue'
import { useCart } from '~/composables/useCart'


const { logoSrc: logoSrc } = useSeasonalLogo('dark')

const router = useRouter()
const route = useRoute()

const authToken = useCookie('auth_token')
const userRole = useCookie('user_role')
const profileId = useCookie('profile_id')

const isAuthenticated = computed(() => !!authToken.value)

// Cart composable and shared drawer state
const { cartItemCount, cartTotal, cartItems, updateQuantity, removeFromCart, fetchServerCart } = useCart()
const isCartDrawerOpen = useState<boolean>('is-global-cart-open', () => false)

const syncCartFromBackend = async () => {
  if (!authToken.value) return
  try {
    await fetchServerCart()
  } catch (err) {
    console.error('Failed to sync cart state:', err)
  }
}

const openCart = async () => {
  isCartDrawerOpen.value = true
  await syncCartFromBackend()
}

// Re-sync cart on navigation, drawer open, and tab/window focus
watch(
  () => route.fullPath,
  () => {
    syncCartFromBackend()
  }
)

watch(isCartDrawerOpen, (open) => {
  if (open) {
    syncCartFromBackend()
  }
})

const handleVisibilityOrFocus = () => {
  if (document.visibilityState === 'visible') {
    syncCartFromBackend()
  }
}

const isMarketplaceActive = computed(() => route.path.startsWith('/marketplace'))
const isDashboardActive = computed(() => route.path.includes('/dashboard'))

// Mobile Drawer Control
const isMenuOpen = ref<boolean>(false)

const toggleMenu = (): void => {
  isMenuOpen.value = !isMenuOpen.value
}

const closeMenu = (): void => {
  isMenuOpen.value = false
}

const handleLogout = async (): Promise<void> => {
  closeMenu()
  authToken.value = undefined
  userRole.value = undefined
  profileId.value = undefined
  await router.push('/auth/login')
}

const formatCurrency = (value: any): string => {
  const num = parseFloat(value)
  return isNaN(num)
    ? '₦0.00'
    : `₦${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

onMounted(() => {
  syncCartFromBackend()
  document.addEventListener('visibilitychange', handleVisibilityOrFocus)
  window.addEventListener('focus', handleVisibilityOrFocus)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
  window.removeEventListener('focus', handleVisibilityOrFocus)
})

const userRoleLogin = useCookie<string | null>('user_role', {
  default: () => null
})

const dashboardRoute = computed(() => {
  const raw = String(userRoleLogin.value || '').trim().toLowerCase()
  const role = (() => {
    try {
      return decodeURIComponent(raw).replace(/^"+|"+$/g, '').trim()
    } catch {
      return raw.replace(/^"+|"+$/g, '').trim()
    }
  })()

  if (role === 'admin' || role === 'superuser') {
    return '/admin/dashboard'
  }
  if (role === 'staff') {
    return '/staff/dashboard'
  }
  if (role === 'agent') {
    return '/agent/dashboard'
  }
  if (role === 'rider') {
    return '/rider/dashboard'
  }
  if (role === 'individual' || role === 'customer') {
    return '/customer/dashboard'
  }
  return '/merchant/dashboard'
})
</script>

<template>
  <div class="min-h-screen flex flex-col font-sans bg-[#F8FAFC] text-[#0A1128] selection:bg-[#D4F53C] selection:text-[#0A1128]">
    <header class="bg-white/95 backdrop-blur-md shadow-xs sticky top-0 z-40 border-b border-gray-100">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex justify-between items-center">
        <!-- BRAND LOGO LINK -->
        <NuxtLink to="/marketplace" class="flex items-center space-x-2.5 group shrink-0">
          <div class="w-20 h-9 flex items-center justify-center transition-transform group-hover:scale-105">
            <img :src="logoSrc" alt="Aika Logo" class="w-full h-full object-contain" />
          </div>
        </NuxtLink>

        <!-- DESKTOP NAVIGATION -->
        <nav class="hidden md:flex items-center space-x-8 font-black text-sm text-[#0A1128]">
          <NuxtLink
            to="/marketplace"
            :class="[
              'hover:text-[#65a30d] transition py-1 relative no-underline',
              isMarketplaceActive
                ? 'text-[#65a30d] after:content-[\'\'] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#84cc16]'
                : 'text-[#0A1128]'
            ]"
          >
            Marketplace
          </NuxtLink>

          <NuxtLink
            v-if="isAuthenticated"
            :to="dashboardRoute"
            :class="[
              'hover:text-[#65a30d] transition py-1 relative no-underline',
              isDashboardActive
                ? 'text-[#65a30d] after:content-[\'\'] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#84cc16]'
                : 'text-[#0A1128]'
            ]"
          >
            Dashboard
          </NuxtLink>
        </nav>

        <!-- DESKTOP RIGHT ACTIONS -->
        <div class="hidden md:flex items-center space-x-3">
          <button
            type="button"
            @click="openCart"
            class="relative p-2.5 bg-gray-100 hover:bg-[#0A1128] hover:text-[#D4F53C] text-[#0A1128] rounded-xl transition cursor-pointer border-0 flex items-center justify-center shadow-2xs"
            title="View Cart"
          >
            <ShoppingCart class="w-5 h-5" />
            <span
              v-if="cartItemCount > 0"
              class="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-xs"
            >
              {{ cartItemCount }}
            </span>
          </button>

          <button
            v-if="isAuthenticated"
            type="button"
            @click="handleLogout"
            class="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl font-bold transition shadow-xs text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer border-0"
          >
            <LogOut class="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>

          <NuxtLink
            v-else
            to="/auth/login"
            class="bg-[#0A1128] hover:bg-[#D4F53C] text-white hover:text-[#0A1128] px-5 py-2.5 rounded-xl font-black transition shadow-xs text-xs uppercase tracking-wider no-underline"
          >
            Login
          </NuxtLink>
        </div>

        <!-- MOBILE RIGHT ACTIONS -->
        <div class="flex items-center space-x-2 md:hidden">
          <button
            type="button"
            @click="openCart"
            class="relative p-2.5 bg-gray-100 text-[#0A1128] rounded-xl transition cursor-pointer border-0 flex items-center justify-center"
            aria-label="Open Cart"
          >
            <ShoppingCart class="w-5 h-5" />
            <span
              v-if="cartItemCount > 0"
              class="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[10px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-white"
            >
              {{ cartItemCount }}
            </span>
          </button>

          <button
            type="button"
            @click="toggleMenu"
            class="text-[#0A1128] p-2 rounded-xl hover:bg-gray-100 transition cursor-pointer border-0 bg-transparent"
            aria-label="Toggle Menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <main class="flex-grow">
      <slot />
    </main>

    <!-- TELEPORTED MOBILE NAVIGATION DRAWER & CART DRAWER -->
    <Teleport to="body">
      <!-- MOBILE BACKDROP OVERLAY -->
      <div
        @click="closeMenu"
        :class="[isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none']"
        class="fixed inset-0 bg-[#0A1128]/50 backdrop-blur-xs transition-opacity duration-300 z-[9998] md:hidden"
      ></div>

      <!-- MOBILE DRAWER -->
      <aside
        :class="[isMenuOpen ? 'translate-x-0' : '-translate-x-full']"
        class="fixed top-0 left-0 h-dvh w-72 max-w-[85vw] bg-white z-[9999] flex flex-col justify-between shadow-2xl transition-transform duration-300 ease-in-out md:hidden overflow-y-auto"
      >
        <div class="p-6 space-y-6">
          <div class="flex items-center justify-between pb-4 border-b border-gray-100">
            <img src="/images/logo.png" alt="Aika Logo" class="h-8 w-auto object-contain" />
            <button
              type="button"
              @click="closeMenu"
              class="text-gray-400 hover:text-[#0A1128] p-1.5 rounded-xl hover:bg-gray-100 transition cursor-pointer border-0 bg-transparent"
              aria-label="Close Menu"
            >
              <X class="w-5 h-5" />
            </button>
          </div>

          <nav class="flex flex-col space-y-3 font-black">
            <NuxtLink
              @click="closeMenu"
              to="/marketplace"
              :class="[
                'px-3.5 py-2.5 rounded-xl transition text-base no-underline',
                isMarketplaceActive ? 'bg-[#D4F53C]/30 text-[#0A1128]' : 'text-[#0A1128] hover:bg-gray-50'
              ]"
            >
              Marketplace
            </NuxtLink>

            <NuxtLink
              v-if="isAuthenticated"
              @click="closeMenu"
              :to="dashboardRoute"
              :class="[
                'px-3.5 py-2.5 rounded-xl transition text-base no-underline',
                isDashboardActive ? 'bg-[#D4F53C]/30 text-[#0A1128]' : 'text-[#0A1128] hover:bg-gray-50'
              ]"
            >
              Dashboard
            </NuxtLink>
          </nav>

          <!-- Primary account action placed right under nav links for easy thumb reach -->
          <div class="pt-3 border-t border-gray-100">
            <button
              v-if="isAuthenticated"
              type="button"
              @click="handleLogout"
              class="w-full flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider py-3 px-4 rounded-xl transition shadow-xs cursor-pointer border-0"
            >
              <LogOut class="w-4 h-4" />
              <span>Log Out</span>
            </button>

            <NuxtLink
              v-else
              @click="closeMenu"
              to="/auth/login"
              class="block text-center bg-[#0A1128] hover:bg-[#D4F53C] text-white hover:text-[#0A1128] text-xs font-black uppercase tracking-wider py-3 px-4 rounded-xl transition shadow-xs no-underline"
            >
              Login Portal
            </NuxtLink>
          </div>
        </div>
      </aside>

      <!-- GLOBAL CART SLIDE-OUT DRAWER -->
      <Transition name="fade">
        <div
          v-if="isCartDrawerOpen"
          @click="isCartDrawerOpen = false"
          class="fixed inset-0 bg-[#0A1128]/50 backdrop-blur-xs z-[100000]"
        ></div>
      </Transition>

      <Transition name="slide-right">
        <div
          v-if="isCartDrawerOpen"
          class="fixed top-0 right-0 h-dvh w-full max-w-md bg-white shadow-2xl z-[100001] flex flex-col overflow-hidden"
        >
          <div class="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/80">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 bg-[#0A1128] text-[#D4F53C] rounded-2xl flex items-center justify-center shadow-xs">
                <ShoppingCart class="w-5 h-5" />
              </div>
              <div>
                <h2 class="text-sm font-black text-[#0A1128] tracking-tight">Your Order</h2>
                <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  {{ cartItemCount }} {{ cartItemCount === 1 ? 'item' : 'items' }}
                </p>
              </div>
            </div>
            <button
              type="button"
              @click="isCartDrawerOpen = false"
              class="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-500 hover:text-[#0A1128] hover:bg-gray-50 transition cursor-pointer shadow-2xs"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-6 space-y-4">
            <div v-if="cartItems.length === 0" class="text-center py-24 space-y-2">
              <ShoppingCart class="w-12 h-12 text-gray-200 mx-auto mb-2 stroke-[1.5]" />
              <p class="text-xs font-black text-gray-400 uppercase tracking-wider">Your cart is currently empty.</p>
            </div>

            <div
              v-for="item in cartItems"
              :key="item.id"
              class="flex gap-4 items-center bg-white border border-gray-100 p-3.5 rounded-2xl shadow-2xs"
            >
              <div class="w-16 h-16 bg-gray-50 rounded-xl overflow-hidden border border-gray-100 shrink-0 flex items-center justify-center">
                <img v-if="item.image" :src="getMediaUrl(item.image)" :alt="item.name" class="w-full h-full object-cover" />
                <UtensilsCrossed v-else class="w-6 h-6 text-gray-300 stroke-[1.5]" />
              </div>

              <div class="flex-1 min-w-0">
                <h4 class="text-xs font-black text-[#0A1128] truncate">{{ item.name }}</h4>
                <p class="text-xs font-black text-emerald-700 font-mono mt-1">
                  {{ formatCurrency(item.price * item.quantity) }}
                </p>
              </div>

              <div class="flex items-center gap-2">
                <div class="flex items-center gap-1 bg-gray-50 rounded-xl p-1 border border-gray-200/80">
                  <button
                    type="button"
                    @click="updateQuantity(item.id, 'decrement')"
                    class="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-[#0A1128] rounded-lg transition cursor-pointer border-0 bg-transparent"
                  >
                    <Minus class="w-3 h-3" />
                  </button>
                  <span class="text-[11px] font-black w-4 text-center text-[#0A1128]">{{ item.quantity }}</span>
                  <button
                    type="button"
                    @click="updateQuantity(item.id, 'increment')"
                    class="w-6 h-6 flex items-center justify-center text-gray-600 hover:text-[#0A1128] rounded-lg transition cursor-pointer border-0 bg-transparent"
                  >
                    <Plus class="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  @click="removeFromCart(item.id)"
                  class="text-rose-400 hover:text-rose-600 p-1.5 cursor-pointer border-0 bg-transparent"
                  title="Remove item"
                >
                  <X class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div class="p-6 border-t border-gray-100 bg-white space-y-4">
            <div class="flex justify-between items-center">
              <span class="text-xs font-black text-gray-400 uppercase tracking-widest">Subtotal</span>
              <span class="text-xl font-black text-[#0A1128] font-mono">{{ formatCurrency(cartTotal) }}</span>
            </div>
            <NuxtLink
              to="/marketplace/checkout"
              @click="isCartDrawerOpen = false"
              class="w-full bg-[#0A1128] hover:bg-[#16224a] text-[#D4F53C] font-black text-xs uppercase tracking-wider py-4 rounded-2xl shadow-lg transition flex items-center justify-center gap-2 no-underline"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight class="w-4 h-4" />
            </NuxtLink>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-right-enter-from,
.slide-right-leave-to {
  transform: translateX(100%);
}
</style>