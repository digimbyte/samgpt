<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { auth, onAuthStateChanged } from './firebase'
import SidebarNav from './components/SidebarNav.vue'
import PromptChips from './components/PromptChips.vue'
import ThreadList from './components/ThreadList.vue'

const activeView = ref('chat')
const draft = ref('')
const busy = ref(false)
const user = ref(null)
const threads = ref([])
const activeThreadId = ref('')
const typedQuote = ref('')
const messages = ref([])

const navItems = [
  { id: 'new', icon: 'edit', label: 'New Chat' }
]
const prompts = ['Give me a terrible idea', 'Explain something, but like a cat', 'Roast me (gently)']
const helloMessage = 'Bonjour, I’m SamGPT. Ask boldly. I may answer like a genius or an orange cat.'
const stickerQuotes = [
  'I’m très bien at avoiding responsibility.',
  'I said bonjour to productivity; it said au revoir.',
  'My plan is magnifique, but my timing is toujours terrible.',
  'I’m having a petit crisis with a très grand reaction.',
  'I wanted to be productive, but I took a sieste instead.',
  'Purrhaps I’ll think about it.',
  'That’s a paws-itive development.',
  'You’re being fur-midable today.',
  'Let’s not make this a cat-astrophe.',
  'I’m feline fine, thanks for asking.',
  'That idea is claw-verer than it looks.',
  'No need to hiss-terics.',
  'This is whisker business.',
  'I’m litter-ally working on it.',
  'Paws for thought.',
  'That joke was purr-fection.',
  'I’ll get back to you in a mewment.',
  'Consider meow-derately impressed.',
  'I’m ready for a purr-suasive argument.',
  'Time for a tiny purrito break.',
  'I had a thought. It wandered off.',
  'My schedule is mostly decorative.',
  'I’m 80% confidence and 20% snacks.',
  'That sounds illegal in at least one spreadsheet.',
  'I’m not procrastinating; I’m buffering.',
  'The plan is bold. The details are shy.',
  'I support this emotionally and operationally not at all.',
  'I brought enthusiasm, but forgot the instructions.',
  'My professional opinion is: interesting.',
  'This meeting could have been a nap.',
  'I have three tabs open and no idea why.',
  'Confidence: loading. Results: mysterious.',
  'I’m available for questions and dramatic pauses.',
  'That’s a tomorrow problem wearing today’s shoes.',
  'I’ve seen worse ideas. They had budgets.',
  'Let’s put a pin in it and lose the pin.',
  'I can explain, but I may need a whiteboard and a snack.',
  'The answer is probably hiding under a metaphor.',
  'I’m choosing optimism with suspiciously little evidence.',
  'My brain has entered low-power mode.',
  'That’s not a bug; it’s an unexpected feature.',
  'I’m making progress in a highly artistic direction.',
  'Please hold while I consult my imaginary legal team.',
  'I came, I saw, I forgot what I was doing.',
  'The vibes passed inspection. The paperwork did not.',
  'I’m fluent in plausible deniability.',
  'This could be genius, or excellent evidence.',
  'I have a strategy. It’s currently in transit.',
  'Let’s call that a plot twist with paperwork.',
  'I’m not lost; I’m exploring accidentally.'
]
const bubblePhase = ref('collapsed')
const bubbleMorph = ref(0)
const bubbleWidth = ref(0)
const bubbleHeight = ref(0)
const replies = [
  'Mrrp. That idea has whiskers, but no legs.',
  'The orange braincell has entered the chat.',
  'I consulted the council of naps. They said yes.',
  'Bold choice. I respect the chaos.',
  'Paws, reflect, and try that again.',
  'That is either genius or snack-related.',
  'The vibes are immaculate. The plan is still loading.',
  'Meow means “please provide more context.”',
  'Excellent question. Suspiciously excellent.',
  'Mandatory sunbeam break approved.'
]
const currentMessage = computed(() => messages.value[messages.value.length - 1])
const localUserId = computed(() => user.value?.uid || 'local-guest')
function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}
function starterMessages() {
  return [{ id: createId('message'), role: 'assistant', text: helloMessage }]
}
function createThread() {
  return {
    id: createId('thread'),
    title: 'New chat',
    updatedAt: Date.now(),
    messages: starterMessages()
  }
}
function threadStorageKey(uid) {
  return `samgpt:threads:${uid}`
}
function threadTitle(threadMessages) {
  const firstUserMessage = threadMessages.find(message => message.role === 'user')
  return firstUserMessage ? firstUserMessage.text.trim().slice(0, 36) : 'New chat'
}
function persistThreads() {
  if (typeof window === 'undefined' || !activeThreadId.value) return
  const activeThread = threads.value.find(thread => thread.id === activeThreadId.value)
  if (!activeThread) return
  activeThread.messages = messages.value.map(message => ({ ...message }))
  activeThread.title = threadTitle(activeThread.messages)
  activeThread.updatedAt = Date.now()
  saveThreads()
}
function saveThreads() {
  try { window.localStorage.setItem(threadStorageKey(localUserId.value), JSON.stringify(threads.value)) } catch { /* local storage can be unavailable in private contexts */ }
}
function loadThreads(uid) {
  let savedThreads = []
  try {
    savedThreads = JSON.parse(window.localStorage.getItem(threadStorageKey(uid)) || '[]')
  } catch { savedThreads = [] }
  threads.value = Array.isArray(savedThreads) ? savedThreads : []
  const firstThread = threads.value[0]
  activeThreadId.value = firstThread?.id || ''
  messages.value = firstThread?.messages?.length ? firstThread.messages.map(message => ({ ...message })) : starterMessages()
  activeView.value = firstThread ? 'chat' : 'new'
}
function startNewChat() {
  persistThreads()
  activeThreadId.value = ''
  messages.value = starterMessages()
  activeView.value = 'new'
}
function openThread(threadId) {
  if (threadId === activeThreadId.value) {
    activeView.value = 'chat'
    return
  }
  persistThreads()
  const thread = threads.value.find(item => item.id === threadId)
  if (!thread) return
  activeThreadId.value = thread.id
  messages.value = thread.messages.map(message => ({ ...message }))
  activeView.value = 'chat'
}
function deleteThread(threadId) {
  persistThreads()
  const deletedIndex = threads.value.findIndex(thread => thread.id === threadId)
  if (deletedIndex < 0) return
  const wasActive = activeThreadId.value === threadId
  threads.value.splice(deletedIndex, 1)
  if (wasActive) {
    const nextThread = threads.value[0]
    activeThreadId.value = nextThread?.id || ''
    messages.value = nextThread?.messages?.length ? nextThread.messages.map(message => ({ ...message })) : starterMessages()
    activeView.value = nextThread ? 'chat' : 'new'
  }
  saveThreads()
}
function isCompactLayout() {
  return window.matchMedia('(min-width: 641px) and (max-width: 900px)').matches
}
const stickerBubbleStyle = computed(() => {
  const compactLayout = isCompactLayout()
  const pointerScale = 0.12 + (0.88 * bubbleMorph.value)
  return {
    '--bubble-ink': '#202026',
    '--bubble-fill': '#fffaf5',
    '--bubble-tilt': '-5deg',
    '--bubble-width': `${bubbleWidth.value}px`,
    '--bubble-height': `${bubbleHeight.value}px`,
    '--pointer-left': compactLayout ? '86px' : '154px',
    '--pointer-top': compactLayout ? '66px' : '104px',
    '--pointer-scale': `${pointerScale}`,
    '--bubble-offset-y': `${(compactLayout ? 6 : 8) + ((1 - pointerScale) * 65)}px`,
    '--bubble-opacity': Math.min(1, Math.max(0.85, bubbleMorph.value * 1.35))
  }
})

const phaseDurations = {
  collapsed: 2000,
  growing: 420,
  holding: 1700,
  shrinking: 360
}
const typingSpeed = 48
const deletingSpeed = 28
let animationFrame
let phaseStarted = 0
let quoteCursor = 0
let typeIndex = 0
let bubbleMeasureCanvas
function pick(list) { return list[Math.floor(Math.random() * list.length)] }
function bubbleDimensions(text) {
  const compactLayout = isCompactLayout()
  const fontSize = compactLayout ? 10 : 17
  const minimum = compactLayout ? { width: 70, height: 38 } : { width: 84, height: 52 }
  if (!text) return minimum
  bubbleMeasureCanvas ||= document.createElement('canvas')
  const context = bubbleMeasureCanvas.getContext('2d')
  context.font = `700 ${fontSize}px 'Space Grotesk'`
  const maxLineWidth = compactLayout ? 100 : 166
  const measuredWidth = context.measureText(text).width
  const lineCount = Math.max(1, Math.ceil(measuredWidth / maxLineWidth))
  return {
    width: Math.min(compactLayout ? 132 : 226, Math.max(minimum.width, Math.min(maxLineWidth, measuredWidth) + (compactLayout ? 34 : 46))),
    height: minimum.height + (lineCount - 1) * (compactLayout ? 13 : 20)
  }
}
function updateBubbleGeometry() {
  const seed = { width: 10, height: 10 }
  const fullText = bubblePhase.value === 'shrinking' ? stickerQuotes[quoteCursor] : typedQuote.value
  const target = bubbleDimensions(fullText)
  const morph = bubblePhase.value === 'collapsed'
    ? 0
    : bubblePhase.value === 'growing' || bubblePhase.value === 'shrinking'
      ? bubbleMorph.value
      : 1
  const targetWidth = seed.width + (target.width - seed.width) * morph
  const targetHeight = seed.height + (target.height - seed.height) * morph
  bubbleWidth.value += (targetWidth - bubbleWidth.value) * 0.28
  bubbleHeight.value += (targetHeight - bubbleHeight.value) * 0.28
  if (Math.abs(targetWidth - bubbleWidth.value) < 0.25) bubbleWidth.value = targetWidth
  if (Math.abs(targetHeight - bubbleHeight.value) < 0.25) bubbleHeight.value = targetHeight
}
function easeOutCubic(value) { return 1 - (1 - value) ** 3 }
function easeInCubic(value) { return value ** 3 }
function enterBubblePhase(next, now) {
  bubblePhase.value = next
  phaseStarted = now
  if (next === 'collapsed') {
    typedQuote.value = ''
    typeIndex = 0
    bubbleMorph.value = 0
  }
}
function runQuoteLoop(now = performance.now()) {
  const quote = stickerQuotes[quoteCursor]
  const elapsed = now - phaseStarted

  if (bubblePhase.value === 'collapsed') {
    typedQuote.value = ''
    bubbleMorph.value = 0
    if (elapsed >= phaseDurations.collapsed) enterBubblePhase('growing', now)
  } else if (bubblePhase.value === 'growing') {
    const progress = Math.min(1, elapsed / phaseDurations.growing)
    bubbleMorph.value = easeOutCubic(progress)
    if (progress >= 1) enterBubblePhase('typing', now)
  } else if (bubblePhase.value === 'typing') {
    bubbleMorph.value = 1
    typeIndex = Math.min(quote.length, Math.floor(elapsed / typingSpeed) + 1)
    typedQuote.value = quote.slice(0, typeIndex)
    if (typeIndex >= quote.length) enterBubblePhase('holding', now)
  } else if (bubblePhase.value === 'holding') {
    bubbleMorph.value = 1
    if (elapsed >= phaseDurations.holding) enterBubblePhase('deleting', now)
  } else if (bubblePhase.value === 'deleting') {
    bubbleMorph.value = 1
    typeIndex = Math.max(0, quote.length - Math.floor(elapsed / deletingSpeed))
    typedQuote.value = quote.slice(0, typeIndex)
    if (typeIndex <= 0) enterBubblePhase('shrinking', now)
  } else if (bubblePhase.value === 'shrinking') {
    const progress = Math.min(1, elapsed / phaseDurations.shrinking)
    bubbleMorph.value = 1 - easeInCubic(progress)
    if (progress >= 1) {
      quoteCursor = (quoteCursor + 1) % stickerQuotes.length
      enterBubblePhase('collapsed', now)
    }
  }

  updateBubbleGeometry()
  animationFrame = window.requestAnimationFrame(runQuoteLoop)
}
function selectView(view) {
  if (view === 'new') {
    startNewChat()
    return
  }
  activeView.value = view
}
async function send(text = draft.value) {
  const cleanText = text.trim()
  if (!cleanText || busy.value) return
  if (!activeThreadId.value) {
    const thread = createThread()
    threads.value.unshift(thread)
    activeThreadId.value = thread.id
  }
  activeView.value = 'chat'
  messages.value.push({ id: Date.now(), role: 'user', text: cleanText })
  draft.value = ''
  busy.value = true
  await new Promise(resolve => window.setTimeout(resolve, 350))
  messages.value.push({ id: Date.now() + 1, role: 'assistant', text: pick(replies) })
  busy.value = false
  persistThreads()
}
onMounted(() => {
  if (auth) onAuthStateChanged(auth, value => { user.value = value })
  loadThreads(localUserId.value)
  phaseStarted = performance.now()
  animationFrame = window.requestAnimationFrame(runQuoteLoop)
})
onUnmounted(() => {
  persistThreads()
  window.cancelAnimationFrame(animationFrame)
})
watch(localUserId, uid => {
  if (typeof window !== 'undefined') loadThreads(uid)
}, { immediate: false })
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <img src="/assets/logo-cat.png" alt="" />
        <span>Sam<span>GPT</span></span>
      </div>

      <div class="sidebar-rule" />

      <SidebarNav :items="navItems" :active-id="activeView" @select="selectView" />
      <ThreadList :threads="threads" :active-id="activeThreadId" @select="openThread" @delete="deleteThread" />

      <div class="sticker-stage">
        <div class="sticker-arrow" :style="stickerBubbleStyle">
          <img class="sticker-tail" src="/assets/sticker-tail.png" alt="" />
          <div class="sticker-bubble" :class="{ 'is-seed': bubbleWidth <= 10.25 }" aria-live="polite">
            <span class="sticker-bubble-content">
              <span>{{ typedQuote }}<span v-if="bubblePhase === 'typing'" class="typing-caret" aria-hidden="true" /></span>
            </span>
          </div>
        </div>
        <div class="sticker"><img src="/assets/sticker-cat.png" alt="Sunglasses cat sticker" /></div>
      </div>
    </aside>

    <main class="main-column">
      <section class="concept-hero" aria-label="SamGPT concept hero">
        <img class="hero-art" src="/assets/hero-banner.png" alt="Orange cat SamGPT artwork" />
      </section>

      <section class="chat-card">
        <div class="hello-bubble">
          {{ helloMessage }}
          <span class="hello-bubble-tail" />
        </div>

        <div class="chat-area">
          <div v-if="messages.length > 1 || busy" class="message-preview" :class="{ thinking: busy }">
            {{ busy ? 'The orange braincell is thinking…' : currentMessage.text }}
          </div>

          <div class="composer">
            <textarea v-model="draft" placeholder="Ask Sam something dangerous, brilliant, or stupid…" @keydown.enter.exact.prevent="send()" />
            <div class="composer-toolbar">
              <button aria-label="Attach">⌕</button>
              <button aria-label="Browse">◎</button>
              <button aria-label="Tune">☷</button>
              <button class="send-button" aria-label="Send" @click="send()">➤</button>
            </div>
          </div>
        </div>
      </section>

      <PromptChips :prompts="prompts" @select="send" />
    </main>

  </div>
</template>
