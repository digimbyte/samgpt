<script setup>
defineProps({
  threads: { type: Array, required: true },
  activeId: { type: String, default: '' }
})

const emit = defineEmits(['select', 'delete'])
function threadLabel(thread) {
  return thread.title || 'New chat'
}
</script>

<template>
  <section class="thread-list" aria-label="Chats">
    <div class="thread-list-heading">
      <span>Chats</span>
    </div>
    <div class="thread-list-items">
        <div
          v-for="thread in threads"
          :key="thread.id"
          class="thread-item"
          :class="{ active: activeId === thread.id }"
        >
          <button type="button" class="thread-item-open" @click="emit('select', thread.id)">
            <span class="thread-item-icon" aria-hidden="true">◌</span>
            <span class="thread-item-title">{{ threadLabel(thread) }}</span>
          </button>
          <button
            type="button"
            class="thread-item-delete"
            :aria-label="`Delete ${threadLabel(thread)}`"
            @click="emit('delete', thread.id)"
          >
            ×
          </button>
        </div>
      <p v-if="!threads.length" class="thread-list-empty">No chats yet.</p>
    </div>
  </section>
</template>
