<!-- pages/admin/careers/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import {
  Users,
  Search,
  Download,
  CheckCircle2,
  Clock,
  Trash2,
  RefreshCw,
  Mail,
  Filter,
} from '@lucide/vue'

definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

useSeoMeta({
  title: 'Career Waitlist Admin — Aika',
})

interface WaitlistEntry {
  id: number
  full_name: string
  email: string
  track: string
  notified: boolean
  created_at: string
}

const config = useRuntimeConfig()
const authToken = useCookie('auth_token') 

const items = ref<WaitlistEntry[]>([])
const totalCount = ref(0)
const unnotifiedCount = ref(0)
const loading = ref(false)
const errorMessage = ref('')
const busyId = ref<number | null>(null)

const searchQuery = ref('')
const selectedTrack = ref('')
const statusFilter = ref<'all' | 'pending' | 'notified'>('all')

const tracks = [
  'Engineering & Product',
  'City Operations & Fleet',
  'Marketing & Brand Growth',
  'Customer & Rider Support',
]

const apiBase = computed(() => String(config.public.apiBase || '').replace(/\/$/, ''))


const fetchWaitlist = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    const query: Record<string, string | boolean> = {}
    if (selectedTrack.value) query.track = selectedTrack.value
    if (searchQuery.value.trim()) query.q = searchQuery.value.trim()
    if (statusFilter.value === 'pending') query.notified = false
    if (statusFilter.value === 'notified') query.notified = true

    const res = await $fetch<{
      total: number
      unnotified_count: number
      items: WaitlistEntry[] }>(`${apiBase.value}/api/v1/admin/careers/waitlist`, {
      headers: { 
        'ngrok-skip-browser-warning': 'true', 
        Authorization: `Bearer ${authToken.value}` },
      query,
    })

    items.value = res.items
    totalCount.value = res.total
    unnotifiedCount.value = res.unnotified_count
  } catch (err: any) {
    errorMessage.value =
      err?.data?.detail || 'Failed to load career waitlist entries. Ensure you are signed in as admin.'
  } finally {
    loading.value = false
  }
}

const toggleNotified = async (entry: WaitlistEntry) => {
  if (busyId.value) return
  busyId.value = entry.id

  try {
    const updated = await $fetch<WaitlistEntry>(
      `${apiBase.value}/careers/waitlist/${entry.id}`,
      {
        method: 'PATCH',
        headers: { 
        'ngrok-skip-browser-warning': 'true', 
        Authorization: `Bearer ${authToken.value}` },
        body: { notified: !entry.notified },
      }
    )

    const idx = items.value.findIndex((i) => i.id === entry.id)
    if (idx !== -1) items.value[idx] = updated
    unnotifiedCount.value += updated.notified ? -1 : 1
  } catch (err: any) {
    errorMessage.value = err?.data?.detail || 'Could not update notification status.'
  } finally {
    busyId.value = null
  }
}

const removeEntry = async (entry: WaitlistEntry) => {
  if (busyId.value) return
  if (!confirm(`Remove ${entry.email} (${entry.track}) from the waitlist?`)) return

  busyId.value = entry.id
  try {
    await $fetch(`${apiBase.value}/careers/waitlist/${entry.id}`, {
      method: 'DELETE',
      headers: { 
        'ngrok-skip-browser-warning': 'true', 
        Authorization: `Bearer ${authToken.value}` },
    })
    items.value = items.value.filter((i) => i.id !== entry.id)
    totalCount.value = Math.max(0, totalCount.value - 1)
    if (!entry.notified) {
      unnotifiedCount.value = Math.max(0, unnotifiedCount.value - 1)
    }
  } catch (err: any) {
    errorMessage.value = err?.data?.detail || 'Could not delete entry.'
  } finally {
    busyId.value = null
  }
}

const exportCsv = () => {
  const headers = ['ID', 'Full Name', 'Email', 'Track', 'Notified', 'Joined At']
  const rows = items.value.map((i) => [
    i.id,
    `"${(i.full_name || '').replace(/"/g, '""')}"`,
    `"${i.email}"`,
    `"${i.track}"`,
    i.notified ? 'Yes' : 'No',
    `"${new Date(i.created_at).toISOString()}"`,
  ])

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `aika-career-waitlist-${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch([selectedTrack, statusFilter], () => fetchWaitlist())
watch(searchQuery, () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => fetchWaitlist(), 300)
})

onMounted(() => {
  fetchWaitlist()
})
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] text-[#0A1128] font-sans py-10 px-4 sm:px-6">
    <div class="max-w-6xl mx-auto space-y-6">
      <!-- HEADER & STATS -->
      <div
        class="bg-[#0A1128] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div class="space-y-1.5">
          <span
            class="inline-block px-3 py-1 rounded-full bg-[#D4F53C] text-[#0A1128] text-[10px] font-black uppercase tracking-widest"
          >
            Admin &bull; Talent Waitlist
          </span>
          <h1 class="text-2xl sm:text-3xl font-black tracking-tight">
            Careers Waitlist Subscribers
          </h1>
          <p class="text-xs sm:text-sm text-gray-300">
            View, filter, export, and track candidates waiting for Aika open roles.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center min-w-[105px]">
            <div class="text-xl font-black text-[#D4F53C]">{{ totalCount }}</div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-gray-300">Total</div>
          </div>

          <div class="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center min-w-[105px]">
            <div class="text-xl font-black text-white">{{ unnotifiedCount }}</div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-gray-300">
              Pending Alert
            </div>
          </div>

          <button
            @click="exportCsv"
            :disabled="!items.length"
            class="inline-flex items-center gap-2 bg-[#D4F53C] hover:bg-[#c5e82a] disabled:opacity-50 text-[#0A1128] font-black text-xs uppercase tracking-wider px-5 py-4 rounded-2xl transition cursor-pointer border-0"
          >
            <Download class="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <!-- FILTERS BAR -->
      <div
        class="bg-white border border-gray-100 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3"
      >
        <div class="relative flex-1">
          <Search class="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by name or email..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A1128]"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500">
            <Filter class="w-3.5 h-3.5" />
          </div>

          <select
            v-model="selectedTrack"
            class="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-gray-200 text-xs font-bold text-[#0A1128] focus:outline-none"
          >
            <option value="">All Tracks</option>
            <option v-for="t in tracks" :key="t" :value="t">{{ t }}</option>
          </select>

          <select
            v-model="statusFilter"
            class="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-gray-200 text-xs font-bold text-[#0A1128] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Notification</option>
            <option value="notified">Notified</option>
          </select>

          <button
            @click="fetchWaitlist"
            :disabled="loading"
            title="Refresh"
            class="p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-gray-100 border border-gray-200 text-[#0A1128] cursor-pointer"
          >
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          </button>
        </div>
      </div>

      <!-- ERROR ALERT -->
      <div
        v-if="errorMessage"
        class="rounded-2xl bg-red-50 border border-red-200 px-5 py-4 text-sm font-medium text-red-700"
      >
        {{ errorMessage }}
      </div>

      <!-- TABLE -->
      <div class="bg-white border border-gray-100 rounded-3xl shadow-2xs overflow-hidden">
        <div v-if="loading && !items.length" class="p-12 text-center text-sm text-gray-500">
          Loading waitlist subscribers...
        </div>

        <div v-else-if="!items.length" class="p-12 text-center space-y-2">
          <Users class="w-8 h-8 text-gray-300 mx-auto" />
          <p class="text-sm font-bold text-gray-600">No waitlist entries found</p>
          <p class="text-xs text-gray-400">
            Adjust your filters or check back once candidates sign up on /careers.
          </p>
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr
                class="bg-[#F8FAFC] border-b border-gray-100 text-[11px] font-black uppercase tracking-wider text-gray-500"
              >
                <th class="py-3.5 px-5">Candidate</th>
                <th class="py-3.5 px-5">Track</th>
                <th class="py-3.5 px-5">Joined</th>
                <th class="py-3.5 px-5">Status</th>
                <th class="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-sm">
              <tr
                v-for="entry in items"
                :key="entry.id"
                class="hover:bg-[#F8FAFC]/70 transition"
              >
                <td class="py-4 px-5">
                  <div class="font-bold text-[#0A1128]">
                    {{ entry.full_name || '—' }}
                  </div>
                  <a
                    :href="`mailto:${entry.email}`"
                    class="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-[#0A1128] no-underline"
                  >
                    <Mail class="w-3 h-3" />
                    <span>{{ entry.email }}</span>
                  </a>
                </td>

                <td class="py-4 px-5">
                  <span
                    class="inline-block px-3 py-1 rounded-full bg-[#D4F53C]/35 text-[#0A1128] text-xs font-bold"
                  >
                    {{ entry.track }}
                  </span>
                </td>

                <td class="py-4 px-5 text-xs text-gray-500 font-medium whitespace-nowrap">
                  {{ formatDate(entry.created_at) }}
                </td>

                <td class="py-4 px-5 whitespace-nowrap">
                  <span
                    v-if="entry.notified"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold"
                  >
                    <CheckCircle2 class="w-3.5 h-3.5" />
                    <span>Notified</span>
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold"
                  >
                    <Clock class="w-3.5 h-3.5" />
                    <span>Pending</span>
                  </span>
                </td>

                <td class="py-4 px-5 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-2">
                    <button
                      @click="toggleNotified(entry)"
                      :disabled="busyId === entry.id"
                      class="px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer"
                      :class="
                        entry.notified
                          ? 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                          : 'bg-[#0A1128] border-[#0A1128] text-[#D4F53C] hover:opacity-90'
                      "
                    >
                      {{ entry.notified ? 'Mark Pending' : 'Mark Notified' }}
                    </button>

                    <button
                      @click="removeEntry(entry)"
                      :disabled="busyId === entry.id"
                      title="Delete entry"
                      class="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer border-0 bg-transparent"
                    >
                      <Trash2 class="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>