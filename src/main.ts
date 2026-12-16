import { Understory } from './understory'
import * as T from 'three'
import { world } from './world'
import { Landscape } from './streaming'
import { lake, reflect, stream } from './water'
import { light, U, sky, cloudLayer } from './atmosphere'
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, innerWidth / innerHeight, 0.11, 3100),
  renderer = new T.WebGLRenderer({ antialias: false })
document.body.append(renderer.domElement)
renderer.setSize(innerWidth, innerHeight)
camera.rotation.order = 'YXZ'
camera.position.set(0, 6.3, 15)
camera.rotation.x = -0.066
let w = world(418),
  ground = new Landscape(),
  river = stream(w)
scene.add(sky, cloudLayer, lake, ground.root, river)
import { $, setup, places, status, seasons } from './ui'
import { Navigator } from './navigation'
setup()
import { soundscape } from './audio'
import { motes } from './weather'
import { Fauna } from './wildlife'
const groundcover = new Understory()
scene.add(groundcover.root)
const audio = soundscape(),
  particles = motes(),
  fauna = new Fauna(),
  ambient = new T.HemisphereLight(0xfff3de, 0x807658, 2),
  sunlight = new T.DirectionalLight(0xffdfb0, 1.6)
fauna.reset(w)
scene.add(particles, fauna.mesh, ambient, sunlight)
const nav = new Navigator(camera, renderer.domElement)
nav.travel(w, 0)
places.forEach((_, i) => ($('p' + i).onclick = () => nav.travel(w, i)))
let t = 0,
  prev = performance.now(),
  frame = 0,
  hour = 17.25,
  cover = 0,
  rain = 0,
  frozen = false,
  cycle = true,
  scale = 1,
  ready = false
function regenerate() {
  let seed = Math.trunc(+$('seed').value) | 0
  $('seed').value = String(seed)
  w = world(seed)
  scene.remove(river)
  river.geometry.dispose()
  river.material.dispose()
  river = stream(w)
  scene.add(river)
  fauna.reset(w)
  nav.travel(w, 0)
  ready = false
  $('load').style.opacity = '1'
}
$('apply').onclick = regenerate
$('random').onclick = () => {
  $('seed').value = String(Math.floor(Math.random() * 999999))
  regenerate()
}
$('time').oninput = () => {
  hour = +$('time').value
  cycle = false
}
$('cycle').onclick = () => (cycle = !cycle)
$('freeze').onclick = () => (frozen = !frozen)
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(scale)
  renderer.setSize(innerWidth, innerHeight)
}
addEventListener('resize', resize)
$('quality').onchange = () => {
  scale =
    $('quality').value === 'High'
      ? Math.min(devicePixelRatio, 1.6)
      : $('quality').value === 'Low'
        ? 0.63
        : 1
  resize()
}
$('save').onclick = () => {
  let s = Math.min(
    4096 / innerWidth,
    3072 / innerHeight,
    Math.max(2, 3000 / innerWidth),
  )
  renderer.setPixelRatio(s)
  groundcover.root.visible = fauna.mesh.visible = particles.visible = false
  reflect(renderer, scene, camera, 1536)
  fauna.mesh.visible = particles.visible = true
  groundcover.update(w, camera.position)
  renderer.render(scene, camera)
  renderer.domElement.toBlob((blob) => {
    if (!blob) return
    let a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'Birch-' + w.seed + '.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  })
  resize()
}
function loop(now: number) {
  let dt = Math.min(0.12, (now - prev) * 0.001)
  prev = now
  let range = +$('range').value
  U.range.value = range
  ground.update(camera.position, w.seed, range)
  if (!ready) {
    if (ground.chunks.size < Math.min(224, ground.wanted.size)) {
      requestAnimationFrame(loop)
      return
    }
    ready = true
    $('load').style.opacity = '0'
  }
  nav.move(dt, w, frozen)
  let weather = $('weather').value
  if (weather === 'Dynamic')
    weather = ['Clear', 'Overcast', 'Rain', 'Storm', 'Rain', 'Clear'][
      Math.floor(t / 66) % 6
    ]
  if (!frozen) {
    t += dt
    if (cycle) {
      hour = (hour + dt / 180) % 24
      $('time').value = String(hour)
    }
    cover +=
      ((weather === 'Clear' ? 0 : weather === 'Rain' ? 0.82 : 1) - cover) *
      dt *
      0.52
    rain +=
      ((weather === 'Rain' ? 0.47 : weather === 'Storm' ? 1 : 0) - rain) *
      dt *
      0.46
  }
  status(hour, camera.rotation.y, cycle, frozen, weather)
  light(
    hour,
    t,
    cover,
    rain,
    +$('wind').value / 100,
    seasons.indexOf($('season').value),
    weather,
    camera.rotation.y,
    camera.position,
  )
  let bolt = !frozen && rain > 0.77 && Math.random() < dt * 0.088
  if (!frozen) U.flash.value = bolt ? 0.62 : U.flash.value * Math.exp(-dt * 11)
  particles.material.uniforms.fallsX.value = w.channel(-291)
  ambient.intensity = 0.35 + U.day.value * 1.74
  sunlight.position.copy(U.sun.value)
  sunlight.intensity = U.day.value * 1.7
  fauna.tick(w, camera.position, t, frozen ? 0 : dt)
  groundcover.update(w, camera.position)
  audio(
    w,
    camera.position,
    camera.rotation.y,
    U.day.value,
    rain,
    U.wind.value.length(),
    nav.mode === 0 && nav.velocity.length() > 0.3,
    bolt,
  )
  frame++
  if (
    frame === 1 ||
    frame % (scale < 0.8 ? 4 : 2) === 0 ||
    (nav.velocity.length() > 1 && scale > 0.8)
  ) {
    groundcover.root.visible = fauna.mesh.visible = particles.visible = false
    reflect(renderer, scene, camera, scale < 0.8 ? 320 : 768)
    fauna.mesh.visible = particles.visible = true
    groundcover.update(w, camera.position)
  }
  renderer.render(scene, camera)
  if ((frame % 30 === 0 || frame === 5) && $('quality').value === 'Adaptive') {
    let next = T.MathUtils.clamp(
      scale + (dt > 0.11 ? -0.32 : dt > 0.034 ? -0.09 : dt < 0.019 ? 0.04 : 0),
      0.61,
      1,
    )
    if (next !== scale) {
      scale = next
      resize()
    }
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
