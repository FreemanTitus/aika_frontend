<!-- pages/services.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import {
  Utensils,
  ShoppingBag,
  Bike,
  Store,
  Clock,
  ShieldCheck,
  MapPin,
  Zap,
  CheckCircle2,
  ArrowRight,
  Package,
  Truck,
  Sparkles,
  Headphones,
  Wallet
} from '@lucide/vue'


definePageMeta({
  layout: 'default'
})

useHead({
  title: 'Our Services — Aika Delivery, Marketplace & Dispatch',
  meta: [
    {
      name: 'description',
      content:
        'Explore Aika services: fast local restaurant delivery, multi-vendor e-commerce shopping, on-demand bike dispatch, and merchant fulfillment across Nigeria.'
    }
  ]
})

const activeTab = ref<'customers' | 'merchants'>('customers')

const coreServices = [
  {
    id: 'food-delivery',
    badge: 'Same-Region Express',
    title: 'Restaurant & Hot Meal Delivery',
    description:
      'Order freshly prepared meals from verified kitchens in your hub. Strictly matched to local restaurants for rapid, hot doorstep delivery.',
    eta: '15 – 35 mins',
    icon: Utensils,
    accentBg: 'bg-amber-50 text-amber-600',
    ctaLabel: 'Browse Kitchens',
    ctaTo: '/marketplace?category=restaurants',
    highlights: [
      'Real-time restaurant open/closed status & prep windows',
      'Dedicated Aika platform riders for same-region speed',
      'Custom meal add-ons, sides, and protein options'
    ]
  },
  {
    id: 'marketplace',
    badge: 'Local & Inter-Region',
    title: 'Multi-Vendor E-Commerce Storefronts',
    description:
      'Shop gadgets, fashion, beauty, and home appliances from vetted Nigerian stores—with transparent within-region and nationwide delivery timelines.',
    eta: 'Same-day or 2 – 5 days',
    icon: ShoppingBag,
    accentBg: 'bg-emerald-50 text-emerald-700',
    ctaLabel: 'Explore Stores',
    ctaTo: '/marketplace?category=e_commerce',
    highlights: [
      'Clear within-region and outside-region delivery estimates',
      'Escrow-protected checkout with instant order tracking',
      'Verified merchant ratings, reviews & Bonanza deals'
    ]
  },
  {
    id: 'bike-dispatch',
    badge: 'On-Demand Logistics',
    title: 'Bike Dispatch & Personal Errands',
    description:
      'Send parcels, documents, keys, or retail packages across town in minutes with live hub routing and instant rider assignment.',
    eta: '20 – 45 mins',
    icon: Bike,
    accentBg: 'bg-indigo-50 text-indigo-600',
    ctaLabel: 'Book a Rider',
    ctaTo: '/dispatch',
    highlights: [
      'Transparent distance-based pricing before you confirm',
      'Direct pickup & drop-off phone verification',
      'Handled by vetted, hub-monitored Aika dispatch riders'
    ]
  },
  {
    id: 'merchant-growth',
    badge: 'For Businesses',
    title: 'Vendor Storefronts & Hybrid Fulfillment',
    description:
      'Launch your digital storefront in minutes. Choose platform-only riders, self-delivery, or hybrid fulfillment with automated Paystack payouts.',
    eta: '30-Day Free Trial',
    icon: Store,
    accentBg: 'bg-[#D4F53C]/30 text-[#0A1128]',
    ctaLabel: 'Open a Store',
    ctaTo: '/merchant/register',
    highlights: [
      'Custom storefront URL, banner, hours & delivery windows',
      'Flexible platform, hybrid, or vendor self-shipping modes',
      'Automated subaccount settlement & live order alerts'
    ]
  }
]

const customerSteps = [
  {
    step: '01',
    title: 'Set Your Hub Location',
    detail: 'Pick your city or operational hub so we show open local kitchens, nearby stores, and accurate delivery ETAs.'
  },
  {
    step: '02',
    title: 'Order or Request Dispatch',
    detail: 'Add meals or store products to your bag, or enter pickup and drop-off addresses for an instant bike errand.'
  },
  {
    step: '03',
    title: 'Pay Securely & Track Live',
    detail: 'Complete checkout seamlessly and receive real-time status updates from preparation to doorstep handoff.'
  }
]

const merchantSteps = [
  {
    step: '01',
    title: 'Create Your Merchant Profile',
    detail: 'Register your restaurant or retail store, set your hub base, business hours, and delivery time estimates.'
  },
  {
    step: '02',
    title: 'Publish Menu or Product Catalog',
    detail: 'Upload items, meal options, or Bonanza discounts—free during your full 30-day merchant trial.'
  },
  {
    step: '03',
    title: 'Fulfill Orders & Get Paid',
    detail: 'Dispatch with Aika riders or your own courier network while settlements route directly to your account.'
  }
]

const guarantees = [
  {
    icon: Clock,
    title: 'Honest Delivery Windows',
    description: 'Every vendor displays clear same-region and inter-region delivery estimates upfront—no guesswork at checkout.'
  },
  {
    icon: ShieldCheck,
    title: 'Verified Merchants & Riders',
    description: 'Stores undergo admin approval and hub verification before going live on the Aika marketplace.'
  },
  {
    icon: Wallet,
    title: 'Protected Payments',
    description: 'Fast, reliable checkout and automated merchant splits powered by trusted Nigerian payment infrastructure.'
  },
  {
    icon: Headphones,
    title: 'Hub Operations Support',
    description: 'Dedicated regional operations agents oversee active dispatches to keep pickups and drop-offs on schedule.'
  }
]
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] text-[#0A1128] font-sans selection:bg-[#D4F53C] selection:text-[#0A1128]">
    <!-- HERO SECTION -->
    <section class="relative overflow-hidden bg-[#0A1128] text-white pt-16 pb-20 sm:pt-24 sm:pb-28">
      <div class="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#D4F53C]/10 blur-3xl"></div>
      <div class="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"></div>

      <div class="relative mx-auto max-w-6xl px-4 sm:px-6 text-center space-y-6">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D4F53C] px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#0A1128]">
          <Sparkles class="h-3.5 w-3.5" /> Built for Everyday Speed
        </span>

        <h1 class="mx-auto max-w-3xl text-3xl sm:text-5xl font-black tracking-tight leading-tight">
          One Platform for Meals, Shopping &amp; Instant Dispatch.
        </h1>

        <p class="mx-auto max-w-2xl text-sm sm:text-base font-medium text-gray-300 leading-relaxed">
          From hot meals delivered across your neighborhood to nationwide e-commerce orders and on-demand bike errands, Aika connects customers, vendors, and riders seamlessly.
        </p>

        <div class="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <NuxtLink
            to="/marketplace"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4F53C] px-7 py-4 text-xs font-black uppercase tracking-wider text-[#0A1128] shadow-lg transition hover:bg-[#c6e82b] no-underline"
          >
            <span>Explore Marketplace</span>
            <ArrowRight class="h-4 w-4" />
          </NuxtLink>
          <NuxtLink
            to="/merchant/register"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-7 py-4 text-xs font-black uppercase tracking-wider text-white backdrop-blur-xs transition hover:bg-white/15 no-underline"
          >
            <Store class="h-4 w-4 text-[#D4F53C]" />
            <span>Partner as a Vendor</span>
          </NuxtLink>
        </div>

        <!-- Quick Metrics Bar -->
        <div class="mx-auto mt-10 grid max-w-3xl grid-cols-3 gap-3 rounded-3xl border border-white/10 bg-white/5 p-4 sm:p-6 backdrop-blur-xs">
          <div>
            <p class="text-lg sm:text-2xl font-black text-[#D4F53C]">15–35m</p>
            <p class="text-[10px] sm:text-xs font-semibold text-gray-300">Local Hub Delivery</p>
          </div>
          <div class="border-x border-white/10">
            <p class="text-lg sm:text-2xl font-black text-white">3 Modes</p>
            <p class="text-[10px] sm:text-xs font-semibold text-gray-300">Platform, Hybrid &amp; Self</p>
          </div>
          <div>
            <p class="text-lg sm:text-2xl font-black text-[#D4F53C]">30 Days</p>
            <p class="text-[10px] sm:text-xs font-semibold text-gray-300">Free Merchant Trial</p>
          </div>
        </div>
      </div>
    </section>

    <!-- CORE SERVICES GRID -->
    <section class="py-16 sm:py-24">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div class="space-y-2">
            <span class="text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-[#D4F53C]/30 px-3 py-1 rounded-md inline-block">
              Core Offerings
            </span>
            <h2 class="text-2xl sm:text-4xl font-black tracking-tight text-[#0A1128]">
              Everything Moving in Your City
            </h2>
          </div>
          <p class="max-w-md text-xs sm:text-sm font-medium text-gray-500">
            Tailored fulfillment rules for local kitchens, retail storefronts, and urgent point-to-point deliveries.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            v-for="service in coreServices"
            :key="service.id"
            class="group rounded-[32px] border border-gray-200/80 bg-white p-6 sm:p-8 shadow-xs hover:shadow-xl hover:border-[#0A1128]/20 transition-all duration-300 flex flex-col justify-between space-y-6"
          >
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-3">
                <div :class="service.accentBg" class="flex h-12 w-12 items-center justify-center rounded-2xl">
                  <component :is="service.icon" class="h-6 w-6" />
                </div>
                <div class="flex items-center gap-2">
                  <span class="rounded-full bg-gray-100 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-600">
                    {{ service.badge }}
                  </span>
                  <span class="inline-flex items-center gap-1 rounded-full bg-[#0A1128] px-3 py-1 text-[10px] font-extrabold text-[#D4F53C]">
                    <Clock class="h-3 w-3" /> {{ service.eta }}
                  </span>
                </div>
              </div>

              <div class="space-y-2">
                <h3 class="text-xl font-black tracking-tight text-[#0A1128]">
                  {{ service.title }}
                </h3>
                <p class="text-xs sm:text-sm font-medium leading-relaxed text-gray-500">
                  {{ service.description }}
                </p>
              </div>

              <ul class="space-y-2 pt-1">
                <li
                  v-for="point in service.highlights"
                  :key="point"
                  class="flex items-start gap-2 text-xs font-semibold text-gray-700"
                >
                  <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{{ point }}</span>
                </li>
              </ul>
            </div>

            <div class="pt-4 border-t border-gray-100 flex items-center justify-between">
              <NuxtLink
                :to="service.ctaTo"
                class="inline-flex items-center gap-2 rounded-xl bg-[#0A1128] px-5 py-3 text-xs font-black uppercase tracking-wider text-[#D4F53C] transition group-hover:bg-[#16224a] no-underline"
              >
                <span>{{ service.ctaLabel }}</span>
                <ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- HOW IT WORKS (CUSTOMERS vs MERCHANTS TOGGLE) -->
    <section class="py-16 sm:py-24 bg-white border-y border-gray-100">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div class="space-y-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D4F53C] px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#0A1128]">
              <Zap class="h-3.5 w-3.5" /> Simple Workflow
            </span>
            <h2 class="text-2xl sm:text-4xl font-black tracking-tight text-[#0A1128]">
              How Aika Works
            </h2>
          </div>

          <!-- Audience Switcher -->
          <div class="inline-flex rounded-2xl border border-gray-200 bg-gray-100 p-1 self-start sm:self-end">
            <button
              type="button"
              @click="activeTab = 'customers'"
              :class="activeTab === 'customers' ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs' : 'text-gray-600 hover:text-[#0A1128]'"
              class="cursor-pointer rounded-xl border-0 px-4 py-2.5 text-xs font-black uppercase tracking-wider transition"
            >
              For Customers
            </button>
            <button
              type="button"
              @click="activeTab = 'merchants'"
              :class="activeTab === 'merchants' ? 'bg-[#0A1128] text-[#D4F53C] shadow-xs' : 'text-gray-600 hover:text-[#0A1128]'"
              class="cursor-pointer rounded-xl border-0 px-4 py-2.5 text-xs font-black uppercase tracking-wider transition"
            >
              For Vendors
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            v-for="item in (activeTab === 'customers' ? customerSteps : merchantSteps)"
            :key="item.step"
            class="rounded-3xl border border-gray-100 bg-gray-50/70 p-6 sm:p-8 space-y-4"
          >
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1128] font-mono text-xs font-black text-[#D4F53C]">
              {{ item.step }}
            </span>
            <h3 class="text-lg font-black text-[#0A1128]">{{ item.title }}</h3>
            <p class="text-xs sm:text-sm font-medium leading-relaxed text-gray-500">
              {{ item.detail }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- REGIONAL vs INTER-REGION DELIVERY EXPLAINER -->
    <section class="py-16 sm:py-24">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div class="rounded-[32px] bg-[#0A1128] p-6 sm:p-12 text-white border border-white/10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-5 space-y-4">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D4F53C] px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#0A1128]">
                <MapPin class="h-3.5 w-3.5" /> Smart Hub Routing
              </span>
              <h2 class="text-2xl sm:text-3xl font-black tracking-tight">
                Transparent Delivery Zones &amp; Timelines
              </h2>
              <p class="text-xs sm:text-sm font-medium text-gray-300 leading-relaxed">
                Different orders travel differently. Aika separates fast local hub dispatches from inter-region retail shipping so expectations stay crystal clear.
              </p>
            </div>

            <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-black uppercase tracking-wider text-[#D4F53C]">Within Same Region</span>
                  <Bike class="h-4 w-4 text-[#D4F53C]" />
                </div>
                <p class="text-lg font-black">10 – 45 mins</p>
                <p class="text-xs text-gray-300 leading-relaxed">
                  Applies to all local restaurants and same-hub store orders. Dispatched rapidly by Aika riders within your active hub.
                </p>
              </div>

              <div class="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-black uppercase tracking-wider text-emerald-300">Outside Region</span>
                  <Truck class="h-4 w-4 text-emerald-300" />
                </div>
                <p class="text-lg font-black">2 – 5 days</p>
                <p class="text-xs text-gray-300 leading-relaxed">
                  Available for e-commerce &amp; retail stores shipping nationwide via hybrid or vendor-managed courier waybills.
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- WHY CHOOSE AIKA GUARANTEES -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            v-for="item in guarantees"
            :key="item.title"
            class="rounded-3xl border border-gray-200/80 bg-white p-6 space-y-3"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-[#0A1128]">
              <component :is="item.icon" class="h-5 w-5" />
            </div>
            <h3 class="text-sm font-black text-[#0A1128]">{{ item.title }}</h3>
            <p class="text-xs font-medium leading-relaxed text-gray-500">
              {{ item.description }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- BOTTOM CTA BANNER -->
    <section class="pb-20 px-4 sm:px-6">
      <div class="mx-auto max-w-6xl rounded-[32px] bg-[#D4F53C] p-8 sm:p-12 text-[#0A1128] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div class="space-y-2 max-w-xl">
          <p class="text-[10px] font-black uppercase tracking-widest text-[#0A1128]/70">
            Ready to Get Started?
          </p>
          <h2 class="text-2xl sm:text-3xl font-black tracking-tight">
            Order from local favorites or launch your storefront today.
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <NuxtLink
            to="/marketplace"
            class="inline-flex items-center gap-2 rounded-2xl bg-[#0A1128] px-6 py-4 text-xs font-black uppercase tracking-wider text-[#D4F53C] no-underline transition hover:bg-[#16224a]"
          >
            <Package class="h-4 w-4" />
            <span>Start Ordering</span>
          </NuxtLink>
          <NuxtLink
            to="/merchant/register"
            class="inline-flex items-center gap-2 rounded-2xl border-2 border-[#0A1128] px-6 py-3.5 text-xs font-black uppercase tracking-wider text-[#0A1128] no-underline transition hover:bg-[#0A1128] hover:text-white"
          >
            <span>Register Store</span>
            <ArrowRight class="h-4 w-4" />
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>