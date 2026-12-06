<script setup>
defineProps({
  prompts: { type: Array, required: true }
})

const emit = defineEmits(['select'])
</script>

<template>
  <div class="prompt-row" aria-label="Suggested prompts">
    <button v-for="prompt in prompts" :key="prompt" type="button" @click="emit('select', prompt)">
      ✧ {{ prompt }}
    </button>
  </div>
</template>
