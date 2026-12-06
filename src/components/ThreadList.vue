<script setup>
defineProps({
  threads: { type: Array, required: true },
  activeId: { type: String, default: '' }
})

const emit = defineEmits(['select'])
function threadLabel(thread) {
  return thread.title || 'New chat'
}
</script>

<template>
  <section class="thread-list" aria-label="Local threads">
    <div class="thread-list-heading">
      <span>Local threads</span>
      <small>On this device</small>
    </div>
    <div class="thread-list-items">
      <button
        v-for="thread in threads"
        :key="thread.id"
        type="button"
        class="thread-item"
        :class="{ active: activeId === thread.id }"
        @click="emit('select', thread.id)"
      >
        <span class="thread-item-icon" aria-hidden="true">◌</span>
        <span class="thread-item-title">{{ threadLabel(thread) }}</span>
      </button>
      <p v-if="!threads.length" class="thread-list-empty">No saved chats yet.</p>
    </div>
  </section>
</template>
