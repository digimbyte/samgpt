import * as T from 'three'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const output = fileURLToPath(new URL('../public/assets/minigames/', import.meta.url))
mkdirSync(output, { recursive: true })
const palette = ['#ffae39', '#baa0ff', '#6de0bd']
const faces = [
  '<path d="m57 88 31 6-27 9m82-15-31 6 27 9" fill="none"/><path d="M79 129q21 25 42-4" fill="#fff4df"/>',
  '<path d="m57 95 11-5 12 5m41 0 11-5 12 5" fill="none"/><ellipse cx="101" cy="133" rx="12" ry="16" fill="#65356e"/><path d="m153 49 17-3-13 17 19-3" fill="none"/>',
  '<path d="m69 77 6 12 14 2-10 10 2 14-12-7-13 7 3-14-10-10 14-2zm65 0 6 12 14 2-10 10 2 14-12-7-13 7 3-14-10-10 14-2z" fill="#fff171"/><path d="M79 127q22 36 44 0Z" fill="#f46c94"/>'
]
for (let i = 0; i < 3; i++) {
  const shape = 'M28 92 23 32Q23 19 36 25L73 48Q99 38 126 48l37-24q15-6 13 12l-6 57q22 59-23 77-46 23-94 0Q10 152 28 92Z'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 200 200"><path d="${shape}" fill="none" stroke="#fff6e8" stroke-width="22" stroke-linejoin="round"/><g stroke="#37213f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="${shape}" fill="${palette[i]}"/><path d="m35 40 6 38 24-21m99-17-6 38-24-21" fill="#ff8eaa" stroke-width="4"/><path d="m84 48 5 18m13-21v19m14-16-4 18" fill="none" opacity=".45"/><ellipse cx="101" cy="138" rx="43" ry="27" fill="#fff2d9" stroke="none"/>${faces[i]}<path d="m92 114 9 8 9-8Z" fill="#f25b87" stroke-width="4"/><path d="m30 116 24 5m-25 12 23-2m118-15-24 5m25 12-23-2" fill="none" stroke-width="4"/><ellipse cx="49" cy="113" rx="10" ry="5" fill="#ff749d" stroke="none"/><ellipse cx="151" cy="113" rx="10" ry="5" fill="#ff749d" stroke="none"/></g></svg>`
  writeFileSync(`${output}cat-${i}.svg`, svg)
}
writeFileSync(`${output}paw.svg`, '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 200 200"><path d="M60 200 55 119Q26 105 35 80q5-14 22-11Q48 39 68 35q16-4 23 22-2-36 21-36 23 1 19 38 18-23 33-8 17 17-4 47 22-2 22 18-1 22-38 35l-1 49" fill="#ffb242" stroke="#fff7e8" stroke-width="15" stroke-linejoin="round"/><g fill="#f47ba0" stroke="#532d4c" stroke-width="3"><ellipse cx="104" cy="121" rx="30" ry="24"/><ellipse cx="61" cy="91" rx="10" ry="13"/><ellipse cx="78" cy="67" rx="10" ry="13"/><ellipse cx="111" cy="58" rx="10" ry="13"/><ellipse cx="145" cy="76" rx="10" ry="13"/></g></svg>')

const scene = new T.Scene()
scene.background = new T.Color('#24202e')
scene.add(new T.HemisphereLight(0xfff3dc, 0x534465, 3))
const light = new T.DirectionalLight(0xffffff, 4)
light.position.set(-3, 5, 7)
scene.add(light)
const group = name => { const g = new T.Group(); g.name = name; scene.add(g); return g }
const cats = group('cats'), coffee = group('coffee'), yarn = group('yarn')
const material = color => new T.MeshStandardMaterial({ color, roughness: .7 })
const mesh = (parent, name, geometry, mat, x = 0, y = 0, z = 0) => {
  const object = new T.Mesh(geometry, mat); object.name = name; object.position.set(x, y, z); parent.add(object); return object
}
for (let i = 0; i < 16; i++) {
  const x = (i % 4 - 1.5) * 1.5, y = (1.5 - Math.floor(i / 4)) * 1.5
  mesh(cats, `slot-${i}`, new T.CircleGeometry(.62, 40), new T.MeshBasicMaterial({ color: '#383043' }), x, y)
  const cat = new T.Sprite(new T.SpriteMaterial()); cat.name = `cat-${i}`; cat.position.set(x, y, .1); cat.scale.set(1.3, 1.3, 1); cats.add(cat)
}
const box = (name, size, color, position) => mesh(coffee, name, new T.BoxGeometry(...size), material(color), ...position)
box('table', [3.8, .3, 1.8], '#c2855b', [-1.1, -.7, 0])
box('table-trim', [3.8, .1, 1.85], '#f4c38c', [-1.1, -.52, 0])
box('leg-left', [.22, 1.85, .3], '#905839', [-2.6, -1.72, 0])
box('leg-right', [.22, 1.85, .3], '#905839', [.45, -1.72, 0])
box('floor', [7, .2, 3], '#59506b', [0, -2.8, 0])
const pot = new T.Group(); pot.name = 'pot'; pot.position.set(-1.65, .18, 0); coffee.add(pot)
mesh(pot, 'glass', new T.CylinderGeometry(.48, .58, 1.25, 40), new T.MeshStandardMaterial({ color: '#b8e9e2', transparent: true, opacity: .28, roughness: .2, depthWrite: false }))
mesh(pot, 'coffee-liquid', new T.CylinderGeometry(.48, .53, .8, 40), material('#62331f'), 0, -.19)
mesh(pot, 'lid', new T.CylinderGeometry(.55, .55, .14, 40), material('#f9b742'), 0, .68)
mesh(pot, 'knob', new T.SphereGeometry(.13, 20, 16), material('#3b2b42'), 0, .83)
mesh(pot, 'handle', new T.TorusGeometry(.36, .09, 12, 40), material('#f9b742'), -.63, .05)
const spout = mesh(pot, 'spout', new T.ConeGeometry(.16, .38, 20), material('#b8e9e2'), .49, .44); spout.rotation.z = -.9
const paw = new T.Sprite(new T.SpriteMaterial()); paw.name = 'paw'; paw.position.set(-2.45, -.1, 1); paw.scale.set(1.1, 1.1, 1); coffee.add(paw)
for (let i = 0; i < 8; i++) {
  const ball = new T.Group(); ball.name = `yarn-${i}`; yarn.add(ball)
  const color = palette[i % 3]
  mesh(ball, 'ball', new T.SphereGeometry(.37, 24, 20), material(color))
  for (let j = 0; j < 6; j++) {
    const thread = mesh(ball, 'thread', new T.TorusGeometry(.37, .018, 6, 40), material('#fff1cc'))
    thread.rotation.set(j * .55, j * .83, j * .4)
  }
  for (let side = 0; side < 2; side++) {
    const half = new T.Group(); half.name = `half-${i}-${side}`; yarn.add(half)
    mesh(half, 'cut-yarn', new T.SphereGeometry(.37, 24, 16, 0, Math.PI * 2, side * Math.PI / 2, Math.PI / 2), material(color))
    const face = mesh(half, 'cut-face', new T.CircleGeometry(.37, 32), material('#fff1cc')); face.rotation.x = side ? Math.PI / 2 : -Math.PI / 2
  }
}
for (let i = 0; i < 3; i++) {
  const hazard = new T.Group(); hazard.name = `hazard-${i}`; yarn.add(hazard)
  mesh(hazard, 'spiky-ball', new T.SphereGeometry(.33, 20, 16), material('#f4476b'))
  for (let j = 0; j < 8; j++) {
    const angle = j / 8 * Math.PI * 2
    const spike = mesh(hazard, 'spike', new T.ConeGeometry(.11, .25, 8), material('#ffe4b5'), Math.sin(angle) * .39, Math.cos(angle) * .39)
    spike.rotation.z = -angle
  }
  const x = new T.Group(); hazard.add(x)
  for (const angle of [-.75, .75]) { const bar = mesh(x, 'danger-cross', new T.BoxGeometry(.1, .38, .05), material('#332139'), 0, 0, .34); bar.rotation.z = angle }
}
scene.updateMatrixWorld(true)
writeFileSync(`${output}cat-games.json`, JSON.stringify(scene.toJSON()))
