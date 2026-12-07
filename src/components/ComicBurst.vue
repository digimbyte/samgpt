<script setup>
import { computed } from 'vue'

const props = defineProps({
  kind: { type: String, required: true },
  beat: { type: Number, required: true },
  seed: { type: Number, default: 0 }
})

const drawings = {
  hello: [
    ['M34 21 L29 6', 'M23 30 L8 19', 'M21 42 L7 44'],
    ['M35 22 L33 5', 'M24 29 L6 22', 'M21 43 L6 50'],
    ['M35 20 L25 5', 'M23 31 L5 28', 'M22 43 L11 51']
  ],
  sticker: [
    ['M13 23 L22 5', 'M21 33 L42 24', 'M23 44 L37 49'],
    ['M12 24 L17 6', 'M22 32 L40 19', 'M24 44 L43 48'],
    ['M13 23 L18 4', 'M22 33 L42 29', 'M22 44 L38 54']
  ],
  message: [
    ['M35 19 L29 8', 'M23 30 L10 24', 'M22 42 L9 49'],
    ['M36 21 L34 6', 'M24 31 L8 28', 'M22 43 L12 53'],
    ['M34 20 L24 7', 'M23 31 L7 34', 'M24 43 L18 56']
  ]
}
const paths = computed(() => drawings[props.kind][(props.beat + props.seed) % 3])
</script>

<template>
  <svg viewBox="0 0 48 64" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
    <path v-for="(path, index) in paths" :key="index" :d="path"
      :stroke-width="kind === 'sticker' ? 7 : 5"
      :transform="kind === 'message' ? `rotate(${((seed * 7 + index * seed) % 17) - 8} 24 32)` : undefined" />
  </svg>
</template>
