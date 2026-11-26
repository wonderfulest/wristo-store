<script setup lang="ts">
import type { FishSpecies } from '@/api/fishing'
defineProps<{ fish: FishSpecies; silhouette?: boolean }>()
</script>
<template>
  <svg viewBox="0 0 300 170" fill="none" aria-hidden="true" :class="{ silhouette }">
    <ellipse cx="150" cy="143" rx="94" ry="5" fill="currentColor" opacity=".06" />
    <g :fill="silhouette ? '#afbbb1' : fish.color" stroke="#294c45" stroke-width="1.5" stroke-linejoin="round">
      <template v-if="fish.id === 23">
        <path d="M148 42Q107 74 51 105Q110 110 145 128Q188 108 247 105Q192 73 158 42Z" />
        <path d="M150 121Q176 144 217 147" fill="none" stroke-width="3" />
      </template>
      <template v-else>
        <path :d="fish.id % 3 === 0 ? 'M207 84L266 45L252 87L266 124L207 99Z' : 'M211 83L260 58Q243 88 260 119L211 100Z'" />
        <path :d="fish.id % 3 === 1 ? 'M104 64L125 30L174 59Z' : 'M103 65L142 40L181 64Z'" />
        <path d="M133 111L155 138L181 109Z" />
        <ellipse cx="139" cy="88" :rx="fish.id === 20 ? 62 : 83" :ry="fish.id % 3 === 1 ? 43 : fish.id === 20 ? 53 : 31" />
        <path d="M114 70Q130 87 115 108" stroke-opacity=".5" />
        <path d="M142 89L169 104L155 82Z" fill="#fff" fill-opacity=".3" />
      </template>
    </g>
    <g v-if="!silhouette">
      <g v-if="fish.id !== 23" stroke="#294c45" stroke-opacity=".35" stroke-width="5">
        <path v-if="fish.id % 3 === 2" d="M154 62L148 79M174 63L168 80M194 69L188 84" />
        <g v-else-if="fish.id % 3 === 0" fill="#fff" fill-opacity=".6" stroke="none"><circle cx="150" cy="73" r="4"/><circle cx="177" cy="79" r="3"/><circle cx="191" cy="98" r="4"/><circle cx="166" cy="104" r="3"/></g>
      </g>
      <circle :cx="fish.id === 23 ? 139 : 88" :cy="fish.id === 23 ? 69 : 80" r="6" fill="#f7f4e9" />
      <circle :cx="fish.id === 23 ? 139 : 87" :cy="fish.id === 23 ? 69 : 80" r="3" fill="#173c35" />
    </g>
    <text v-else x="150" y="99" text-anchor="middle" fill="#53685d" font-size="28" font-family="Georgia,serif">?</text>
  </svg>
</template>
<style scoped>svg{display:block;width:100%;height:auto}.silhouette{opacity:.7}</style>
