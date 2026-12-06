<script setup>
defineProps({
  items: { type: Array, required: true },
  activeId: { type: String, required: true }
})

const emit = defineEmits(['select'])
</script>

<template>
  <nav class="sidebar-nav" aria-label="SamGPT navigation">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="nav-item"
      :class="{ active: activeId === item.id }"
      @click="emit('select', item.id)"
    >
      <span class="icon" :class="`icon-${item.icon}`" aria-hidden="true" />
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
