import { $, sound } from './ui'
import type { Vector3 } from 'three'
import type { World } from './world'
export function soundscape() {
  let ctx: AudioContext,
    main: GainNode,
    b: AudioBuffer,
    wind: GainNode,
    rain: GainNode,
    water: GainNode,
    pan: StereoPannerNode
  let call = 0,
    step = 0
  function noise(freq: number, dest: AudioNode, duration = 0) {
    let s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain()
    s.buffer = b
    s.loop = true
    f.type = 'lowpass'
    f.frequency.value = freq
    g.gain.value = 0
    s.connect(f).connect(g).connect(dest)
    s.start(0, Math.random() * 5)
    if (duration) s.stop(ctx.currentTime + duration)
    return g
  }
  function init() {
    if (!ctx) {
      ctx = new AudioContext()
      main = ctx.createGain()
      main.connect(ctx.destination)
      b = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate)
      let data = b.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      pan = ctx.createStereoPanner()
      pan.connect(main)
      wind = noise(410, main)
      rain = noise(5500, main)
      water = noise(1380, pan)
    }
    ctx.resume()
    main.gain.setTargetAtTime(+$('volume').value / 100, ctx.currentTime, 0.12)
    sound()
  }
  $('audio').onclick = () => {
    $('volume').value = +$('volume').value ? '0' : '55'
    init()
  }
  $('volume').oninput = init
  function burst(f: number, d: number, v: number) {
    let a = noise(f, main, d).gain,
      t = ctx.currentTime
    a.linearRampToValueAtTime(v, t + d * 0.09)
    a.exponentialRampToValueAtTime(0.0001, t + d)
  }
  function chirp(freq: number, delay: number, p: number, d: number) {
    let t = ctx.currentTime + delay,
      o = ctx.createOscillator(),
      g = ctx.createGain(),
      s = ctx.createStereoPanner()
    s.pan.value = p
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(
      freq * (1.05 + Math.random() * 0.31),
      t + d * 0.4,
    )
    o.frequency.exponentialRampToValueAtTime(freq * 0.91, t + d)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.037, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.00001, t + d)
    o.connect(g).connect(s).connect(main)
    o.start(t)
    o.stop(t + d)
  }
  return (
    w: World,
    p: Vector3,
    yaw: number,
    day: number,
    wet: number,
    breeze: number,
    walking: boolean,
    thunder: boolean,
  ) => {
    if (!ctx || !+$('volume').value) return
    let t = ctx.currentTime,
      dx = w.channel(-292) - p.x,
      dz = -292 - p.z,
      d = Math.hypot(dx, dz, p.y),
      h = w.height(p.x, p.z)
    pan.pan.setTargetAtTime(
      (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d + 1),
      t,
      0.2,
    )
    wind.gain.setTargetAtTime(
      0.034 + breeze * (0.135 + 0.036 * Math.sin(t)),
      t,
      0.35,
    )
    rain.gain.setTargetAtTime(0.19 * wet, t, 0.28)
    water.gain.setTargetAtTime(
      0.51 * Math.exp(-d / 63) + 0.084 * Math.exp(-Math.abs(p.y) / 7),
      t,
      0.38,
    )
    if (thunder) setTimeout(() => burst(110, 4, 2), 900)
    if (walking && step < t) {
      burst(h < 0.3 ? 3100 : h > 99 ? 800 : 1480, 0.24, 0.21)
      step = t + 0.43
    }
    if (t > call && wet < 0.63) {
      let p = Math.random() * 2 - 1,
        f =
          day > 0.5
            ? 1670 + Math.random() * 1620
            : Math.random() < 0.57
              ? 4100
              : 375
      for (let j = 0; j < (f < 500 ? 2 : 4); j++)
        chirp(
          f * (1 + Math.random() * 0.13),
          j * (f < 500 ? 0.53 : 0.166),
          p,
          f < 500 ? 0.42 : 0.14,
        )
      call = t + 2 + Math.random() * 9
    }
  }
}
