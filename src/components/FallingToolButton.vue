<script setup>
import { onUnmounted, ref } from 'vue'

defineProps({ label: String, icon: String })
const falling = ref(false)
const fading = ref(false)
const landed = ref(false)
const shoving = ref(false)
const tilt = ref(0)
const fallStyle = ref({})
let hoverBounds
let hoverStrength = 0
let fadeTimer
let resetTimer
let shoveAnimation
let shoveX = 0
let shoveAngle = 0

function shove(event) {
  if (event.pointerType !== 'mouse' || !landed.value || fading.value || shoving.value) return
  const element = event.currentTarget
  const rect = element.getBoundingClientRect()
  const direction = event.clientX < rect.left + rect.width / 2 ? 1 : -1
  let distance = direction * (80 + Math.random() * 50)
  if ((direction < 0 && rect.left < 40) || (direction > 0 && rect.right > window.innerWidth - 40)) distance *= -1
  distance = Math.max(8 - rect.left, Math.min(window.innerWidth - rect.right - 8, distance))
  const nextX = shoveX + distance
  const nextAngle = shoveAngle + Math.sign(distance) * (110 + Math.random() * 100)
  const floorX = parseFloat(fallStyle.value['--fall-x'])
  const floorY = parseFloat(fallStyle.value['--fall-y'])
  const pose = (x, y, angle) => `translate(${floorX + x}px, ${floorY + y}px) rotate(${angle}deg)`
  element.style.transform = pose(shoveX, 0, shoveAngle)
  element.style.animation = 'none'
  shoving.value = true
  shoveAnimation = element.animate([
    { transform: pose(shoveX, 0, shoveAngle), offset: 0 },
    { transform: pose(shoveX + distance * .5, -32, (shoveAngle + nextAngle) / 2), offset: .45 },
    { transform: pose(nextX, 0, nextAngle), offset: 1 }
  ], { duration: 420, easing: 'ease-out', fill: 'forwards' })
  shoveAnimation.onfinish = () => {
    element.style.transform = pose(nextX, 0, nextAngle)
    shoveX = nextX
    shoveAngle = nextAngle
    shoveAnimation.cancel()
    shoveAnimation = null
    shoving.value = false
  }
}

function enter(event) {
  if (event.pointerType !== 'mouse') return
  hoverBounds = event.currentTarget.getBoundingClientRect()
  hoverStrength = (8 + Math.random() * 8) * (Math.random() < 0.5 ? -1 : 1)
}
function hover(event) {
  if (!hoverBounds) return
  tilt.value = ((event.clientX - hoverBounds.left) / hoverBounds.width * 2 - 1) * hoverStrength
}
function leave() {
  hoverBounds = null
  tilt.value = 0
}
function knock(event) {
  if (falling.value) return
  landed.value = false
  shoveX = 0
  const rect = event.currentTarget.getBoundingClientRect()
  const drift = Math.max(8 - rect.left, Math.min(window.innerWidth - rect.right - 8, (Math.random() - 0.5) * 140))
  fallStyle.value = {
    left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
    fontSize: getComputedStyle(event.currentTarget).fontSize,
    '--fall-x': `${drift}px`, '--fall-y': `${Math.max(0, window.innerHeight - rect.bottom - 16)}px`,
    '--fall-start': `${tilt.value}deg`, '--fall-turn': `${(Math.random() < 0.5 ? -1 : 1) * (100 + Math.random() * 180)}deg`
  }
  shoveAngle = parseFloat(fallStyle.value['--fall-turn'])
  falling.value = true
  leave()
  fadeTimer = window.setTimeout(() => {
    fading.value = true
    resetTimer = window.setTimeout(() => {
      falling.value = false
      fading.value = false
      landed.value = false
      shoving.value = false
      shoveAnimation?.cancel()
      shoveAnimation = null
    }, 600)
  }, 1200 + 10000 + Math.random() * 20000)
}
onUnmounted(() => {
  window.clearTimeout(fadeTimer)
  window.clearTimeout(resetTimer)
  shoveAnimation?.cancel()
})
</script>

<template>
  <button type="button" class="falling-tool" :aria-label="label" :disabled="falling"
    :style="{ visibility: falling ? 'hidden' : undefined, rotate: `${tilt}deg` }"
    @pointerenter="enter" @pointermove="hover" @pointerleave="leave" @pointercancel="leave" @blur="leave" @click="knock">{{ icon }}</button>
  <Teleport to="body">
    <span v-if="falling" class="fallen-toolbar-button"
      :class="{ 'is-fading': fading, 'is-landed': landed, 'is-shoving': shoving }" :style="fallStyle"
      @animationend="landed = true" @pointerenter="shove" @pointermove="shove" aria-hidden="true">{{ icon }}</span>
  </Teleport>
</template>
