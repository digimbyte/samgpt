<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { auth, guestLogin, login, onAuthStateChanged, signOut } from './firebase'

const activeView = ref('shared')
const draft = ref('')
const busy = ref(false)
const user = ref(null)
const authError = ref('')
const typedQuote = ref('')
const messages = ref([
  { id: 1, role: 'assistant', text: 'Bonjour, I’m SamGPT. Ask boldly. I may answer like a genius or an orange cat.' }
])

const navItems = [
  { id: 'new', icon: 'edit', label: 'New Chat' },
  { id: 'shared', icon: 'users', label: 'Shared Thread', badge: true },
  { id: 'history', icon: 'clock', label: 'History' },
  { id: 'catsults', icon: 'cat', label: 'Catsults' },
  { id: 'settings', icon: 'gear', label: 'Settings' }
]
const prompts = ['Give me a terrible idea', 'Explain something, but like a cat', 'Roast me (gently)']
const helloMessage = 'Bonjour, I’m SamGPT. Ask boldly. I may answer like a genius or an orange cat.'
const stickerQuotes = [
  'chat, j’ai pété',
  'mrrp. ça va?',
  'one orange braincell',
  'give me a snack',
  'the vibes are immaculate',
  'paws for dramatic effect',
  'I have a plan',
  'please admire my whiskers',
  'sunbeam break!',
  'ask boldly, human'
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
const status = computed(() => busy.value ? 'Thinking…' : 'Proxy active')
const currentMessage = computed(() => messages.value[messages.value.length - 1])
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
  activeView.value = view
  if (view === 'new') messages.value = [{ id: Date.now(), role: 'assistant', text: helloMessage }]
}
async function send(text = draft.value) {
  const cleanText = text.trim()
  if (!cleanText || busy.value) return
  messages.value.push({ id: Date.now(), role: 'user', text: cleanText })
  draft.value = ''
  busy.value = true
  await new Promise(resolve => window.setTimeout(resolve, 350))
  messages.value.push({ id: Date.now() + 1, role: 'assistant', text: pick(replies) })
  busy.value = false
}
async function doLogin() {
  authError.value = ''
  try { user.value = await login() } catch (error) { authError.value = error.message }
}
async function doGuestLogin() {
  authError.value = ''
  try { user.value = await guestLogin() } catch (error) { authError.value = error.message }
}

onMounted(() => {
  if (auth) onAuthStateChanged(auth, value => { user.value = value })
  phaseStarted = performance.now()
  animationFrame = window.requestAnimationFrame(runQuoteLoop)
})
onUnmounted(() => {
  window.cancelAnimationFrame(animationFrame)
})
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <img src="/assets/logo-cat.png" alt="" />
        <span>Sam<span>GPT</span></span>
      </div>

      <div class="sidebar-rule" />

      <nav class="sidebar-nav" aria-label="SamGPT navigation">
        <button
          v-for="item in navItems"
          :key="item.id"
          class="nav-item"
          :class="{ active: activeView === item.id }"
          @click="selectView(item.id)"
        >
          <span class="icon" :class="`icon-${item.icon}`" />
          <span>{{ item.label }}</span>
          <i v-if="item.badge" class="nav-badge" />
        </button>
      </nav>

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
      <header class="topbar">
        <div class="topbar-chip"><span class="icon icon-users" />Shared Instance</div>
        <div class="topbar-chip"><span class="status-dot" />{{ status }}</div>
        <div class="lurkers"><span class="icon icon-users" /><strong>427</strong> users lurking</div>
      </header>

      <section class="concept-hero" aria-label="SamGPT concept hero">
        <img class="hero-art" src="/assets/hero-banner.png" alt="Orange cat SamGPT artwork" />
      </section>

      <section class="chat-card">
        <div v-if="activeView === 'new' || activeView === 'shared'" class="hello-bubble">
          {{ helloMessage }}
          <span class="hello-bubble-tail" />
        </div>

        <div v-if="activeView === 'history'" class="panel-message">History will live here once the first communal thread is saved.</div>
        <div v-else-if="activeView === 'catsults'" class="panel-message">Catsults are loading: 100% nap science, 0% peer review.</div>
        <div v-else-if="activeView === 'settings'" class="panel-message settings-panel">
          <strong>Settings</strong>
          <span>Authentication and communal-chat controls live here.</span>
          <div v-if="!user" class="auth-row">
            <button class="button button-orange" @click="doLogin">Sign in with Google</button>
            <button class="button button-dark" @click="doGuestLogin">Continue as guest</button>
            <small v-if="authError">{{ authError }}</small>
          </div>
          <div v-else class="signed-in">Signed in as {{ user.displayName || 'guest' }} · <button @click="signOut(auth)">Sign out</button></div>
        </div>

        <div v-else class="chat-area">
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

      <div class="prompt-row">
        <button v-for="prompt in prompts" :key="prompt" @click="send(prompt)">✧ {{ prompt }}</button>
      </div>
    </main>

    <aside class="info-card">
      <div class="info-heading"><h2><span class="icon icon-users" /><strong>427</strong> users lurking</h2><p>You’re chatting on a shared, proxy-backed instance.</p></div>
      <div class="info-item"><span class="info-icon cloud">☁</span><div><b>Shared Instance</b><small>One chat for everyone</small></div></div>
      <div class="info-item"><span class="info-icon online">●</span><div><b>Proxy Active</b><small>Requests routed through our proxy</small></div></div>
      <div class="info-item"><span class="info-icon community">♧</span><div><b>Communal Chat</b><small>Responses are for the whole gang</small></div></div>
      <div class="card-art"><img src="/assets/card-cat.png" alt="Orange cat card artwork" /></div>
    </aside>
  </div>
</template>
