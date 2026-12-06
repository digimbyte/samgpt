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
const stickerQuoteProgress = ref(0)
const stickerCombo = ref(1)
const stickerRound = ref(1)
const stickerBubbleSeed = ref(0)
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
const stickerBubbleStyle = computed(() => {
  const palettes = [
    { ink: '#202026', fill: '#fffaf5', accent: '#f58b21' },
    { ink: '#2f3e46', fill: '#f8fff9', accent: '#55cf6a' },
    { ink: '#3d294f', fill: '#fff8ff', accent: '#b46cff' },
    { ink: '#53321c', fill: '#fff9e9', accent: '#f3ba37' }
  ]
  const palette = palettes[stickerBubbleSeed.value % palettes.length]
  const tilt = [-6, 4, -3, 6][stickerBubbleSeed.value % 4]
  const scale = 0.96 + stickerQuoteProgress.value * 0.05
  return {
    '--bubble-ink': palette.ink,
    '--bubble-fill': palette.fill,
    '--bubble-accent': palette.accent,
    '--bubble-tilt': `${tilt}deg`,
    '--bubble-scale': scale
  }
})

function noise(seed, index) {
  const value = Math.sin(seed * 91.17 + index * 37.31) * 43758.5453
  return value - Math.floor(value)
}
function makeBubblePath(seed, progress) {
  const points = Array.from({ length: 12 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 12
    const xJitter = (noise(seed, index) - 0.5) * 15
    const yJitter = (noise(seed + 4, index) - 0.5) * 12
    const pulse = Math.sin(progress * Math.PI * 2 + index) * 3
    return {
      x: 150 + Math.cos(angle) * (136 + xJitter + pulse),
      y: 68 + Math.sin(angle) * (54 + yJitter + pulse)
    }
  })
  const midpoint = (from, to) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
  let path = `M ${midpoint(points[points.length - 1], points[0]).x} ${midpoint(points[points.length - 1], points[0]).y}`
  points.forEach((point, index) => {
    const nextMid = midpoint(point, points[(index + 1) % points.length])
    path += ` Q ${point.x} ${point.y} ${nextMid.x} ${nextMid.y}`
  })
  return `${path} Z`
}
const stickerBubblePath = computed(() => makeBubblePath(stickerBubbleSeed.value, stickerQuoteProgress.value))
const stickerTailPath = computed(() => {
  const offset = (noise(stickerBubbleSeed.value, 22) - 0.5) * 24
  return `M ${96 + offset} 112 C ${96 + offset} 130 ${84 + offset} 145 ${70 + offset} 158 C ${101 + offset} 150 ${124 + offset} 139 ${128 + offset} 117 Z`
})

let typingTimer
let quoteCursor = 0
function pick(list) { return list[Math.floor(Math.random() * list.length)] }
function runQuoteLoop() {
  const quote = stickerQuotes[quoteCursor]
  let character = 1
  stickerRound.value = quoteCursor + 1
  stickerBubbleSeed.value += 1
  stickerQuoteProgress.value = character / quote.length

  function typeNext() {
    typedQuote.value = quote.slice(0, character)
    stickerQuoteProgress.value = character / quote.length
    if (character < quote.length) {
      character += 1
      typingTimer = window.setTimeout(typeNext, 42 + Math.random() * 42)
      return
    }
    typingTimer = window.setTimeout(deleteNext, 1700)
  }

  function deleteNext() {
    if (character > 0) {
      character -= 1
      typedQuote.value = quote.slice(0, character)
      stickerQuoteProgress.value = character / quote.length
      typingTimer = window.setTimeout(deleteNext, 24 + Math.random() * 30)
      return
    }
    stickerCombo.value = Math.min(stickerCombo.value + 1, 99)
    quoteCursor = (quoteCursor + 1) % stickerQuotes.length
    typingTimer = window.setTimeout(runQuoteLoop, 460)
  }

  typeNext()
}
function rerollStickerQuote() {
  window.clearTimeout(typingTimer)
  stickerCombo.value = Math.min(stickerCombo.value + 1, 99)
  quoteCursor = (quoteCursor + 1) % stickerQuotes.length
  typedQuote.value = ''
  runQuoteLoop()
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
  runQuoteLoop()
})
onUnmounted(() => window.clearTimeout(typingTimer))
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
        <Transition name="quote" mode="out-in">
          <div class="sticker-bubble" :key="stickerBubbleSeed" :style="stickerBubbleStyle" role="button" tabindex="0" aria-label="Reroll sticker quote" @click="rerollStickerQuote" @keydown.enter.prevent="rerollStickerQuote">
            <svg class="sticker-bubble-graphic" viewBox="0 0 300 170" preserveAspectRatio="none" aria-hidden="true">
              <path :d="stickerBubblePath" fill="var(--bubble-fill)" stroke="var(--bubble-ink)" stroke-width="6" stroke-linejoin="round" />
              <path :d="stickerTailPath" fill="var(--bubble-fill)" stroke="var(--bubble-ink)" stroke-width="6" stroke-linejoin="round" />
            </svg>
            <span class="sticker-bubble-content">
              <small>CAT-CHAT // ROUND {{ stickerRound }}</small>
              <span>{{ typedQuote }}<span class="typing-caret" aria-hidden="true" /></span>
            </span>
            <span class="sticker-game-meter"><b>⚡ ×{{ stickerCombo }}</b><i><em :style="{ width: `${stickerQuoteProgress * 100}%` }" /></i></span>
          </div>
        </Transition>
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
