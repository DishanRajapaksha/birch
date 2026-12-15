import { destination } from './world'
import * as T from 'three'
import { type World } from './world'
import { $, toggle, close, modes, places } from './ui'
export class Navigator {
  keys = new Set<string>()
  mode = 1
  velocity = new T.Vector3()
  stick = new T.Vector2()
  start = new T.Vector3()
  elapsed = 0
  constructor(
    public cam: T.PerspectiveCamera,
    public canvas: HTMLCanvasElement,
  ) {
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        close()
        $('hud').hidden = false
        ;(document.activeElement as HTMLElement)?.blur()
      }
      if (/INPUT|SELECT/.test((e.target as HTMLElement).tagName)) return
      this.keys.add(e.code)
      if (e.repeat) return
      if (e.code === 'KeyH') toggle()
      if (+e.key >= 1 && +e.key <= 4) this.change(+e.key - 1)
      if (e.code === 'Space') {
        e.preventDefault()
        $('freeze').click()
      }
      if (e.code === 'KeyP') $('save').click()
    })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', () => this.keys.clear())
    let x = 0,
      y = 0,
      last = 0
    canvas.onpointerdown = (e) => {
      close()
      canvas.setPointerCapture(e.pointerId)
      x = e.clientX
      y = e.clientY
      if ($('hud').hidden && performance.now() - last < 340) toggle()
      last = performance.now()
    }
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return
      cam.rotation.y -= (e.clientX - x) * 0.004
      cam.rotation.x = T.MathUtils.clamp(
        cam.rotation.x - (e.clientY - y) * 0.004,
        -1.53,
        1.53,
      )
      x = e.clientX
      y = e.clientY
    }
    canvas.onwheel = (e) =>
      ($('speed').value = String(+$('speed').value - Math.sign(e.deltaY) * 2))
    const stick = $('stick')
    stick.onpointerdown = (e) => stick.setPointerCapture(e.pointerId)
    stick.onpointermove = (e) => {
      if (!stick.hasPointerCapture(e.pointerId)) return
      let b = stick.getBoundingClientRect()
      this.stick
        .set((e.clientX - b.left - 39) / 32, (e.clientY - b.top - 39) / 32)
        .clampLength(0, 1)
      ;(stick.children[0] as HTMLElement).style.transform =
        'translate(' + this.stick.x * 27 + 'px,' + this.stick.y * 27 + 'px)'
    }
    stick.onlostpointercapture = () => {
      this.stick.set(0, 0)
      ;(stick.children[0] as HTMLElement).style.transform = ''
    }
    modes.forEach(
      (_, i) =>
        ($('m' + i).onclick = () => {
          this.change(i)
          close()
        }),
    )
    $('mode').onchange = () => this.change(modes.indexOf($('mode').value))
  }
  change(i: number) {
    this.mode = i
    $('mode').value = modes[i]
    modes.forEach((_, j) => $('m' + j).classList.toggle('active', i === j))
    if (i === 3) {
      this.cam.position.y = Math.max(255, this.cam.position.y)
      this.cam.rotation.x = -1.16
    } else if (this.cam.rotation.x < -0.88) this.cam.rotation.x = -0.12
    this.start.copy(this.cam.position)
    this.elapsed = 0
    this.velocity.set(0, 0, 0)
  }
  travel(w: World, i: number) {
    let [x, z] = destination(w, i)
    this.cam.position.set(
      x,
      Math.max(0, w.height(x, z)) +
        (i === 0 ? 3.3 : i === 4 ? 61 : i === 1 ? 12 : 2.3),
      z,
    )
    this.cam.rotation.set(
      i === 1 ? 0.19 : i === 4 ? -0.415 : -0.066,
      i === 4 ? Math.atan2(x, z + 100) : i === 1 ? 0.023 : 0,
      0,
      'YXZ',
    )
    this.change(1)
    $('location').textContent = places[i]
    close()
  }
  move(dt: number, w: World, frozen: boolean) {
    let cam = this.cam,
      p = cam.position,
      k = (...s: string[]) => +s.some((v) => this.keys.has(v))
    let speed = +$('speed').value * (k('ShiftLeft', 'ShiftRight') ? 3 : 1)
    let v = new T.Vector3(
      k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x,
      0,
      k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.stick.y,
    )
    if (this.mode === 1) v.applyQuaternion(cam.quaternion)
    else v.applyAxisAngle(new T.Vector3(0, 1, 0), cam.rotation.y)
    v.y += k('KeyE') - k('KeyQ')
    if (this.mode === 2 && !frozen) {
      this.elapsed += dt * speed * 0.1
      let a = this.elapsed * 0.043
      p.x = this.start.x + 125 * Math.sin(a)
      p.z = this.start.z + 122 * (Math.cos(a) - 1)
      cam.lookAt(this.start.x, 6, this.start.z - 122)
      p.y = T.MathUtils.lerp(
        p.y,
        Math.max(0, w.height(p.x, p.z)) + 34 + 16 * Math.sin(a * 3),
        dt * 0.8,
      )
    } else {
      this.velocity.lerp(
        v.clampLength(0, 1).multiplyScalar(speed * [0.29, 1, 1, 4][this.mode]),
        1 - Math.exp(-dt * 7),
      )
      p.addScaledVector(this.velocity, dt)
    }
    let h = w.height(p.x, p.z)
    if (p.z < -162 && p.z > -720 && Math.abs(p.x - w.channel(p.z)) < 11)
      h = Math.max(h, w.river(p.z))
    p.y =
      this.mode === 0 ? Math.max(0, h) + 1.72 : Math.max(h + 1.45, 0.82, p.y)
    p.y = Math.min(p.y, 1350)
  }
}
