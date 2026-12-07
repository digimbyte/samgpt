<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const dialog = ref(null), surface = ref(null)
const game = ref(0), open = ref(false), ready = ref(false), seconds = ref(45), result = ref('')
const board = ref([]), selected = ref([]), trail = ref([]), targets = ref([])
const timing = ref(0), feedback = ref(''), swatReady = ref(true)
const hotSpot = ref(50), yarnLaunched = ref(0), yarnMissed = ref(0), failed = ref(false)
const anger = computed(() => yarnLaunched.value ? Math.min(100, Math.floor(yarnMissed.value / yarnLaunched.value * 200)) : 0)
const titles = ['Cat connection', 'Gravity inspection', 'Yarn ninja']
const goals = ['Swipe 3+ matching cats. Your last stroke sets gravity.', 'Swat when the paw hits gold. Knock the pot off.', 'Slice yarn. Avoid spiky toys. Don’t max out anger.']
const names = ['smug orange', 'sleepy lilac', 'star-eyed mint']
const connection = computed(() => selected.value.map(i => `${(i % 4 + .5) * 25},${(Math.floor(i / 4) + .5) * 25}`).join(' '))
const swipeLines = computed(() => {
  const points = trail.value.map(p => ({ x: (p.x + 3) / 6 * 100, y: (3 - p.y) / 6 * 100 }))
  return [-2.2, 0, 2.2].map(offset => points.map((p, index) => {
    const before = points[Math.max(0, index - 1)]
    const after = points[Math.min(points.length - 1, index + 1)]
    const dx = after.x - before.x, dy = after.y - before.y
    const length = Math.hypot(dx, dy) || 1
    return `${p.x - dy / length * offset},${p.y + dx / length * offset}`
  }).join(' '))
})
let schedule, frame, observer, renderer, scene, camera, textures = []
let potPoints = 0, potMoveFromX = -1.65
let deadline, started, lastFrame, nextSpawn, nextSwat, lastSwat, finishedAt, feedbackUntil
let previousFocus, generation = 0, previousGame = -1, pointer = null, lastPointer = null
let projectiles = [], fragments = [], volley = 0
let catGravity = 4, catFalls = []
let swipeAnchor = null, swipeGravity = null
let catSwipeStart = null, catDragging = false, catCanConnect = false
const catPosition = index => ({ x: (index % 4 - 1.5) * 1.5, y: (1.5 - Math.floor(index / 4)) * 1.5 })
function gravityLanes() {
  return Array.from({ length: 4 }, (_, lane) => Array.from({ length: 4 }, (_, depth) => {
    if (catGravity === -4) return depth * 4 + lane
    if (catGravity === 4) return (3 - depth) * 4 + lane
    if (catGravity === -1) return lane * 4 + depth
    return lane * 4 + 3 - depth
  }))
}
function fallCat(index, from) {
  const sprite = scene.getObjectByName(`cat-${index}`), to = catPosition(index)
  sprite.position.set(from.x, from.y, .1)
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  if (distance) catFalls.push({ sprite, from, to, distance, speed: 0, travel: 0 })
}
function settleCats() {
  const previous = [...board.value], moves = []
  const positions = previous.map((_, index) => {
    const { x, y } = scene.getObjectByName(`cat-${index}`).position
    return { x, y }
  })
  catFalls = []
  board.value = Array(16).fill(-1)
  for (const lane of gravityLanes()) {
    const occupied = lane.filter(index => previous[index] >= 0)
    occupied.forEach((source, depth) => {
      const destination = lane[depth]
      board.value[destination] = previous[source]
      moves.push({ destination, from: positions[source] })
    })
  }
  paintCats()
  moves.forEach(({ destination, from }) => fallCat(destination, from))
}

function scheduleRound() {
  clearTimeout(schedule)
  schedule = setTimeout(showRound, 300000 + Math.random() * 60000)
}
function showRound(requestedGame = null) {
  clearTimeout(schedule)
  if (document.hidden || document.querySelector('dialog[open]')) {
    schedule = setTimeout(showRound, 10000)
    return
  }
  const choices = [0, 1, 2].filter(value => value !== previousGame)
  game.value = requestedGame ?? choices[Math.floor(Math.random() * choices.length)]
  previousGame = game.value
  open.value = true
  ready.value = false
  result.value = feedback.value = ''
  failed.value = false
  seconds.value = 45
  selected.value = []; trail.value = []; targets.value = []
  previousFocus = document.activeElement
  const token = ++generation
  nextTick(() => { if (token === generation) startRound(token) })
}
const adjacent = (a, b) => Math.abs(a % 4 - b % 4) + Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) === 1
function paintCats() {
  for (let i = 0; i < 16; i++) {
    const sprite = scene.getObjectByName(`cat-${i}`)
    sprite.visible = board.value[i] >= 0
    if (!sprite.visible) continue
    sprite.material.map = textures[board.value[i]]
    sprite.material.needsUpdate = true
    sprite.scale.setScalar(selected.value.includes(i) ? 1.43 : 1.3)
    sprite.material.rotation = (i % 2 ? 1 : -1) * .06
  }
}
function selectCat(index, dragging = false) {
  if (board.value[index] < 0 || catFalls.some(fall => fall.sprite === scene.getObjectByName(`cat-${index}`))) return
  const last = selected.value.at(-1)
  if (last === index) return
  if (selected.value.at(-2) === index) selected.value.pop()
  else if (selected.value.includes(index)) return
  else if (last === undefined || (adjacent(last, index) && board.value[last] === board.value[index])) selected.value.push(index)
  else if (!dragging) selected.value = [index]
  paintCats()
}
function clearMatch(direction = null) {
  const matched = selected.value.length >= 3
  if (!matched && direction === null) return
  catGravity = direction ?? selected.value.at(-1) - selected.value.at(-2)
  if (matched) selected.value.forEach(i => { board.value[i] = -1 })
  selected.value = []
  if (matched) say('Purrfect!')
  settleCats()
}
function spawnCat() {
  const landings = gravityLanes().map(lane => lane.find(index => board.value[index] < 0)).filter(index => index !== undefined)
  if (!landings.length) { finish(false, 'Cat overflow!'); return }
  const index = landings[Math.floor(Math.random() * landings.length)]
  board.value[index] = Math.floor(Math.random() * 3)
  paintCats()
  const from = catPosition(index)
  if (Math.abs(catGravity) === 4) from.y = catGravity === 4 ? 3.8 : -3.8
  else from.x = catGravity === 1 ? -3.8 : 3.8
  fallCat(index, from)
}
function say(text) { feedback.value = text; feedbackUntil = performance.now() + 900 }
function live() { return ready.value && !result.value && performance.now() < deadline }
function swat() {
  const now = performance.now()
  if (!live() || now < nextSwat) return
  const marker = (Math.sin((now - started) * .0038) + 1) * 50
  const distance = Math.abs(marker - hotSpot.value)
  const movement = distance <= 8 ? 10 : distance < 20 ? 5 : 1
  potMoveFromX = scene.getObjectByName('pot').position.x
  potPoints = Math.min(100, potPoints + movement)
  lastSwat = now; nextSwat = now + 650
  say(distance <= 8 ? 'Purrfect swat!' : distance < 20 ? 'A little nudge.' : 'Missed the sweet spot!')
  moveHotSpot()
  if (potPoints === 100) finish(true, 'Gravity checked. Survived!')
}
function moveHotSpot() {
  const previous = hotSpot.value
  do { hotSpot.value = 12 + Math.random() * 76 } while (Math.abs(hotSpot.value - previous) < 20)
}
function spawnVolley(now) {
  volley++
  const count = 1 + Math.floor(Math.random() * 3)
  const available = Array.from({ length: 8 }, (_, i) => i).filter(i => !projectiles.some(p => p.id === `yarn-${i}`) && !fragments.some(p => p.source === i))
  for (let j = 0; j < count && available.length; j++) launch(`yarn-${available.shift()}`, false)
  if (volley % 2 === 0) {
    const index = [0, 1, 2].find(i => !projectiles.some(p => p.id === `hazard-${i}`))
    if (index !== undefined) launch(`hazard-${index}`, true)
  }
  nextSpawn = now + 1100 + Math.random() * 600
}
function launch(id, hazard) {
  if (!hazard) yarnLaunched.value++
  const x = -2.4 + Math.random() * 4.8
  const object = scene.getObjectByName(id)
  object.visible = true
  object.position.set(x, -3.6, 0)
  projectiles.push({ id, hazard, object, x, y: -3.6, vx: -x * .35 + (Math.random() - .5) * .7, vy: 7.5 + Math.random() * 1.6, spin: (Math.random() - .5) * 5 })
}
function slice(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, length = dx * dx + dy * dy
  if (length < .0025) return
  const hit = projectiles.filter(p => {
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length))
    return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t) < (p.hazard ? .5 : .4)
  })
  if (hit.some(p => p.hazard)) { finish(false, 'Ouch! Spiky toy.'); return }
  for (const p of hit) {
    p.object.visible = false
    const source = Number(p.id.split('-')[1])
    for (let side = 0; side < 2; side++) {
      const object = scene.getObjectByName(`half-${source}-${side}`)
      object.visible = true; object.position.set(p.x, p.y, 0)
      fragments.push({ source, object, x: p.x, y: p.y, vx: p.vx + (side ? 1.5 : -1.5), vy: p.vy + (side ? -1 : 1), spin: side ? 5 : -5 })
    }
    projectiles = projectiles.filter(other => other !== p)
  }
  if (hit.length) say(hit.length > 1 ? 'Double pounce!' : 'Snip!')
}
function point(event) {
  const rect = surface.value.getBoundingClientRect()
  return { x: (event.clientX - rect.left) / rect.width * 6 - 3, y: 3 - (event.clientY - rect.top) / rect.height * 6, time: performance.now() }
}
function indexAt(p) {
  if (p.x < -3 || p.x >= 3 || p.y <= -3 || p.y > 3) return -1
  return Math.floor((3 - p.y) / 1.5) * 4 + Math.floor((p.x + 3) / 1.5)
}
function pointerDown(event) {
  if (!live() || pointer !== null || !event.isPrimary || event.button !== 0) return
  event.preventDefault()
  pointer = event.pointerId
  event.currentTarget.setPointerCapture(pointer)
  lastPointer = point(event)
  swipeAnchor = lastPointer; swipeGravity = null
  if (game.value === 0) {
    catSwipeStart = lastPointer; catDragging = false; catCanConnect = !catFalls.length
    if (catCanConnect) { const i = indexAt(lastPointer); if (i >= 0) selectCat(i) }
  }
  else if (game.value === 1) swat()
  else trail.value = [lastPointer]
}
function trackCatSwipe(p) {
  if (!swipeAnchor) return
  const dx = p.x - swipeAnchor.x, dy = p.y - swipeAnchor.y
  let from = lastPointer
  if (Math.hypot(dx, dy) >= .3) {
    if (!catDragging) {
      catDragging = true
      selected.value = []
      paintCats()
      from = catSwipeStart
      const index = indexAt(from)
      if (catCanConnect && index >= 0) selectCat(index, true)
    }
    swipeGravity = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : (dy > 0 ? -4 : 4)
    swipeAnchor = p
  }
  if (!catDragging || !catCanConnect) return
  // Sample the swept path so a fast pointer event cannot skip intervening cells.
  const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / .2))
  for (let step = 1; step <= steps; step++) {
    const index = indexAt({ x: from.x + (p.x - from.x) * step / steps, y: from.y + (p.y - from.y) * step / steps })
    if (index >= 0) selectCat(index, true)
  }
}
function pointerMove(event) {
  if (pointer !== event.pointerId || !live()) return
  const p = point(event)
  if (game.value === 0) trackCatSwipe(p)
  else if (game.value === 2) {
    slice(lastPointer, p)
    trail.value = [...trail.value.filter(v => p.time - v.time < 160), p]
  }
  lastPointer = p
}
function pointerUp(event) {
  if (event.pointerId !== pointer) return
  if (event.type === 'pointercancel') { cancelPointer(event); return }
  if (game.value === 0 && live() && event.type !== 'pointercancel') {
    trackCatSwipe(point(event))
    clearMatch(swipeGravity)
  }
  const captured = pointer
  pointer = lastPointer = null
  swipeAnchor = swipeGravity = null
  catSwipeStart = null; catDragging = catCanConnect = false
  if (event.currentTarget.hasPointerCapture(captured)) event.currentTarget.releasePointerCapture(captured)
}
function cancelPointer(event) {
  if (event.pointerId !== pointer) return
  const captured = pointer
  pointer = lastPointer = swipeAnchor = swipeGravity = catSwipeStart = null
  catDragging = catCanConnect = false
  if (game.value === 0 && scene) { selected.value = []; paintCats() }
  if (event.currentTarget.hasPointerCapture(captured)) event.currentTarget.releasePointerCapture(captured)
}
function keyAction(index) {
  if (!live() || pointer !== null) return
  if (game.value === 0) { selectCat(index); clearMatch() }
  else if (game.value === 1) swat()
  else {
    const p = projectiles.find(p => p.id === index)
    if (p) slice({ x: p.x - .6, y: p.y }, { x: p.x + .6, y: p.y })
  }
}
function finish(won, text) {
  if (result.value) return
  failed.value = !won
  finishedAt = performance.now()
  result.value = text || (won ? 'Survived. Time for a nap!' : 'Time’s up. The pot wins.')
  feedback.value = ''; selected.value = []; pointer = null
}
async function startRound(token) {
  dialog.value.showModal()
  try {
    const T = await import('three')
    if (token !== generation) return
    const loaded = await new T.ObjectLoader().loadAsync('/assets/minigames/cat-games.json')
    if (token !== generation) { disposeScene(loaded); return }
    scene = loaded
    const paths = game.value === 0 ? ['cat-0.svg', 'cat-1.svg', 'cat-2.svg'] : game.value === 1 ? ['paw.svg'] : []
    for (const path of paths) {
      const texture = await new T.TextureLoader().loadAsync(`/assets/minigames/${path}`)
      if (token !== generation) { texture.dispose(); return }
      texture.colorSpace = T.SRGBColorSpace; textures.push(texture)
    }
    for (const [i, name] of ['cats', 'coffee', 'yarn'].entries()) scene.getObjectByName(name).visible = game.value === i
    camera = new T.OrthographicCamera(-3, 3, 3, -3, .1, 100); camera.position.z = 10
    renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    surface.value.prepend(renderer.domElement)
    const resize = () => { if (renderer && surface.value) { renderer.setSize(surface.value.clientWidth, surface.value.clientWidth); renderer.render(scene, camera) } }
    resize(); observer = new ResizeObserver(resize); observer.observe(surface.value)
    if (game.value === 0) {
      catGravity = 4; catFalls = []
      board.value = Array.from({ length: 16 }, (_, i) => i < 6 ? -1 : Math.floor(Math.random() * 3))
      const initialMatch = [12, 13, 14]
      const kind = Math.floor(Math.random() * 3)
      initialMatch.forEach(i => { board.value[i] = kind })
      paintCats()
    }
    if (game.value === 1) { const paw = scene.getObjectByName('paw'); paw.material.map = textures[0]; paw.material.needsUpdate = true }
    scene.getObjectByName('yarn').children.forEach(o => { o.visible = false })
    projectiles = []; fragments = []; volley = 0
    potPoints = 0; potMoveFromX = -1.65
    yarnLaunched.value = yarnMissed.value = 0
    moveHotSpot()
    started = lastFrame = performance.now(); deadline = started + 45000
    nextSpawn = started + (game.value === 0 ? 2500 : 400)
    nextSwat = lastSwat = finishedAt = 0
    ready.value = true
    frame = requestAnimationFrame(render)
  } catch {
    if (token === generation) { cleanup(); result.value = 'Game could not load. Close and try again.' }
  }
}
function render(now) {
  const dt = Math.min((now - lastFrame) / 1000, .05); lastFrame = now
  if (!result.value) {
    seconds.value = Math.max(0, Math.ceil((deadline - now) / 1000))
    if (now >= deadline) {
      if (game.value === 2) {
        yarnMissed.value += projectiles.filter(p => !p.hazard).length
        const survived = anger.value < 100
        finish(survived, survived ? 'Survived. Time for a nap!' : 'Maximum cat anger!')
      } else finish(game.value !== 1)
    }
    else if (game.value === 0 && now >= nextSpawn && !catFalls.length) { spawnCat(); nextSpawn = now + 2500 - (now - started) / 45000 * 650 }
    else if (game.value === 2 && now >= nextSpawn && now < deadline - 4000) spawnVolley(now)
  }
  if (feedback.value && now > feedbackUntil) feedback.value = ''
  if (game.value === 0) {
    for (const fall of catFalls) {
      fall.speed += 28 * dt
      fall.travel = Math.min(fall.distance, fall.travel + fall.speed * dt)
      const progress = fall.travel / fall.distance
      fall.sprite.position.set(fall.from.x + (fall.to.x - fall.from.x) * progress, fall.from.y + (fall.to.y - fall.from.y) * progress, .1)
    }
    catFalls = catFalls.filter(fall => fall.travel < fall.distance)
  } else if (game.value === 1) {
    const pot = scene.getObjectByName('pot')
    const targetX = -1.65 + 2.65 * potPoints / 100
    const slide = Math.min(1, (now - lastSwat) / 220)
    const fall = potPoints === 100 ? Math.max(0, Math.min(1, (now - lastSwat - 220) / 700)) : 0
    pot.position.set(potMoveFromX + (targetX - potMoveFromX) * slide + .8 * fall, .18 - 2.22 * fall * fall, 0)
    pot.rotation.z = -Math.PI / 2 * fall
    timing.value = (Math.sin((now - started) * .0038) + 1) * 50
    swatReady.value = now >= nextSwat
    const paw = scene.getObjectByName('paw'), reach = Math.max(0, 1 - (now - lastSwat) / 250)
    paw.position.set(Math.min(pot.position.x, 1) - 1.1 + reach * .6, -.02, 1)
    paw.material.rotation = -.5 + reach * .7
  } else if (game.value === 2) {
    for (const p of [...projectiles, ...fragments]) {
      p.vy -= 5.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt
      p.object.position.set(p.x, p.y, 0); p.object.rotation.z += p.spin * dt
      if (p.y < -4.2) p.object.visible = false
    }
    if (!result.value) {
      yarnMissed.value += projectiles.filter(p => !p.hazard && !p.object.visible).length
      if (anger.value >= 100) finish(false, 'Maximum cat anger!')
    }
    projectiles = projectiles.filter(p => p.object.visible)
    fragments = fragments.filter(p => p.object.visible)
    targets.value = projectiles.map(p => ({ id: p.id, hazard: p.hazard, left: (p.x + 3) / 6 * 100, top: (3 - p.y) / 6 * 100 }))
    trail.value = trail.value.filter(p => now - p.time < 180)
  }
  renderer.render(scene, camera)
  if (!result.value || now - finishedAt < 1200) frame = requestAnimationFrame(render)
}
function disposeScene(value) {
  value?.traverse(object => {
    object.geometry?.dispose()
    if (Array.isArray(object.material)) object.material.forEach(material => material.dispose())
    else object.material?.dispose()
  })
}
function cleanup() {
  generation++; cancelAnimationFrame(frame); observer?.disconnect()
  renderer?.dispose(); renderer?.domElement.remove(); disposeScene(scene)
  textures.forEach(t => t.dispose()); textures = []
  renderer = scene = null
  projectiles = []; fragments = []; catFalls = []; pointer = lastPointer = swipeAnchor = swipeGravity = catSwipeStart = null
  catDragging = catCanConnect = false
}
function close() {
  cleanup(); dialog.value?.close(); open.value = false
  previousFocus?.focus(); scheduleRound()
}
function handleGameShortcut(event) {
  if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || !['Digit1', 'Digit2', 'Digit3'].includes(event.code)) return
  event.preventDefault(); if (event.repeat) return
  if (open.value) close()
  showRound(Number(event.code.slice(-1)) - 1)
}
onMounted(() => { scheduleRound(); window.addEventListener('keydown', handleGameShortcut) })
onUnmounted(() => { window.removeEventListener('keydown', handleGameShortcut); clearTimeout(schedule); cleanup() })
</script>

<template>
  <dialog ref="dialog" class="cat-game" :class="{ 'game-failed': failed }" aria-labelledby="cat-game-title" @cancel.prevent="close">
    <template v-if="open">
      <header><h2 id="cat-game-title">{{ titles[game] }}</h2><button class="game-close" aria-label="Close minigame" autofocus @click="close">×</button></header>
      <p class="game-goal">{{ goals[game] }}</p>
      <div class="game-status"><span>{{ ready ? `${seconds}s` : 'Loading…' }}</span><span v-if="game === 2 && ready" class="anger-meter" :style="{ '--anger': `${anger}%` }" role="meter" aria-label="Cat anger; 100 percent ends the round" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="anger">Anger {{ anger }}%</span><span v-else role="status">{{ feedback }}</span></div>
      <div ref="surface" class="game-surface" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerUp" @pointercancel="pointerUp" @lostpointercapture="cancelPointer">
        <svg v-if="ready && game !== 1" class="game-lines" viewBox="0 0 100 100" aria-hidden="true">
          <polyline v-if="game === 0" :points="connection" />
          <template v-else><polyline v-for="(line, index) in swipeLines" :key="index" :points="line" /></template>
        </svg>
        <div v-if="ready && !result" class="game-targets" :class="{ 'cat-targets': game === 0 }">
          <template v-if="game === 0"><button v-for="(kind, index) in board" :key="index" :disabled="kind < 0" :aria-label="`${names[kind] || 'Empty'} cat, row ${Math.floor(index / 4) + 1}, column ${index % 4 + 1}`" :aria-pressed="selected.includes(index)" @click="event => { if (event.detail === 0) keyAction(index) }" /></template>
          <button v-else-if="game === 1" class="swat-target" aria-label="Swat the coffee pot" @click="event => { if (event.detail === 0) keyAction(0) }" />
          <template v-else><button v-for="target in targets" :key="target.id" class="yarn-target" :style="{ left: `${target.left}%`, top: `${target.top}%` }" :aria-label="target.hazard ? 'Spiky toy — avoid' : 'Slice yarn'" @click="event => { if (event.detail === 0) keyAction(target.id) }" /></template>
        </div>
        <div v-if="failed" class="failure-impact" aria-hidden="true">
          <svg viewBox="0 0 100 100"><path d="M35 15 18 78 29 64ZM58 12 40 85 52 69ZM80 18 62 89 73 72Z" /></svg>
          <strong>HISS!</strong>
        </div>
      </div>
      <div class="game-footer">
        <div v-if="game === 1 && ready && !result" class="swat-timing" :class="{ recovering: !swatReady }" role="meter" aria-label="Swat timing" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(timing)" :aria-valuetext="`Paw at ${Math.round(timing)}, gold hotspot at ${Math.round(hotSpot)}`"><span class="sweet-spot" :style="{ left: `${hotSpot}%` }" /><img class="timing-needle" src="/assets/minigames/paw.svg" alt="" :style="{ left: `${timing}%` }" /></div>
        <p v-if="result" role="status" class="game-result">{{ result }}</p>
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.cat-game { width: min(460px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 20px; box-sizing: border-box; overflow: auto; border: 3px solid #f5e7d4; border-radius: 22px 15px 25px 17px; color: #fff4e7; background: #24202e; box-shadow: 7px 8px 0 #101014; }
.cat-game::backdrop { background: #101014bb; }
.cat-game, .cat-game * { -webkit-user-select: none; user-select: none; }
header, .game-status { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
h2 { font: 700 24px 'Space Grotesk', sans-serif; margin: 0; color: #ffb244; transform: rotate(-2deg); }
.game-goal { font-size: 14px; margin: 15px 0; }
.game-close { background: #38333b; color: #fff4e7; border: 2px solid #f5e7d4; border-radius: 9px; font-size: 24px; min-width: 36px; height: 36px; cursor: pointer; }
.game-status { font-weight: 700; color: #ffb244; height: 25px; font-size: 15px; }
.anger-meter { position: relative; min-width: 110px; padding-bottom: 5px; text-align: right; }
.anger-meter::after { content: ''; position: absolute; bottom: 0; left: 0; width: 100%; height: 4px; border-radius: 2px; background: linear-gradient(to right, #ff5b70 var(--anger), #514355 var(--anger)); }
.game-surface { position: relative; width: 100%; aspect-ratio: 1; margin-top: 10px; touch-action: none; user-select: none; overflow: hidden; border-radius: 14px; }
.game-surface :deep(canvas) { display: block; width: 100%; height: 100%; }
.game-targets { position: absolute; inset: 0; }
.cat-targets { display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(4, 1fr); }
.game-targets button { background: transparent; border: 0; border-radius: 50%; padding: 0; cursor: pointer; touch-action: none; }
.game-targets button:disabled { cursor: default; }
.game-targets button:focus-visible { outline: 3px dashed #fff171; outline-offset: -5px; }
.swat-target { width: 100%; height: 100%; border-radius: 12px !important; }
.yarn-target { position: absolute; width: 14%; height: 14%; transform: translate(-50%, -50%); }
.game-lines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.game-lines polyline { fill: none; stroke: #fff171; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 1px #ff8b48); }
.game-footer { height: 76px; display: grid; align-items: center; grid-template-rows: minmax(0, 1fr); }
.swat-timing { position: relative; height: 20px; margin: 0 18px; border: 2px solid #fff4e7; border-radius: 12px; background: #625276; }
.sweet-spot { position: absolute; top: -3px; bottom: -3px; width: 16%; border: 2px solid #fff171; border-radius: 8px; background: #ffbf36; transform: translateX(-50%); }
.timing-needle { position: absolute; top: -15px; height: 48px; width: 48px; object-fit: contain; transform: translateX(-50%) rotate(5deg); filter: drop-shadow(0 2px 2px #24172c); }
.recovering { opacity: .75; }
.game-result { margin: 0; max-height: 100%; overflow: auto; color: #ffb244; font-weight: 700; text-align: center; font-size: 19px; line-height: 1.3; }
.failure-impact { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; background: #40152699; animation: failure-reveal .25s ease-out both; }
.failure-impact svg { position: absolute; width: 90%; height: 90%; fill: #ff5b70; opacity: .7; }
.failure-impact strong { position: relative; padding: 8px 18px; color: #fff4e7; background: #d93658; border: 4px solid #fff4e7; border-radius: 18px 8px 16px 10px; font: 900 clamp(32px, 8vw, 64px) 'Space Grotesk', sans-serif; box-shadow: 6px 7px 0 #281829; transform: rotate(-12deg); animation: failure-stamp .4s ease-out both; }
.game-failed .game-surface { animation: failure-shake .45s ease-out; }
.game-failed .game-result { color: #ff8093; }
@keyframes failure-reveal { from { opacity: 0; } to { opacity: 1; } }
@keyframes failure-stamp { from { opacity: 0; transform: scale(1.7) rotate(-22deg); } to { opacity: 1; transform: scale(1) rotate(-12deg); } }
@keyframes failure-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-8px) rotate(-1deg); } 40% { transform: translateX(7px) rotate(1deg); } 60% { transform: translateX(-5px); } 80% { transform: translateX(3px); } }
@media (prefers-reduced-motion: reduce) { .failure-impact, .failure-impact strong, .game-failed .game-surface { animation: none; } }
</style>
