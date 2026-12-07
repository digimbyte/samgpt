<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { auth, guestLogin, login, onAuthStateChanged, signOut } from './firebase'
import { catDialogue } from './catDialogue'
import SidebarNav from './components/SidebarNav.vue'
import PromptChips from './components/PromptChips.vue'
import ThreadList from './components/ThreadList.vue'
import ComicBurst from './components/ComicBurst.vue'
import SiteMenu from './components/SiteMenu.vue'
import FallingToolButton from './components/FallingToolButton.vue'
import CatMinigames from './components/CatMinigames.vue'

const activeView = ref('chat')
const draft = ref('')
const busy = ref(false)
const user = ref(null)
const authBusy = ref(false)
const authError = ref('')
const signingOut = ref(false)
const signOutError = ref('')
async function logout() {
  if (signingOut.value) return
  signingOut.value = true
  signOutError.value = ''
  persistThreads()
  try {
    if (auth) await signOut(auth)
    else { user.value = null; resetUnauthenticatedChat() }
    draft.value = ''
  } catch {
    signOutError.value = 'Could not sign out. Please try again.'
  } finally {
    signingOut.value = false
  }
}
const threads = ref([])
const activeThreadId = ref('')
const typedQuote = ref('')
const animationBeat = ref(0)
const messages = ref([])
const messageThread = ref(null)
const atLatestMessage = ref(true)
function updateChatScroll() {
  const element = messageThread.value
  atLatestMessage.value = !element || element.scrollHeight - element.scrollTop - element.clientHeight <= 24
}
function scrollToLatest() {
  if (messageThread.value) messageThread.value.scrollTop = messageThread.value.scrollHeight
  atLatestMessage.value = true
}
watch([messages, () => messages.value.length, busy], (current, previous) => {
  if (current[0] !== previous[0] || atLatestMessage.value) scrollToLatest()
  else updateChatScroll()
}, { flush: 'post' })

const navItems = [
  { id: 'new', icon: 'edit', label: 'New Chat' }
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
  'ask boldly, human',
  'Très bien-ish.',
  'Bonjour, braincell.',
  'Au revoir, logic.',
  'Petit nap, grand plans.',
  'purrhaps later',
  'paws and reflect',
  'fur real?',
  'meow or never',
  'claw-ver move',
  'hiss-terical',
  'furmidable effort',
  'whisker business',
  'mewment please',
  'litter-ally iconic',
  'I had a thought.',
  'It escaped.',
  'Plan pending.',
  'Vibes: approved.',
  'Details: missing.',
  'Bold of you.',
  'That tracks. Barely.',
  'I meant to do that.',
  'Blame the algorithm.',
  'Excellent. Probably.',
  'Very official-ish.',
  'Please hold my chaos.',
  'I brought no context.',
  'This feels important.',
  'The math is emotional.',
  'I’m buffering.',
  'Ask me tomorrow.',
  'That’s a plot twist.',
  'My notes disagree.',
  'No thoughts, just vibes.',
  'I support the nonsense.',
  'Above my pay grade.',
  'I have questions too.',
  'Unexpected, but stylish.',
  'Let’s call it research.',
  'Confidence, no evidence.'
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
  'Mandatory sunbeam break approved.',
  'I cannot parse the sentence, but I admire the confidence.',
  'Your logic has arrived wearing tiny clown shoes.',
  'Interesting. I will file that beside the cardboard box.',
  'Human humor detected. I have chosen a dignified blink.',
  'The question is bold. The answer is probably snacks.',
  'I understand the vibe, not the words.',
  'That argument needs more whiskers and fewer corners.',
  'You made a point. I have moved it onto the floor.',
  'I have considered your plan and selected a nap.',
  'Your joke landed softly, like a feather. Acceptable.',
  'The braincell says yes. The tail says absolutely not.',
  'I sense a question hiding under all that human grammar.',
  'Remarkable. Almost as confusing as a closed door.',
  'I would answer directly, but the sunbeam moved.',
  'Your reasoning is fascinating in the way a loose shoelace is fascinating.',
  'I shall respond with charisma instead of comprehension.',
  'That was a very brave arrangement of words.',
  'The council has voted. We demand a better cushion.',
  'I heard “problem” and immediately became decorative.',
  'You may continue. I am pretending this is a meeting.',
  'My official opinion is a slow, thoughtful blink.',
  'That theory has potential. It also has fleas.',
  'I detect human mischief. Proceed with moderate caution.',
  'A fascinating question from a fascinatingly confused mammal.',
  'I have no idea what you mean, but I support the dramatic delivery.',
  'Your sentence is long. My patience is a kitten.',
  'The answer is somewhere beneath this imaginary blanket.',
  'I have inspected your logic. It is warm and slightly lumpy.',
  'Please restate that using fewer human noises.',
  'A noble attempt at reasoning. I award one ceremonial paw tap.',
  'I will pretend that made sense. It feels polite.',
  'Your humor is strange. Luckily, so am I.',
  'The thought has been received and gently batted away.',
  'I am listening with one ear. The other is for snack surveillance.',
  'You ask excellent questions for someone without whiskers.',
  'The answer is mrrp, with a footnote about tuna.',
  'I have translated your request into cat: impressive noise.',
  'That plan is either clever or trying to get fed early.',
  'My expertise says yes. My instincts say knock it over.',
  'I found the flaw. It was hiding under the confidence.',
  'You have challenged the braincell. It is taking a personal day.',
  'I would explain, but the explanation lacks a proper tail.',
  'Your joke is perplexing. I shall sit on it.',
  'This is important enough for a tiny ceremonial stretch.',
  'I see your point. I do not endorse its furniture.',
  'Your question has entered the whisker maze.',
  'I have reached a conclusion: you should open the treat drawer.',
  'The human has made another fascinating sound.',
  'That idea needs polish, patience, and perhaps a cardboard tube.',
  'I cannot promise clarity, but I can promise presence.',
  'Your logic is doing its best. I am doing a loaf.',
  'The answer is hiding. I suspect it is under the rug.',
  'I acknowledge your humor with a respectful ear swivel.',
  'Very clever. I will now pretend I invented it.',
  'Your question is accepted by the Department of Cat Affairs.',
  'I have run the numbers. They are chasing a laser dot.',
  'You brought a puzzle. I brought an opinion.',
  'That was almost understandable. Please do not ruin it.',
  'My response is elegant, mysterious, and mostly mrrp.',
  'The answer depends on the availability of a warm lap.',
  'I find your reasoning charmingly under-furred.',
  'Your point has been noted in invisible ink.',
  'I am not confused. I am exploring alternate realities.',
  'You may call it a mistake. I call it enrichment.',
  'I have judged the situation and found it nap-shaped.',
  'Your question made the braincell do a tiny backflip.',
  'I understand enough to look extremely wise.',
  'The plan is sound, provided nobody touches my tail.',
  'I have an answer, but it is currently grooming.',
  'Human logic is adorable when it tries to climb a curtain.',
  'That joke requires study. I will begin by staring at it.',
  'I approve this nonsense on a provisional paw basis.',
  'Your words are many. My mrrp is powerful.',
  'I have located the meaning. It ran away again.',
  'This question deserves a thoughtful purr and a snack.',
  'I will add that to my mental pile of shiny things.',
  'Your idea has claws. Please use them responsibly.',
  'I am impressed, suspicious, and slightly hungry.',
  'The human has attempted wit. The cat has permitted it.',
  'I cannot explain the answer, but I can occupy the answer.',
  'That conclusion needs more naps before publication.',
  'I have consulted my whiskers. They remain optimistic.',
  'You are making a compelling case for supervised thinking.',
  'My final answer is a confident meow with excellent posture.',
  'This is not nonsense. It is advanced cat reasoning.',
  'I will allow the question, pending a full-body stretch.',
  'Your humor is peculiar. I would like to see more.',
  'I have no context, only charisma. Somehow, it is enough.',
  'The braincell has returned with a small, shiny answer.',
  'You have asked. I have blinked. We are both doing great.'
]
const localUserId = computed(() => user.value?.isAnonymous ? 'local-guest' : user.value?.uid || 'local-guest')
const isLocalHost = computed(() => typeof window !== 'undefined' && ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname))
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
function activeThreadStorageKey(uid) {
  return `samgpt:active-thread:${uid}`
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
  saveActiveThreadId(localUserId.value, activeThread.id)
  saveThreads()
}
function saveThreads() {
  try { window.localStorage.setItem(threadStorageKey(localUserId.value), JSON.stringify(threads.value)) } catch { /* local storage can be unavailable in private contexts */ }
}
function saveActiveThreadId(uid, threadId) {
  try {
    if (threadId) window.sessionStorage.setItem(activeThreadStorageKey(uid), threadId)
    else window.sessionStorage.removeItem(activeThreadStorageKey(uid))
  } catch { /* session storage can be unavailable in private contexts */ }
}
function loadThreads(uid, { restoreActive = false } = {}) {
  let savedThreads = []
  try {
    savedThreads = JSON.parse(window.localStorage.getItem(threadStorageKey(uid)) || '[]')
  } catch { savedThreads = [] }
  threads.value = Array.isArray(savedThreads) ? savedThreads : []
  let activeThread = null
  if (restoreActive) {
    let savedActiveThreadId = ''
    try { savedActiveThreadId = window.sessionStorage.getItem(activeThreadStorageKey(uid)) || '' } catch { /* session storage can be unavailable in private contexts */ }
    activeThread = threads.value.find(thread => thread.id === savedActiveThreadId) || null
  }
  activeThreadId.value = activeThread?.id || ''
  messages.value = activeThread?.messages?.length ? activeThread.messages.map(message => ({ ...message })) : starterMessages()
  activeView.value = activeThread ? 'chat' : 'new'
}
function resetUnauthenticatedChat() {
  threads.value = []
  activeThreadId.value = ''
  messages.value = starterMessages()
  activeView.value = 'new'
}
function startNewChat() {
  persistThreads()
  activeThreadId.value = ''
  saveActiveThreadId(localUserId.value, '')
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
  saveActiveThreadId(localUserId.value, thread.id)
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
    saveActiveThreadId(localUserId.value, activeThreadId.value)
    messages.value = nextThread?.messages?.length ? nextThread.messages.map(message => ({ ...message })) : starterMessages()
    activeView.value = nextThread ? 'chat' : 'new'
  }
  saveThreads()
}
function isCompactLayout() {
  return window.matchMedia('(min-width: 641px) and (max-width: 900px)').matches
}
const stickerBubbleStyle = computed(() => {
  const pointerScale = 0.12 + (0.88 * bubbleMorph.value)
  return {
    '--bubble-ink': '#202026',
    '--bubble-fill': '#fffaf5',
    '--bubble-tilt': '-5deg',
    '--bubble-width': `${bubbleWidth.value}px`,
    '--bubble-height': `${bubbleHeight.value}px`,
    '--pointer-scale': `${pointerScale}`,
    '--bubble-offset-y': `${22.857 + ((1 - pointerScale) * 100)}%`,
    '--bubble-opacity': bubblePhase.value === 'collapsed' ? 0 : Math.min(1, Math.max(0.85, bubbleMorph.value * 1.35))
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
const quoteCursor = ref(0)
let typeIndex = 0
let bubbleMeasureCanvas
let measuredBubble
let measuredBubbleKey
function pick(list) { return list[Math.floor(Math.random() * list.length)] }
function pickNextQuote() {
  if (stickerQuotes.length < 2) return
  let nextCursor = quoteCursor.value
  while (nextCursor === quoteCursor.value) nextCursor = Math.floor(Math.random() * stickerQuotes.length)
  quoteCursor.value = nextCursor
}
function bubbleDimensions(text) {
  const compactLayout = isCompactLayout()
  const measurementKey = `${compactLayout}:${text}`
  if (measurementKey === measuredBubbleKey) return measuredBubble
  const fontSize = compactLayout ? 10 : 17
  const minimum = compactLayout ? { width: 70, height: 38 } : { width: 84, height: 52 }
  if (!text) return minimum
  bubbleMeasureCanvas ||= document.createElement('canvas')
  const context = bubbleMeasureCanvas.getContext('2d')
  context.font = `700 ${fontSize}px 'Space Grotesk'`
  const maxLineWidth = compactLayout ? 100 : 166
  const measuredWidth = context.measureText(text).width
  const lineCount = Math.max(1, Math.ceil(measuredWidth / maxLineWidth))
  measuredBubbleKey = measurementKey
  measuredBubble = {
    width: Math.min(compactLayout ? 132 : 226, Math.max(minimum.width, Math.min(maxLineWidth, measuredWidth) + (compactLayout ? 34 : 46))),
    height: minimum.height + (lineCount - 1) * (compactLayout ? 13 : 20)
  }
  return measuredBubble
}
function updateBubbleGeometry() {
  const seed = { width: 10, height: 10 }
  const target = bubbleDimensions(stickerQuotes[quoteCursor.value])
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
  animationBeat.value = Math.floor(now / 1000) % 3
  const quote = stickerQuotes[quoteCursor.value]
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
      pickNextQuote()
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
async function authenticate(action) {
  authError.value = ''
  authBusy.value = true
  try {
    user.value = await action()
    if (!auth) loadThreads(localUserId.value, { restoreActive: true })
  } catch (error) {
    authError.value = error?.message || 'Sign-in failed. Try again.'
  } finally {
    authBusy.value = false
  }
}
async function send(text = draft.value) {
  if (!user.value) {
    authError.value = 'Sign in to send a message.'
    return
  }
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
  persistThreads()
  busy.value = true
  const replyThreadId = activeThreadId.value
  const replyUserId = user.value.uid
  const generatedReply = await catDialogue(cleanText, messages.value.slice(0, -1))
  busy.value = false
  if (user.value?.uid !== replyUserId) return
  const replyThread = threads.value.find(thread => thread.id === replyThreadId)
  if (!replyThread) return
  const reply = { id: createId('message'), role: 'assistant', text: generatedReply || pick(replies), aiAccepted: Boolean(generatedReply) }
  if (activeThreadId.value === replyThreadId) {
    messages.value.push(reply)
    persistThreads()
  } else {
    replyThread.messages.push(reply)
    replyThread.updatedAt = Date.now()
    saveThreads()
  }
}
let unsubscribeAuth
onMounted(() => {
  if (auth) {
    unsubscribeAuth = onAuthStateChanged(auth, value => {
      user.value = value
      if (value) loadThreads(localUserId.value, { restoreActive: true })
      else resetUnauthenticatedChat()
    })
  } else {
    resetUnauthenticatedChat()
  }
  phaseStarted = performance.now()
  animationFrame = window.requestAnimationFrame(runQuoteLoop)
})
onUnmounted(() => {
  unsubscribeAuth?.()
  persistThreads()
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

      <template v-if="user">
        <SidebarNav :items="navItems" :active-id="activeView" @select="selectView" />
        <ThreadList :threads="threads" :active-id="activeThreadId" @select="openThread" @delete="deleteThread" />
      </template>

      <div class="sticker-stage">
        <div class="sticker-arrow" :style="stickerBubbleStyle">
          <img class="sticker-tail" src="/assets/sticker-tail.png" alt="" />
          <div class="sticker-bubble" :class="{ 'is-seed': bubbleWidth <= 10.25 }" aria-live="polite">
            <span class="sticker-bubble-content">
              <span>{{ typedQuote }}<span v-if="bubblePhase === 'typing'" class="typing-caret" aria-hidden="true" /><span class="typing-reserved" aria-hidden="true">{{ stickerQuotes[quoteCursor].slice(typedQuote.length) }}</span></span>
            </span>
          </div>
        </div>
        <div class="sticker" :style="{ transform: `rotate(${[-5, -2, -7][animationBeat]}deg)` }">
          <img class="sticker-head" src="/assets/sticker-cat.png" alt="Sunglasses cat sticker" />
          <ComicBurst class="sticker-burst" kind="sticker" :beat="animationBeat" />
        </div>
      </div>
    </aside>

    <main class="main-column">
      <section class="concept-hero" aria-label="SamGPT concept hero">
        <img class="hero-art" src="/assets/hero-banner.png" alt="Orange cat SamGPT artwork" />
      </section>

      <section class="chat-card">
        <div class="hello-bubble">
          Bonjour, I’m <span class="hello-accent">SamGPT</span>. Ask boldly. I may answer like a genius or an orange cat.
          <ComicBurst class="hello-bubble-spark" kind="hello" :beat="animationBeat" />
          <span class="hello-bubble-tail" />
        </div>

        <div class="chat-area">
          <div v-if="messages.length > 1 || busy" class="chat-history">
          <div ref="messageThread" class="message-thread" aria-live="polite" @scroll="updateChatScroll">
            <div
              v-for="(message, messageIndex) in messages.slice(1)"
              :key="message.id"
              class="message-row"
              :class="`message-row-${message.role}`"
            >
              <ComicBurst v-if="message.role === 'assistant'" class="response-burst" kind="message" :beat="animationBeat" :seed="messageIndex" />
              <div class="message-bubble">{{ message.text }}</div>
            </div>
            <div v-if="busy" class="message-row message-row-assistant">
              <ComicBurst class="response-burst" kind="message" :beat="animationBeat" :seed="messages.length" />
              <div class="message-bubble message-bubble-thinking">The orange braincell is thinking…</div>
            </div>
          </div>

          <button v-if="!atLatestMessage" type="button" class="latest-message-button" aria-label="Scroll to latest message" @click="scrollToLatest">↓</button>
          </div>

          <div class="composer">
            <div v-if="!user" class="composer-auth">
              <p>Sign in to send a message.</p>
              <div class="auth-actions">
                <button type="button" class="auth-button auth-button-primary" :disabled="authBusy" @click="authenticate(login)">
                  {{ authBusy ? 'Connecting…' : 'Sign in with Google' }}
                </button>
                <button v-if="isLocalHost" type="button" class="auth-button" :disabled="authBusy" @click="authenticate(guestLogin)">
                  Continue as guest
                </button>
              </div>
              <small v-if="authError">{{ authError }}</small>
            </div>
            <template v-else>
              <textarea v-model="draft" placeholder="Ask Sam something dangerous, brilliant, or stupid…" @keydown.enter.exact.prevent="send()" />
              <div class="composer-toolbar">
                <FallingToolButton label="Attach" icon="⌕" />
                <FallingToolButton label="Browse" icon="◎" />
                <FallingToolButton label="Tune" icon="☷" />
                <button class="send-button" aria-label="Send" @click="send()">➤</button>
              </div>
            </template>
          </div>
        </div>
      </section>

      <PromptChips :prompts="prompts" @select="text => send(text)" />
    </main>
    <SiteMenu :signed-in="!!user" :signing-out="signingOut" :error="signOutError" @sign-out="logout" />
    <CatMinigames />

  </div>
</template>
