<!-- pages/admin/vendors/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useCookie, useRuntimeConfig, navigateTo } from '#app'
import {
  ShieldCheck,
  AlertCircle,
  MoreHorizontal,
  CheckCircle2,
  Ban,
  Trash2,
  X,
  AlertTriangle,
  Loader2,
  RefreshCw,
  BadgeCheck,
  Search
} from '@lucide/vue'

definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

const config = useRuntimeConfig()
const apiBase = config.public.apiBase

const authToken = useCookie('auth_token')

const selectedFilter = ref('')
const searchQuery = ref('')
const activeDropdownId = ref<number | null>(null)

// Modal state tracking
const showDeleteModal = ref(false)
const vendorToDelete = ref<{ id: number | null; companyName: string }>({ id: null, companyName: '' })
const isDeleting = ref(false)
const actionError = ref<string | null>(null)

const businessTypes = [
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Retail', value: 'e_commerce' },
  { label: 'Services', value: 'services' }
]

const dashboardPayload = ref<any>(null)
const pending = ref<boolean>(true)
const error = ref<any>(null)

const vendorsList = computed<any[]>(() => {
  const list = dashboardPayload.value?.vendors
  if (!Array.isArray(list)) return []
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return list
  return list.filter((v: any) => {
    const name = String(v.company_name || '').toLowerCase()
    const cac = String(v.cac_reg_number || '').toLowerCase()
    const email = String(v.user?.email || '').toLowerCase()
    const owner = `${v.user?.first_name || ''} ${v.user?.last_name || ''}`.toLowerCase()
    return name.includes(q) || cac.includes(q) || email.includes(q) || owner.includes(q)
  })
})

const stats = computed(() => {
  const list = Array.isArray(dashboardPayload.value?.vendors) ? dashboardPayload.value.vendors : []
  return {
    total: list.length,
    approved: list.filter((v: any) => v.is_approved).length,
    verified: list.filter((v: any) => v.is_verified).length,
    pending: list.filter((v: any) => !v.is_approved).length
  }
})

const fetchVendorsDashboard = async () => {
  pending.value = true
  error.value = null
  actionError.value = null

  try {
    const queryParams: Record<string, string> = {}
    if (selectedFilter.value) {
      queryParams.type = selectedFilter.value
    }

    const res: any = await $fetch(`${apiBase}/api/v1/admin/vendors`, {
      method: 'GET',
      query: queryParams,
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
      }
    })
    dashboardPayload.value = res?.data || res || {}
  } catch (err: any) {
    console.error('Vendors dashboard fetch error:', err)
    error.value = err
  } finally {
    pending.value = false
  }
}

onMounted(() => {
  fetchVendorsDashboard()
  if (typeof window !== 'undefined') {
    window.addEventListener('click', handleOutsideClick)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('click', handleOutsideClick)
  }
})

const handleOutsideClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  if (!target.closest('[data-vendor-menu]')) {
    activeDropdownId.value = null
  }
}

watch(selectedFilter, () => {
  fetchVendorsDashboard()
})

const auditVendor = (id: number) => {
  activeDropdownId.value = null
  navigateTo(`/admin/vendors/${id}`)
}

const toggleMenu = (id: number) => {
  activeDropdownId.value = activeDropdownId.value === id ? null : id
}

const updateVendorAgent = async (vendorId: number, agentId: any) => {
  actionError.value = null
  try {
    await $fetch(`${apiBase}/api/v1/admin/vendors/${vendorId}/assign`, {
      method: 'POST',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        Authorization: `Bearer ${authToken.value}`
      },
      body: {
        assigned_agent_id: agentId ? Number(agentId) : null
      }
    })
    await fetchVendorsDashboard()
  } catch (err: any) {
    actionError.value = err?.data?.detail || 'Failed to update assigned agent.'
  }
}

const toggleApproval = async (vendorId: number, action: string) => {
  activeDropdownId.value = null
  actionError.value = null
  try {
    await $fetch(`${apiBase}/api/v1/admin/vendors/${vendorId}/toggle-approval`, {
      method: 'POST',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        Authorization: `Bearer ${authToken.value}`
      },
      body: {
        action
      }
    })
    await fetchVendorsDashboard()
  } catch (err: any) {
    actionError.value = err?.data?.detail || 'Failed to update vendor approval status.'
  }
}

const confirmDeleteVendor = (vendorId: number, companyName: string) => {
  activeDropdownId.value = null
  actionError.value = null
  vendorToDelete.value = { id: vendorId, companyName }
  showDeleteModal.value = true
}

const executeDelete = async () => {
  if (!vendorToDelete.value.id) return

  isDeleting.value = true
  actionError.value = null
  try {
    await $fetch(`${apiBase}/api/v1/admin/vendors/${vendorToDelete.value.id}`, {
      method: 'DELETE',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        Authorization: `Bearer ${authToken.value}`
      }
    })
    showDeleteModal.value = false
    vendorToDelete.value = { id: null, companyName: '' }
    await fetchVendorsDashboard()
  } catch (err: any) {
    showDeleteModal.value = false
    actionError.value = err?.data?.detail || 'Failed to delete vendor profile anchor.'
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-50/50 p-6 lg:p-10 relative text-left">
    <div class="max-w-7xl mx-auto space-y-6">

      <!-- Header Banner -->
      <div class="bg-[#0A1128] text-white rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div class="space-y-1.5">
          <span class="inline-block px-3 py-1 rounded-full bg-[#D4F53C] text-[#0A1128] text-[10px] font-black uppercase tracking-widest">
            Vendor Directory
          </span>
          <h1 class="text-2xl sm:text-3xl font-black tracking-tight">Vendor Audit &amp; Oversight</h1>
          <p class="text-xs sm:text-sm text-gray-300 font-medium">
            Review vendor clearance, CAC verification, assigned agents, and account status.
          </p>
        </div>

        <!-- Quick KPI Strip -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div class="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center">
            <div class="text-lg font-black text-white">{{ stats.total }}</div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-gray-300">Total</div>
          </div>
          <div class="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center">
            <div class="text-lg font-black text-emerald-400">{{ stats.approved }}</div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-gray-300">Approved</div>
          </div>
          <div class="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center">
            <div class="text-lg font-black text-[#D4F53C]">{{ stats.verified }}</div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-gray-300">CAC Verified</div>
          </div>
          <div class="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center">
            <div class="text-lg font-black text-amber-300">{{ stats.pending }}</div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-gray-300">Pending</div>
          </div>
        </div>
      </div>

      <!-- Filter & Search Toolbar -->
      <div class="bg-white border border-gray-100 rounded-2xl p-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-md">
          <Search class="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search business name, owner, email, or CAC..."
            class="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#0A1128] focus:bg-white transition"
          />
        </div>

        <div class="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            @click="selectedFilter = ''"
            :class="[
              'px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap',
              !selectedFilter
                ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            ]"
          >
            All Vendors
          </button>
          <button
            v-for="bt in businessTypes"
            :key="bt.value"
            type="button"
            @click="selectedFilter = bt.value"
            :class="[
              'px-3.5 py-2 text-xs font-bold rounded-xl transition-all capitalize cursor-pointer whitespace-nowrap',
              selectedFilter === bt.value
                ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            ]"
          >
            {{ bt.label }}
          </button>

          <button
            @click="fetchVendorsDashboard"
            :disabled="pending"
            type="button"
            class="bg-gray-50 border border-gray-200 text-gray-700 text-xs font-bold p-2 rounded-xl transition flex items-center justify-center hover:bg-gray-100 active:scale-95 disabled:opacity-50 cursor-pointer outline-none shrink-0"
            title="Refresh Vendors Ledger"
          >
            <RefreshCw :class="{ 'animate-spin': pending }" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Inline Action Error Banner -->
      <div
        v-if="actionError"
        role="alert"
        class="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700"
      >
        <div class="flex items-start gap-2.5">
          <AlertCircle class="w-4 h-4 shrink-0 text-rose-500 mt-px" />
          <span>{{ actionError }}</span>
        </div>
        <button
          type="button"
          @click="actionError = null"
          class="text-rose-500 hover:text-rose-700 bg-transparent border-0 cursor-pointer p-0"
          aria-label="Dismiss error"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Loading State -->
      <div v-if="pending && !dashboardPayload" class="py-20 text-center space-y-3 bg-white border border-gray-100 rounded-none">
        <Loader2 class="w-8 h-8 animate-spin mx-auto text-[#0A1128]" />
        <p class="text-xs font-bold text-gray-400 uppercase tracking-wider">Synchronizing Ledger Records...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error && !dashboardPayload" class="py-16 text-center bg-white border border-gray-100 rounded-2xl p-6 shadow-sm max-w-md mx-auto space-y-2">
        <div class="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
          <AlertCircle :size="24" />
        </div>
        <p class="text-rose-600 font-black text-sm uppercase tracking-wider">Ledger Synchronization Failure</p>
        <p class="text-xs text-gray-400 font-semibold">
          {{ error?.data?.detail || error?.message || 'Credential token handshake rejected.' }}
        </p>
      </div>

      <!-- Data Table Workspace (sharp/square table background) -->
      <div v-else class="bg-white border border-gray-100 rounded-none shadow-sm overflow-visible">
        <div class="overflow-x-auto rounded-none">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50/90 border-b border-gray-100 text-[11px] font-black text-gray-400 uppercase tracking-wider">
                <th class="py-4 px-6">Vendor</th>
                <th class="py-4 px-6">Category</th>
                <th class="py-4 px-6">Owner</th>
                <th class="py-4 px-6">Status</th>
                <th class="py-4 px-6">Assigned Agent</th>
                <th class="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-sm font-medium">
              <tr v-for="vendor in vendorsList" :key="vendor.id" class="hover:bg-gray-50/70 transition-colors">

                <td class="py-4 px-6 text-gray-900 font-bold">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-[#0A1128] text-[#D4F53C] flex items-center justify-center font-black shrink-0 text-xs">
                      {{ vendor.company_name?.charAt(0).toUpperCase() || 'V' }}
                    </div>
                    <div class="space-y-0.5">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span>{{ vendor.company_name }}</span>
                        <span
                          v-if="vendor.is_verified"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0A1128] text-[#D4F53C] text-[10px] font-black uppercase tracking-wider"
                          :title="vendor.cac_reg_number ? `CAC Verified (${vendor.cac_reg_number})` : 'CAC Verified'"
                        >
                          <BadgeCheck class="w-3 h-3" />
                          <span>Verified</span>
                        </span>
                      </div>
                      <div v-if="vendor.cac_reg_number" class="text-[11px] font-mono text-gray-500">
                        {{ vendor.cac_reg_number }}
                      </div>
                    </div>
                  </div>
                </td>

                <td class="py-4 px-6">
                  <span class="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-bold rounded-lg capitalize">
                    {{ vendor.business_type || 'General' }}
                  </span>
                </td>

                <td class="py-4 px-6 text-gray-600">
                  <div class="text-xs font-bold text-gray-900">{{ vendor.user?.first_name }} {{ vendor.user?.last_name }}</div>
                  <div class="text-[11px] text-gray-400">{{ vendor.user?.email }}</div>
                </td>

                <td class="py-4 px-6 whitespace-nowrap">
                  <span
                    v-if="vendor.is_approved"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    <span>Approved</span>
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    <span>Pending</span>
                  </span>
                </td>

                <td class="py-4 px-6">
                  <select
                    :value="vendor.assigned_agent?.id || null"
                    @change="updateVendorAgent(vendor.id, ($event.target as HTMLSelectElement).value ? ($event.target as HTMLSelectElement).value : null)"
                    class="text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0A1128]/15 focus:border-[#0A1128] cursor-pointer"
                  >
                    <option :value="null">Unassigned</option>
                    <option v-for="agent in dashboardPayload?.staff_agents" :key="agent.id" :value="agent.id">
                      {{ agent.first_name }} {{ agent.last_name }}
                    </option>
                  </select>
                </td>

                <!-- Action Popover Menu -->
                <td class="py-4 px-6 text-right">
                  <div class="inline-block text-left relative" data-vendor-menu>
                    <button
                      type="button"
                      @click.stop="toggleMenu(vendor.id)"
                      class="p-2 bg-gray-50 text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer outline-none"
                      title="Manage Options"
                    >
                      <MoreHorizontal :size="16" />
                    </button>

                    <div
                      v-if="activeDropdownId === vendor.id"
                      class="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-2xl z-50 py-2 divide-y divide-gray-50 text-left"
                    >
                      <div class="px-3 py-1.5">
                        <p class="text-[10px] font-black uppercase tracking-wider text-gray-400">Oversight Actions</p>
                      </div>

                      <div class="py-1">
                        <button
                          type="button"
                          @click="auditVendor(vendor.id)"
                          class="w-full px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 hover:text-[#0A1128] flex items-center gap-2 transition-colors cursor-pointer border-0 bg-transparent"
                        >
                          <ShieldCheck :size="14" />
                          Audit Profile Details
                        </button>
                      </div>

                      <div class="py-1">
                        <button
                          type="button"
                          v-if="!vendor.is_approved"
                          @click="toggleApproval(vendor.id, 'approve')"
                          class="w-full px-4 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50 flex items-center gap-2 transition-colors cursor-pointer border-0 bg-transparent"
                        >
                          <CheckCircle2 :size="14" />
                          Approve Clearance
                        </button>
                        <button
                          type="button"
                          v-else
                          @click="toggleApproval(vendor.id, 'unapprove')"
                          class="w-full px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer border-0 bg-transparent"
                        >
                          <Ban :size="14" />
                          Revoke Approval
                        </button>
                      </div>

                      <div class="py-1">
                        <button
                          type="button"
                          @click="confirmDeleteVendor(vendor.id, vendor.company_name)"
                          class="w-full px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer border-0 bg-transparent"
                        >
                          <Trash2 :size="14" />
                          Delete Profile
                        </button>
                      </div>
                    </div>
                  </div>
                </td>

              </tr>

              <!-- Empty State Matrix -->
              <tr v-if="!vendorsList.length">
                <td colspan="6" class="py-16 text-center text-gray-400 font-semibold text-xs uppercase tracking-wider">
                  No business entities found under this filter scope.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>

    <!-- Custom Deletion Confirmation Modal Overlay -->
    <div v-if="showDeleteModal" class="fixed inset-0 bg-gray-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div class="bg-white border border-gray-100 rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-6 relative animate-in fade-in zoom-in duration-200">

        <button
          type="button"
          @click="showDeleteModal = false"
          class="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors border-0 bg-transparent cursor-pointer"
        >
          <X :size="20" />
        </button>

        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle :size="24" />
          </div>
          <div>
            <h3 class="text-base font-black text-gray-900 tracking-tight">Confirm Profile Deletion</h3>
            <p class="text-xs text-gray-500 font-medium">This action permanently removes unused vendor records.</p>
          </div>
        </div>

        <div class="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs font-semibold text-gray-700 leading-relaxed">
          Are you sure you want to permanently delete <span class="text-gray-900 font-bold">"{{ vendorToDelete.companyName }}"</span>? If the vendor has orders, payouts, or ledger records, suspend the store instead.
        </div>

        <div class="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            @click="showDeleteModal = false"
            class="px-5 py-2.5 bg-gray-100 text-gray-700 text-xs font-bold rounded-xl hover:bg-gray-200 transition-colors cursor-pointer border-0 outline-none"
          >
            Cancel
          </button>

          <button
            type="button"
            @click="executeDelete"
            :disabled="isDeleting"
            class="px-5 py-2.5 bg-rose-600 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-100 hover:bg-rose-700 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer border-0 outline-none"
          >
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin text-white" />
            {{ isDeleting ? 'Purging Anchor...' : 'Yes, Permanently Delete' }}
          </button>
        </div>

      </div>
    </div>

  </div>
</template>