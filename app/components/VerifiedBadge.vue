<!-- components/VerifiedBadge.vue -->
<script setup lang="ts">
import { BadgeCheck } from '@lucide/vue'

defineProps<{
  verified?: boolean
  cacNumber?: string
  showLabel?: boolean
}>()
</script>

<template>
  <span
    v-if="verified"
    :title="cacNumber ? `CAC Verified Business (${cacNumber})` : 'CAC Verified Business'"
    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0A1128] text-[#D4F53C] text-[10px] font-black uppercase tracking-wider shrink-0"
  >
    <BadgeCheck class="w-3.5 h-3.5 text-[#D4F53C]" />
    <span v-if="showLabel">Verified</span>
  </span>
</template>