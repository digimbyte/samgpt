<script setup>
import { ref } from 'vue'

defineProps({ signedIn: Boolean, signingOut: Boolean, error: String })
defineEmits(['sign-out'])
const dialog = ref(null)
const page = ref('terms')
const vStickerTilt = {
  mounted(button) {
    let bounds
    let horizontal = 0
    let vertical = 0
    const reset = () => {
      bounds = null
      button.style.rotate = '0deg'
    }
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || button.disabled
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      bounds = button.getBoundingClientRect()
      horizontal = (4 + Math.random() * 5) * (Math.random() < 0.5 ? -1 : 1)
      vertical = (2 + Math.random() * 4) * (Math.random() < 0.5 ? -1 : 1)
    })
    button.addEventListener('pointermove', event => {
      if (!bounds || button.disabled) return
      const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
      const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1))
      button.style.rotate = `${x * horizontal + y * vertical}deg`
    })
    button.addEventListener('pointerleave', reset)
    button.addEventListener('pointercancel', reset)
    button.addEventListener('blur', reset)
    button.addEventListener('click', reset)
  }
}
function open() {
  dialog.value.showModal()
}
</script>

<template>
  <button v-sticker-tilt class="site-menu-button" type="button" aria-label="Open site menu" aria-haspopup="dialog" @click="open">
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 8 Q24 3 40 9 Q46 24 37 33 L24 35 L13 43 L14 34 Q2 30 8 8Z" /><circle cx="16" cy="21" r="2" /><circle cx="24" cy="21" r="2" /><circle cx="32" cy="21" r="2" /></svg>
  </button>
  <dialog ref="dialog" class="site-menu-dialog" aria-labelledby="site-menu-title" @click="event => { if (event.target === dialog) dialog.close() }">
    <header class="site-menu-header">
      <img src="/assets/logo-cat.png" alt="" />
      <h2 id="site-menu-title">SamGPT</h2>
      <button v-sticker-tilt type="button" class="site-menu-close" aria-label="Close site menu" @click="dialog.close()">×</button>
    </header>
    <nav class="site-menu-nav" aria-label="Site menu">
      <button v-sticker-tilt type="button" :aria-pressed="page === 'terms'" @click="page = 'terms'">Terms of service</button>
      <button v-sticker-tilt type="button" :aria-pressed="page === 'privacy'" @click="page = 'privacy'">Privacy policy</button>
      <button v-sticker-tilt type="button" :disabled="!signedIn || signingOut" @click="$emit('sign-out')">{{ signingOut ? 'Signing out…' : signedIn ? 'Sign out' : 'Signed out' }}</button>
    </nav>
    <p v-if="error" class="site-menu-error" role="alert">{{ error }}</p>
    <article v-if="page === 'terms'" class="site-menu-copy">
      <h3>Terms of service</h3>
      <p>SamGPT is a small, free cat-themed experiment for occasional personal entertainment. It is a joke, not a professional assistant or a service to depend on.</p>
      <h4>Keep it playful</h4>
      <p>Use it for harmless cat banter. Do not submit sexual or mature content, politics, threats, hate, illegal requests, or attempts to bypass the filters. Do not automate requests, overload the site, or interfere with other visitors or its security.</p>
      <h4>One orange braincell</h4>
      <p>Replies may be AI-generated, inaccurate, repetitive, or prewritten. They are not medical, legal, financial, or other professional advice. Filters can make mistakes; no particular reply or result is promised.</p>
      <h4>Limited use and availability</h4>
      <p>Usage depends on free service quotas. Requests may be limited or answered with canned cat replies. Features may change, pause, or disappear. There is no uptime, support, or chat-backup guarantee.</p>
      <h4>Your chats</h4>
      <p>Keep passwords, private information, and confidential material out of messages. You are responsible for what you submit and must have permission to share it. Local chats can be lost if browser data is cleared.</p>
      <h4>Using the site</h4>
      <p>Use SamGPT only where permitted by applicable law and the requirements of its Google services. It is provided as available, without guarantees to the extent permitted by law. Nothing here excludes rights or protections that cannot legally be excluded. If these terms do not suit you, stop using the site.</p>
      <p>Questions: <a href="mailto:digimbyte@gmail.com">digimbyte@gmail.com</a>.</p>
    </article>
    <article v-else class="site-menu-copy">
      <h3>Privacy policy</h3>
      <h4>Local chat history</h4>
      <p>SamGPT stores chat history in this browser’s local storage. Google-account chats are associated with your sign-in ID; guest chats share a local guest history in this browser profile, including after signing out and back in. Your active chat is remembered for the browser session. We do not maintain a separate cloud chat-history database or sync chats between devices.</p>
      <h4>No advertising trackers</h4>
      <p>We do not add advertising trackers or analytics to build visitor profiles, and we do not sell your chat history. This does not mean every interaction stays on your device.</p>
      <h4>What leaves your browser</h4>
      <p>For AI replies, your message and a limited selection of previous accepted exchanges are sent to Google through Firebase AI Logic. Requests rejected locally use canned replies. Google’s free AI services may use submitted content and responses to improve their services, including human review. Do not send personal, sensitive, or confidential information.</p>
      <p>Google sign-in and Firebase Authentication process account information and authentication identifiers. Firebase Hosting, App Check and reCAPTCHA process technical information for delivery, security, and abuse prevention. Google Fonts also receives a request when the site’s fonts load. These providers may retain service or security records under their own policies.</p>
      <h4>Your choices</h4>
      <p>Delete individual chats using their delete button, or clear this site’s browser data to remove local history. Signing out ends your session but does not delete saved local chats or provider-held records. Anyone with access to your browser profile may be able to access its local data.</p>
      <p>Provider details: <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Firebase privacy</a>, <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">Gemini API terms</a>, and <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy policy</a>.</p>
      <p>Privacy questions or requests: <a href="mailto:digimbyte@gmail.com">digimbyte@gmail.com</a>. Clearing local history does not delete information already processed by Google.</p>
    </article>
  </dialog>
</template>
