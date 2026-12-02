<!-- pages/about.vue -->
<script setup lang="ts">
import {
  Store,
  Bike,
  ShoppingBag,
  ShieldCheck,
  Zap,
  Wallet,
  MapPin,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from '@lucide/vue'


definePageMeta({
  layout: 'default'
})

useSeoMeta({
  title: 'About Us — Aika | Local Commerce & On-Demand Logistics',
  description:
    'Aika is a modern local commerce and on-demand logistics platform built for Nigerian cities—connecting neighborhood restaurants, retail stores, and verified dispatch riders.',
})

const pillars = [
  {
    icon: ShoppingBag,
    title: 'Everyday Shopping & Food Delivery',
    description:
      'Discover neighborhood restaurants, groceries, and retail stores in one clean storefront—with live order tracking from kitchen or shelf straight to your doorstep.',
  },
  {
    icon: Bike,
    title: 'On-Demand Intra-City Errands',
    description:
      'Send packages, documents, and urgent deliveries across town in minutes through our network of verified, route-tracked dispatch riders.',
  },
  {
    icon: Store,
    title: 'Digital Storefronts for Vendors',
    description:
      'Equip local businesses with instant online catalogs, real-time order management, escrow-protected settlements, and automated payouts.',
  },
]

const values = [
  {
    icon: Zap,
    title: 'Speed Without Guesswork',
    detail: 'Transparent delivery fees, clear ETAs, and live dispatch updates from checkout to drop-off.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified & Protected',
    detail: 'Every rider and vendor goes through structured onboarding, while escrow-backed settlements protect every order.',
  },
  {
    icon: Wallet,
    title: 'Built for Local Growth',
    detail: 'Fair vendor tools, instant payout workflows, and local-first logistics designed for Nigerian cities.',
  },
]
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
          <div
            class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#D4F53C] text-xs font-black uppercase tracking-widest"
          >
            <Sparkles class="w-3.5 h-3.5" />
            <span>About Aika</span>
          </div>

          <h1 class="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
            Modern local commerce &amp; on-demand logistics built for
            <span class="text-[#D4F53C]">Nigerian cities.</span>
          </h1>

          <p class="text-base sm:text-lg text-gray-300 leading-relaxed font-medium">
            By bringing neighborhood restaurants, retail stores, and verified dispatch riders onto
            one seamless web and mobile ecosystem, Aika makes everyday shopping, food delivery, and
            intra-city errands fast, transparent, and reliable—while empowering local vendors with
            digital storefronts, automated payouts, and real-time order management.
          </p>

          <div class="pt-2 flex flex-wrap items-center gap-3.5">
            <NuxtLink
              to="/marketplace"
              class="inline-flex items-center gap-2 bg-[#D4F53C] hover:bg-[#c5e82a] text-[#0A1128] font-black text-xs uppercase tracking-wider px-6 py-4 rounded-2xl transition shadow-lg no-underline"
            >
              <span>Explore Marketplace</span>
              <ArrowRight class="w-4 h-4" />
            </NuxtLink>

            <NuxtLink
              to="/merchant/register"
              class="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white border border-white/15 font-black text-xs uppercase tracking-wider px-6 py-4 rounded-2xl transition no-underline"
            >
              <span>Partner as a Vendor</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- MISSION & ECOSYSTEM OVERVIEW -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div class="lg:col-span-6 space-y-5">
          <span
            class="inline-block px-3 py-1 rounded-full bg-[#D4F53C]/40 text-[#0A1128] text-[11px] font-black uppercase tracking-widest"
          >
            Our Mission
          </span>
          <h2 class="text-2xl sm:text-4xl font-black tracking-tight text-[#0A1128] leading-tight">
            Connecting neighborhoods through reliable commerce and swift dispatch.
          </h2>
          <p class="text-gray-600 text-sm sm:text-base leading-relaxed">
            Local businesses are the heartbeat of Nigerian cities, yet fragmented logistics and
            manual order handling often slow down growth. Aika bridges the gap between buyers,
            neighborhood vendors, and trusted riders in a single unified platform.
          </p>
          <p class="text-gray-600 text-sm sm:text-base leading-relaxed">
            Whether a customer is ordering lunch, restocking household essentials, or sending an
            urgent parcel across town, every interaction is backed by real-time visibility and
            dependable fulfillment.
          </p>
        </div>

        <div class="lg:col-span-6">
          <div class="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
            <div class="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div
                class="w-11 h-11 rounded-2xl bg-[#0A1128] text-[#D4F53C] flex items-center justify-center shrink-0"
              >
                <MapPin class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-black text-[#0A1128]">One Connected Ecosystem</h3>
                <p class="text-xs text-gray-500 font-medium">
                  Designed for customers, vendors, and dispatch riders
                </p>
              </div>
            </div>

            <ul class="space-y-3.5 text-sm text-gray-700">
              <li class="flex items-start gap-3">
                <CheckCircle2 class="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong class="text-[#0A1128]">For Customers:</strong> Seamless browsing, instant
                  checkout, and live doorstep delivery updates.
                </span>
              </li>
              <li class="flex items-start gap-3">
                <CheckCircle2 class="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong class="text-[#0A1128]">For Vendors:</strong> Ready-to-use digital
                  storefronts, live order dashboards, and automated payouts.
                </span>
              </li>
              <li class="flex items-start gap-3">
                <CheckCircle2 class="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong class="text-[#0A1128]">For Dispatch Riders:</strong> Structured trip
                  assignments, clear pickup/drop-off routing, and transparent earnings.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- CORE PILLARS -->
    <section class="bg-white border-y border-gray-100">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-12">
        <div class="max-w-2xl space-y-3">
          <span
            class="inline-block px-3 py-1 rounded-full bg-[#D4F53C]/40 text-[#0A1128] text-[11px] font-black uppercase tracking-widest"
          >
            What We Do
          </span>
          <h2 class="text-2xl sm:text-3xl font-black tracking-tight text-[#0A1128]">
            Three pillars powering everyday city movement
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            v-for="pillar in pillars"
            :key="pillar.title"
            class="bg-[#F8FAFC] border border-gray-100 rounded-3xl p-7 space-y-4 hover:border-[#0A1128]/20 transition"
          >
            <div
              class="w-12 h-12 rounded-2xl bg-[#0A1128] text-[#D4F53C] flex items-center justify-center shadow-xs"
            >
              <component :is="pillar.icon" class="w-6 h-6" />
            </div>
            <h3 class="text-lg font-black text-[#0A1128] tracking-tight">
              {{ pillar.title }}
            </h3>
            <p class="text-sm text-gray-600 leading-relaxed">
              {{ pillar.description }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- WHY AIKA / VALUES -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-12">
      <div class="max-w-2xl space-y-3">
        <span
          class="inline-block px-3 py-1 rounded-full bg-[#D4F53C]/40 text-[#0A1128] text-[11px] font-black uppercase tracking-widest"
        >
          Why Aika
        </span>
        <h2 class="text-2xl sm:text-3xl font-black tracking-tight text-[#0A1128]">
          Built on trust, speed, and transparency
        </h2>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          v-for="item in values"
          :key="item.title"
          class="bg-white border border-gray-100 rounded-3xl p-7 shadow-2xs space-y-3.5"
        >
          <div
            class="w-10 h-10 rounded-xl bg-[#D4F53C]/35 text-[#0A1128] flex items-center justify-center"
          >
            <component :is="item.icon" class="w-5 h-5" />
          </div>
          <h3 class="text-base font-black text-[#0A1128]">{{ item.title }}</h3>
          <p class="text-sm text-gray-600 leading-relaxed">{{ item.detail }}</p>
        </div>
      </div>
    </section>

    <!-- BOTTOM CTA -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
      <div
        class="bg-[#0A1128] text-white rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8"
      >
        <div class="max-w-xl space-y-2.5">
          <h2 class="text-2xl sm:text-3xl font-black tracking-tight">
            Ready to experience Aika?
          </h2>
          <p class="text-sm sm:text-base text-gray-300">
            Shop from local stores, order meals, send packages across town, or onboard your
            business in minutes.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <NuxtLink
            to="/marketplace"
            class="inline-flex items-center gap-2 bg-[#D4F53C] hover:bg-[#c5e82a] text-[#0A1128] font-black text-xs uppercase tracking-wider px-6 py-4 rounded-2xl transition no-underline"
          >
            <span>Start Ordering</span>
            <ArrowRight class="w-4 h-4" />
          </NuxtLink>

          <NuxtLink
            to="/auth/login"
            class="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white font-black text-xs uppercase tracking-wider px-6 py-4 rounded-2xl transition no-underline"
          >
            <span>Vendor Portal</span>
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>