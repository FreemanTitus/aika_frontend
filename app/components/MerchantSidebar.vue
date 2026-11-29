<!-- components/MerchantSidebar.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, useCookie } from '#app'
import {
  PieChart,
  Boxes,
  Truck,
  PlusCircle,
  Wallet,
  Briefcase,
  UserCog,
  X,
  LogOut,
  Store,
  ChevronRight
} from '@lucide/vue'

const isMenuOpen = defineModel<boolean>('isOpen', { default: false })

const route = useRoute()
const router = useRouter()

const userRole = useCookie<string | null>('user_role', { default: () => 'business' })
const authToken = useCookie('auth_token')

const normalizedRole = computed(() => {
  const raw = String(userRole.value || '').trim().toLowerCase()
  try {
    return decodeURIComponent(raw).replace(/^"+|"+$/g, '').trim()
  } catch {
    return raw.replace(/^"+|"+$/g, '').trim()
  }
})

const isMerchantRole = computed(() => {
  return normalizedRole.value === 'merchant' || normalizedRole.value === 'business'
})

const isRouteActive = (path: string): boolean => {
  return route.path === path || route.path.startsWith(`${path}/`)
}

const navSections = computed(() => {
  if (!isMerchantRole.value) {
    return [
      {
        title: 'Workspace',
        items: [
          { label: 'Overview', to: '/merchant/dashboard', icon: PieChart },
          { label: 'Update Profile', to: '/customer/profile', icon: UserCog }
        ]
      }
    ]
  }

  return [
    {
      title: 'Operations',
      items: [
        { label: 'Overview', to: '/merchant/dashboard', icon: PieChart },
        { label: 'Active Orders', to: '/merchant/orders', icon: Truck },
        { label: 'Manage Inventory', to: '/merchant/inventory', icon: Boxes },
        { label: 'Upload Product', to: '/merchant/products/create', icon: PlusCircle }
      ]
    },
    {
      title: 'Finance & Store',
      items: [
        { label: 'Wallet & Payouts', to: '/merchant/wallet', icon: Wallet },
        { label: 'Business Profile', to: '/merchant/profile/settings', icon: Briefcase }
      ]
    }
  ]
})

const handleLogout = async (): Promise<void> => {
  authToken.value = undefined
  userRole.value = null
  isMenuOpen.value = false
  await router.push('/auth/login')
}
</script>

<template>
  <div>
    <!-- Mobile Backdrop -->
    <div
      @click="isMenuOpen = false"
      :class="[isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none']"
      class="fixed inset-0 z-40 bg-[#0A1128]/50 backdrop-blur-xs transition-opacity duration-300 md:hidden"
    ></div>

    <!-- Sidebar Rail -->
    <aside
      aria-label="Merchant navigation"
      :class="[isMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0']"
      class="fixed top-0 left-0 bottom-0 z-50 flex h-full w-[82vw] max-w-[280px] shrink-0 flex-col justify-between border-r border-gray-200/80 bg-white p-4 transition-transform duration-300 ease-out md:sticky md:top-[73px] md:z-10 md:h-[calc(100vh-73px)] md:w-64 md:overflow-y-auto md:p-5 md:transition-none"
    >
      <div class="space-y-6">
        <!-- Mobile Header -->
        <div class="flex items-center justify-between border-b border-gray-100 pb-3.5 md:hidden">
          <div class="flex items-center gap-2.5">
            <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A1128] text-[#D4F53C]">
              <Store class="h-4 w-4" />
            </div>
            <div>
              <span class="block text-xs font-black uppercase tracking-wider text-[#0A1128]">Merchant Hub</span>
              <span class="block text-[10px] font-bold text-gray-400">Store Control</span>
            </div>
          </div>
          <button
            type="button"
            @click="isMenuOpen = false"
            aria-label="Close navigation menu"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-0 bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-[#0A1128]"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Grouped Navigation Links -->
        <nav class="space-y-6 text-left">
          <div v-for="section in navSections" :key="section.title" class="space-y-1.5">
            <p class="px-3 text-[10px] font-black uppercase tracking-widest text-gray-400">
              {{ section.title }}
            </p>

            <NuxtLink
              v-for="item in section.items"
              :key="item.to"
              :to="item.to"
              @click="isMenuOpen = false"
              :class="[
                isRouteActive(item.to)
                  ? 'bg-[#0A1128] text-white shadow-md shadow-[#0A1128]/15 font-extrabold'
                  : 'text-gray-600 hover:bg-gray-100/80 hover:text-[#0A1128] font-bold'
              ]"
              class="group flex items-center justify-between rounded-2xl px-3 py-2.5 text-xs no-underline transition-all duration-150"
            >
              <span class="flex items-center gap-3 min-w-0">
                <span
                  :class="[
                    isRouteActive(item.to)
                      ? 'bg-[#D4F53C] text-[#0A1128]'
                      : 'bg-gray-100 text-gray-500 group-hover:bg-white group-hover:text-[#0A1128]'
                  ]"
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors"
                >
                  <component :is="item.icon" class="h-4 w-4" />
                </span>
                <span class="truncate">{{ item.label }}</span>
              </span>

              <ChevronRight
                v-if="isRouteActive(item.to)"
                class="h-3.5 w-3.5 shrink-0 text-[#D4F53C]"
              />
            </NuxtLink>
          </div>
        </nav>
      </div>

      <!-- Bottom Status & Logout -->
      <div class="space-y-3 pt-6">
        <div class="rounded-2xl border border-gray-200/80 bg-gray-50/80 p-3.5 text-left">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black uppercase tracking-widest text-gray-400">Live Dispatch</span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 border border-emerald-200/70">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Online
            </span>
          </div>
          <p class="mt-1.5 text-[11px] font-bold text-[#0A1128]">
            Order alerts &amp; sync active
          </p>
        </div>

        <button
          type="button"
          @click="handleLogout"
          class="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-transparent px-3 py-2.5 text-left text-xs font-extrabold text-rose-600 transition hover:border-rose-100 hover:bg-rose-50/80"
        >
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 transition-colors group-hover:bg-rose-100 group-hover:text-rose-600">
            <LogOut class="h-4 w-4" />
          </span>
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  </div>
</template>