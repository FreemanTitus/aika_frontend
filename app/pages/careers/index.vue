<!-- pages/careers.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import {
  Briefcase,
  Sparkles,
  Code2,
  Bike,
  Headphones,
  Megaphone,
  Bell,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Clock,
  Loader2,
} from '@lucide/vue'

definePageMeta({
  layout: 'default',
})

const config = useRuntimeConfig()

useSeoMeta({
  title: 'Careers — Aika | Open Roles Coming Soon',
  description:
    'Join the team building modern local commerce and on-demand logistics for Nigerian cities. Open roles at Aika are coming soon.',
})

const upcomingTeams = [
  {
    icon: Code2,
    title: 'Engineering & Product',
    description:
      'Backend APIs, cross-platform mobile apps, real-time dispatch routing, and vendor tools built for reliability at scale.',
    tag: 'Coming Soon',
  },
  {
    icon: Bike,
    title: 'City Operations & Fleet',
    description:
      'Rider onboarding, hub coordination, delivery quality assurance, and neighborhood expansion across Nigerian cities.',
    tag: 'Coming Soon',
  },
  {
    icon: Megaphone,
    title: 'Marketing & Brand Growth',
    description:
      'Community campaigns, content creation, local activations, and growing customer adoption across neighborhoods.',
    tag: 'Coming Soon',
  },
  {
    icon: Headphones,
    title: 'Customer & Rider Support',
    description:
      'Fast, empathetic live order resolution keeping shoppers, vendors, and dispatch riders moving smoothly.',
    tag: 'Coming Soon',
  },
]

const fullName = ref('')
const email = ref('')
const selectedTrack = ref('Engineering & Product')
const loading = ref(false)
const submitted = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

const handleNotifySubmit = async () => {
  if (!email.value.trim() || loading.value) return

  loading.value = true
  errorMessage.value = ''

  try {
    const apiBase = String(config.public.apiBase || '').replace(/\/$/, '')
    const res = await $fetch<{ success: boolean; message: string }>(
      `${apiBase}/api/v1/careers/waitlist`,
      {
        method: 'POST',
        body: {
          full_name: fullName.value.trim(),
          email: email.value.trim(),
          track: selectedTrack.value,
        },
      }
    )

    successMessage.value = res.message
    submitted.value = true
  } catch (err: any) {
    errorMessage.value =
      err?.data?.detail || 'Could not save your details right now. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="bg-[#F8FAFC] text-[#0A1128] font-sans">
    <!-- HERO SECTION -->
    <section class="relative overflow-hidden bg-[#0A1128] text-white">
      <div
        class="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#D4F53C]/10 blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"
      ></div>

      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28 relative z-10">
        <div class="max-w-3xl space-y-6">
          <div class="flex flex-wrap items-center gap-2.5">
            <span
              class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white text-xs font-black uppercase tracking-widest"
            >
              <Briefcase class="w-3.5 h-3.5 text-[#D4F53C]" />
              <span>Careers at Aika</span>
            </span>

            <span
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4F53C] text-[#0A1128] text-xs font-black uppercase tracking-widest"
            >
              <Clock class="w-3.5 h-3.5" />
              <span>Coming Soon</span>
            </span>
          </div>

          <h1 class="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
            Help us build the future of
            <span class="text-[#D4F53C]">local commerce &amp; delivery.</span>
          </h1>

          <p class="text-base sm:text-lg text-gray-300 leading-relaxed font-medium">
            We are preparing for launch and gearing up to hire core staff across engineering, city
            operations, marketing, and live support. Our official job board is launching soon—drop your
            details below to be the first to hear when applications open.
          </p>

          <div class="pt-2 flex flex-wrap items-center gap-3.5">
            <a
              href="#talent-alert"
              class="inline-flex items-center gap-2 bg-[#D4F53C] hover:bg-[#c5e82a] text-[#0A1128] font-black text-xs uppercase tracking-wider px-6 py-4 rounded-2xl transition shadow-lg no-underline"
            >
              <Bell class="w-4 h-4" />
              <span>Get Notified When Roles Open</span>
            </a>

            <NuxtLink
              to="/about"
              class="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white border border-white/15 font-black text-xs uppercase tracking-wider px-6 py-4 rounded-2xl transition no-underline"
            >
              <span>Learn About Aika</span>
              <ArrowRight class="w-4 h-4" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- UPCOMING DEPARTMENTS -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-12">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div class="max-w-2xl space-y-3">
          <span
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4F53C]/40 text-[#0A1128] text-[11px] font-black uppercase tracking-widest"
          >
            <Sparkles class="w-3.5 h-3.5" />
            <span>Open Roles Coming Soon</span>
          </span>
          <h2 class="text-2xl sm:text-3xl font-black tracking-tight text-[#0A1128]">
            Teams we are building for launch
          </h2>
          <p class="text-sm sm:text-base text-gray-600">
            No active listings are published just yet as we finalize our launch rollout, but here is
            where we will be hiring first.
          </p>
        </div>

        <div
          class="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-gray-500 bg-white border border-gray-200 px-4 py-2.5 rounded-xl shrink-0"
        >
          <MapPin class="w-4 h-4 text-[#0A1128]" />
          <span>Nigeria &bull; Hybrid &amp; Field Roles</span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          v-for="team in upcomingTeams"
          :key="team.title"
          class="bg-white border border-gray-100 rounded-3xl p-7 shadow-2xs flex flex-col justify-between space-y-5"
        >
          <div class="space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div
                class="w-12 h-12 rounded-2xl bg-[#0A1128] text-[#D4F53C] flex items-center justify-center shrink-0"
              >
                <component :is="team.icon" class="w-6 h-6" />
              </div>

              <span
                class="px-3 py-1 rounded-full bg-[#D4F53C]/35 text-[#0A1128] text-[10px] font-black uppercase tracking-widest"
              >
                {{ team.tag }}
              </span>
            </div>

            <h3 class="text-lg font-black text-[#0A1128] tracking-tight">
              {{ team.title }}
            </h3>
            <p class="text-sm text-gray-600 leading-relaxed">
              {{ team.description }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- TALENT POOL NOTIFY SECTION -->
    <section id="talent-alert" class="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
      <div class="bg-[#0A1128] text-white rounded-3xl p-8 sm:p-12">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div class="lg:col-span-6 space-y-3">
            <span
              class="inline-block px-3 py-1 rounded-full bg-[#D4F53C] text-[#0A1128] text-[10px] font-black uppercase tracking-widest"
            >
              Coming Soon
            </span>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight">
              Join the Aika talent waitlist
            </h2>
            <p class="text-sm sm:text-base text-gray-300 leading-relaxed">
              Want to work with us once our doors open? Leave your email and preferred track, and
              we will notify you as soon as applications go live.
            </p>
          </div>

          <div class="lg:col-span-6">
            <div
              v-if="submitted"
              class="bg-white/10 border border-white/15 rounded-2xl p-6 space-y-2 text-center"
            >
              <CheckCircle2 class="w-10 h-10 text-[#D4F53C] mx-auto" />
              <h3 class="text-base font-black text-white">You're on the list!</h3>
              <p class="text-xs sm:text-sm text-gray-300">
                {{ successMessage }}
              </p>
            </div>

            <form
              v-else
              @submit.prevent="handleNotifySubmit"
              class="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div
                v-if="errorMessage"
                class="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-xs font-medium text-red-200"
              >
                {{ errorMessage }}
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label class="block text-[11px] font-black uppercase tracking-wider text-gray-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    v-model="fullName"
                    type="text"
                    placeholder="Your name"
                    class="w-full px-4 py-3 rounded-xl bg-white text-[#0A1128] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D4F53C]"
                  />
                </div>

                <div>
                  <label class="block text-[11px] font-black uppercase tracking-wider text-gray-300 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    v-model="email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    class="w-full px-4 py-3 rounded-xl bg-white text-[#0A1128] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#D4F53C]"
                  />
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-black uppercase tracking-wider text-gray-300 mb-1.5">
                  Area of Interest
                </label>
                <select
                  v-model="selectedTrack"
                  class="w-full px-4 py-3 rounded-xl bg-white text-[#0A1128] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#D4F53C]"
                >
                  <option v-for="team in upcomingTeams" :key="team.title" :value="team.title">
                    {{ team.title }}
                  </option>
                </select>
              </div>

              <button
                type="submit"
                :disabled="loading"
                class="w-full bg-[#D4F53C] hover:bg-[#c5e82a] disabled:opacity-60 text-[#0A1128] font-black text-xs uppercase tracking-wider py-4 rounded-xl transition cursor-pointer border-0 flex items-center justify-center gap-2"
              >
                <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
                <Bell v-else class="w-4 h-4" />
                <span>{{ loading ? 'Saving...' : 'Notify Me When Hiring Opens' }}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>