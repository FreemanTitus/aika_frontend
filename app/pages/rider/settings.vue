<!-- pages/rider/settings.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useNuxtApp } from '#app'
import {
  Loader2,
  Banknote,
  Building2,
  CheckCircle2,
  ShieldCheck,
  ChevronDown,
  Search,
  XCircle,
  AlertTriangle
} from '@lucide/vue'

const { $api } = useNuxtApp()

definePageMeta({ layout: 'rider', middleware: 'auth' })

const authToken = useCookie('auth_token')

interface BankOption {
  code: string
  name: string
}

const isLoading = ref(true)
const isSaving = ref(false)
const notification = ref<{ message: string; type: 'success' | 'error' } | null>(null)

// Form state
const payoutSchedule = ref<'daily' | 'weekly'>('daily')
const payoutMethod = ref<'cash' | 'account'>('account')
const isVerified = ref(false)

const isBankDropdownOpen = ref(false)
const bankSearchQuery = ref('')
const isResolvingAccount = ref(false)

const errorMessageTitle = ref<string | null>(null)
const errorMessageDetail = ref<string | null>(null)
const localValidationErrors = ref({
  bankAccountNumber: ''
})

const bankForm = ref({
  bank_name: '',
  bank_code: '',
  account_number: '',
  account_name: ''
})

const bankCodeMap = ref<BankOption[]>([])

const showPopup = (message: string, type: 'success' | 'error' = 'success') => {
  notification.value = { message, type }
  setTimeout(() => {
    if (notification.value?.message === message) notification.value = null
  }, 4000)
}

const triggerErrorPopup = (title: string, detail: string) => {
  errorMessageTitle.value = title
  errorMessageDetail.value = detail
}

const clearErrorPopup = () => {
  errorMessageTitle.value = null
  errorMessageDetail.value = null
}

const normalizeBankEntries = (raw: any): BankOption[] => {
  const payload = raw?.data ?? raw?.banks ?? raw
  if (!payload || typeof payload !== 'object') return []

  if (Array.isArray(payload)) {
    return payload
      .map((item: any) => ({
        code: String(item?.code ?? item?.bank_code ?? '').trim(),
        name: String(item?.name ?? item?.bank_name ?? item?.code ?? '').trim()
      }))
      .filter((b) => b.code)
  }

  return Object.entries(payload)
    .map(([name, code]) => ({
      name: String(name ?? '').trim(),
      code: String(code ?? '').trim()
    }))
    .filter((b) => b.code && b.name)
}

const fetchSupportedBanks = async () => {
  try {
    const res: any = await $api('/api/v1/rider/supported-banks', {
      method: 'GET',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
      }
    })
    bankCodeMap.value = normalizeBankEntries(res).sort((a, b) => a.name.localeCompare(b.name))
  } catch (err) {
    console.error('Supported banks fetch error:', err)
  }
}

const fetchPreferences = async () => {
  try {
    const res: any = await $api('/api/v1/rider/preferences')
    if (res) {
      payoutSchedule.value = res.payout_schedule === 'weekly' ? 'weekly' : 'daily'
      payoutMethod.value = res.payout_method === 'cash' ? 'cash' : 'account'
      if (res.settlement_account) {
        bankForm.value.bank_name = res.settlement_account.bank_name || ''
        bankForm.value.bank_code = String(res.settlement_account.bank_code || '')
        bankForm.value.account_number = res.settlement_account.account_number || ''
        bankForm.value.account_name = res.settlement_account.account_name || ''
        isVerified.value = Boolean(res.settlement_account.is_verified)
      }
    }
  } catch (err: any) {
    if (apiStatus(err) !== 401) {
      triggerErrorPopup('Load Error', apiErrorMessage(err, 'Could not load your settings.'))
    }
  }
}

const onAccountNumberInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  const digitsOnly = target.value.replace(/\D/g, '').slice(0, 10)
  bankForm.value.account_number = digitsOnly
  localValidationErrors.value.bankAccountNumber = ''
  isVerified.value = false
}

const savePreferences = async () => {
  localValidationErrors.value.bankAccountNumber = ''
  const cleanAccountNumber = bankForm.value.account_number.trim()
  const cleanAccountName = bankForm.value.account_name.trim()

  if (payoutMethod.value === 'account') {
    if (!bankForm.value.bank_code) {
      triggerErrorPopup('Select Bank', 'Please choose your bank first.')
      return
    }
    if (!/^\d{10}$/.test(cleanAccountNumber)) {
      localValidationErrors.value.bankAccountNumber = 'Enter a 10-digit account number.'
      return
    }
    if (isResolvingAccount.value || !cleanAccountName || cleanAccountName === 'Checking...') {
      triggerErrorPopup('Please Wait', 'Wait for your account name to load before saving.')
      return
    }
  }

  isSaving.value = true
  try {
    const payload = {
      payout_schedule: payoutSchedule.value,
      payout_method: payoutMethod.value,
      ...(payoutMethod.value === 'account'
        ? {
            bank_name: bankForm.value.bank_name,
            bank_code: bankForm.value.bank_code,
            account_number: cleanAccountNumber,
            account_name: cleanAccountName
          }
        : {})
    }

    const res: any = await $api('/api/v1/rider/preferences', {
      method: 'POST',
      body: payload
    })

    showPopup(res?.message || 'Settings saved!', 'success')
    await fetchPreferences()
  } catch (err: any) {
    if (apiStatus(err) !== 401) {
      triggerErrorPopup('Save Failed', apiErrorMessage(err, 'Could not save your settings.'))
    }
  } finally {
    isSaving.value = false
  }
}

const filteredBanks = computed(() => {
  const q = bankSearchQuery.value.trim().toLowerCase()
  if (!q) return bankCodeMap.value
  return bankCodeMap.value.filter(
    (bank) => bank.name.toLowerCase().includes(q) || bank.code.toLowerCase().includes(q)
  )
})

watch(
  () => [bankForm.value.account_number, bankForm.value.bank_code],
  async ([accNum, code]) => {
    if (!accNum || accNum.length < 10) {
      bankForm.value.account_name = ''
      isResolvingAccount.value = false
      return
    }

    if (/^\d{10}$/.test(accNum) && code) {
      isResolvingAccount.value = true
      bankForm.value.account_name = 'Checking...'

      try {
        const res: any = await $api('/api/v1/rider/resolve-account', {
          method: 'POST',
          headers: {
            'ngrok-skip-browser-warning': 'true',
            ...(authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {})
          },
          body: { account_number: accNum, bank_code: code }
        })

        if (res?.account_name) {
          bankForm.value.account_name = res.account_name
          isVerified.value = true
        } else {
          bankForm.value.account_name = ''
          isVerified.value = false
        }
      } catch (err: any) {
        bankForm.value.account_name = ''
        isVerified.value = false
        triggerErrorPopup(
          'Account Not Found',
          err?.data?.detail || 'Check your bank and account number and try again.'
        )
      } finally {
        isResolvingAccount.value = false
      }
    }
  }
)

onMounted(async () => {
  isLoading.value = true
  await Promise.all([fetchSupportedBanks(), fetchPreferences()])
  if (bankForm.value.bank_code && !bankForm.value.bank_name) {
    const match = bankCodeMap.value.find((b) => b.code === bankForm.value.bank_code)
    if (match) bankForm.value.bank_name = match.name
  }
  isLoading.value = false
})
</script>

<template>
  <div class="max-w-xl mx-auto py-8 px-4 font-sans text-[#0A1128] relative">
    <!-- Error Popup -->
    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="errorMessageTitle"
          class="fixed inset-0 bg-[#0A1128]/60 backdrop-blur-xs z-[10000] flex items-center justify-center p-4"
        >
          <div class="bg-white rounded-[28px] border border-gray-100 p-6 max-w-sm w-full text-center shadow-2xl animate-scale-up space-y-4">
            <div class="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 mx-auto">
              <XCircle class="w-6 h-6 stroke-[2.5]" />
            </div>
            <div class="space-y-1.5">
              <h3 class="text-sm font-black text-[#0A1128] tracking-tight uppercase">{{ errorMessageTitle }}</h3>
              <p class="text-[11px] text-gray-400 font-semibold leading-relaxed">{{ errorMessageDetail }}</p>
            </div>
            <button
              type="button"
              @click="clearErrorPopup"
              class="w-full bg-gray-900 hover:bg-opacity-95 text-white text-xs font-black py-3 rounded-xl transition cursor-pointer border-0 outline-none"
            >
              OK
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <div v-if="isLoading" class="flex justify-center py-20">
      <Loader2 class="animate-spin text-[#84cc16] w-8 h-8" />
    </div>

    <div v-else class="space-y-6">
      <!-- Notification Banner -->
      <transition
        enter-active-class="transform transition duration-300 ease-out"
        enter-from-class="-translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="notification"
          :class="notification.type === 'success' ? 'bg-[#84cc16] text-white' : 'bg-rose-500 text-white'"
          class="p-4 rounded-2xl shadow-lg flex items-center justify-between text-xs font-black uppercase tracking-wider"
        >
          <span>{{ notification.message }}</span>
          <button
            type="button"
            @click="notification = null"
            class="text-white font-bold ml-2 hover:opacity-70 cursor-pointer bg-transparent border-0"
          >
            &times;
          </button>
        </div>
      </transition>

      <!-- Header -->
      <div class="flex items-center justify-between bg-[#0A1128] text-white p-6 rounded-[32px] shadow-xl">
        <div>
          <h2 class="text-xl font-black tracking-tight">Payout Settings</h2>
          <p class="text-[#D4F53C] text-xs font-bold mt-1">Choose how and when you get paid</p>
        </div>
        <NuxtLink
          to="/rider/dashboard"
          class="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition"
        >
          Dashboard
        </NuxtLink>
      </div>

      <div class="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm space-y-6">
        <!-- Payout Schedule -->
        <div class="space-y-3">
          <label class="block font-black uppercase text-[10px] tracking-widest text-gray-400">How Often</label>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              @click="payoutSchedule = 'daily'"
              :class="payoutSchedule === 'daily' ? 'bg-[#0A1128] text-white shadow-lg' : 'bg-gray-50 text-gray-600 border border-gray-200'"
              class="p-4 rounded-2xl font-black text-xs uppercase tracking-wider transition flex flex-col items-center gap-1 cursor-pointer"
            >
              <span>Daily</span>
              <span :class="payoutSchedule === 'daily' ? 'text-[#D4F53C]' : 'text-gray-400'" class="text-[9px] font-bold">Every day</span>
            </button>
            <button
              type="button"
              @click="payoutSchedule = 'weekly'"
              :class="payoutSchedule === 'weekly' ? 'bg-[#0A1128] text-white shadow-lg' : 'bg-gray-50 text-gray-600 border border-gray-200'"
              class="p-4 rounded-2xl font-black text-xs uppercase tracking-wider transition flex flex-col items-center gap-1 cursor-pointer"
            >
              <span>Weekly</span>
              <span :class="payoutSchedule === 'weekly' ? 'text-[#D4F53C]' : 'text-gray-400'" class="text-[9px] font-bold">Once a week</span>
            </button>
          </div>
        </div>

        <!-- Payout Method -->
        <div class="space-y-3">
          <label class="block font-black uppercase text-[10px] tracking-widest text-gray-400">Payment Method</label>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              @click="payoutMethod = 'account'"
              :class="payoutMethod === 'account' ? 'bg-[#84cc16] text-white shadow-lg' : 'bg-gray-50 text-gray-600 border border-gray-200'"
              class="p-4 rounded-2xl font-black text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Building2 class="w-4 h-4" /> Bank
            </button>
            <button
              type="button"
              @click="payoutMethod = 'cash'"
              :class="payoutMethod === 'cash' ? 'bg-[#84cc16] text-white shadow-lg' : 'bg-gray-50 text-gray-600 border border-gray-200'"
              class="p-4 rounded-2xl font-black text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Banknote class="w-4 h-4" /> Cash
            </button>
          </div>
        </div>

        <!-- Bank Account Fields -->
        <transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-2"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div v-if="payoutMethod === 'account'" class="space-y-4 pt-4 border-t border-gray-100">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-black text-xs uppercase text-[#0A1128] tracking-widest flex items-center gap-2">
                <ShieldCheck class="w-4 h-4 text-[#84cc16]" /> Bank Details
              </h3>
              <span
                v-if="isVerified && bankForm.account_name && !isResolvingAccount"
                class="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-700"
              >
                <CheckCircle2 class="w-3 h-3" /> Verified
              </span>
            </div>

            <div class="grid grid-cols-1 gap-4">
              <div class="relative">
                <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Bank</label>
                <button
                  type="button"
                  @click="isBankDropdownOpen = !isBankDropdownOpen"
                  class="w-full text-left px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none text-xs text-[#0A1128] font-black flex justify-between items-center cursor-pointer transition"
                >
                  <span>{{ bankForm.bank_name || 'Select your bank' }}</span>
                  <ChevronDown
                    class="w-4 h-4 text-gray-400 transform transition-transform duration-200"
                    :class="[isBankDropdownOpen ? 'rotate-180' : '']"
                  />
                </button>

                <div
                  v-if="isBankDropdownOpen"
                  class="absolute z-[100001] w-full mt-1 bg-white border border-gray-200 shadow-xl rounded-xl p-2 max-h-52 overflow-y-auto custom-scrollbar text-left animate-slide-in"
                >
                  <div class="relative mb-2 shrink-0">
                    <Search class="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      v-model="bankSearchQuery"
                      type="text"
                      placeholder="Search bank..."
                      class="w-full bg-gray-50 border border-gray-100 rounded-lg pl-9 pr-3 py-2 text-xs font-bold text-gray-700 placeholder-gray-400 focus:outline-none focus:bg-white"
                    />
                  </div>

                  <div class="space-y-0.5">
                    <button
                      v-for="bank in filteredBanks"
                      :key="bank.code"
                      type="button"
                      @click="() => {
                        bankForm.bank_name = bank.name;
                        bankForm.bank_code = bank.code;
                        bankForm.account_name = '';
                        isVerified = false;
                        isBankDropdownOpen = false;
                        bankSearchQuery = '';
                      }"
                      :class="[bankForm.bank_code === bank.code ? 'bg-gray-50 font-black text-[#84cc16]' : 'text-gray-700 font-medium']"
                      class="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-gray-50/80 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>{{ bank.name }}</span>
                    </button>

                    <div v-if="filteredBanks.length === 0" class="text-center py-3 text-xs font-bold text-gray-400 uppercase tracking-tight">
                      No bank found.
                    </div>
                  </div>
                </div>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[10px] font-bold uppercase text-gray-500">Account Number</label>
                <input
                  :value="bankForm.account_number"
                  @input="onAccountNumberInput"
                  maxlength="10"
                  inputmode="numeric"
                  type="text"
                  placeholder="Enter 10 digits"
                  :class="[localValidationErrors.bankAccountNumber ? 'border-rose-400 bg-rose-50/10' : 'border-gray-200 bg-gray-50']"
                  class="w-full border p-3 rounded-xl font-mono text-xs font-bold text-[#0A1128] focus:outline-none focus:border-[#84cc16]"
                />
                <p v-if="localValidationErrors.bankAccountNumber" class="text-[10px] font-bold text-rose-600 flex items-center gap-1 animate-slide-in">
                  <AlertTriangle class="w-3 h-3" /> {{ localValidationErrors.bankAccountNumber }}
                </p>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[10px] font-black uppercase text-gray-400 tracking-wider flex items-center justify-between">
                  <span>Account Name</span>
                  <span v-if="isResolvingAccount" class="text-blue-600 animate-pulse font-bold">Checking...</span>
                </label>
                <div class="relative">
                  <input
                    v-model="bankForm.account_name"
                    type="text"
                    placeholder="Auto-fills after account number"
                    readonly
                    class="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-xs font-semibold text-[#0A1128] focus:outline-none cursor-not-allowed"
                  />
                  <div v-if="isResolvingAccount" class="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 class="w-4 h-4 animate-spin text-blue-600" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </transition>

        <!-- Actions -->
        <div class="pt-2 space-y-3">
          <button
            type="button"
            @click="savePreferences"
            :disabled="isSaving || isResolvingAccount"
            class="w-full py-4 bg-[#0A1128] hover:bg-opacity-90 disabled:opacity-50 text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Loader2 v-if="isSaving || isResolvingAccount" class="animate-spin w-4 h-4 text-white" />
            <span>{{ isSaving ? 'Saving...' : isResolvingAccount ? 'Checking...' : 'Save Settings' }}</span>
          </button>

          <NuxtLink
            to="/rider/dashboard"
            class="block w-full py-4 bg-gray-100 hover:bg-gray-200 text-[#0A1128] text-xs font-black uppercase tracking-widest text-center rounded-2xl transition"
          >
            &larr; Back to Dashboard
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #E5E7EB; border-radius: 4px; }

@keyframes slideIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@keyframes scaleUp { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }

.animate-slide-in { animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.animate-scale-up { animation: scaleUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>