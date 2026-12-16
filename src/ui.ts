import { cloudPanel, setupClouds } from './clouds'
import './style.css'
import {
  createElement,
  Volume2,
  VolumeX,
  Camera,
  Maximize,
  SlidersHorizontal,
  Footprints,
  Feather,
  Rocket,
  Clapperboard,
  Mountain,
  Keyboard,
  ChevronDown,
  Sun,
  CloudRain,
  Cloud,
  Leaf,
  X,
  Shuffle,
  MapPin,
  Snowflake,
  Moon,
  Pause,
  Play,
  Download,
  type IconNode,
} from 'lucide'
export const $ = (s: string) => document.getElementById(s) as HTMLInputElement
const icon = (i: IconNode) => createElement(i).outerHTML
const btn = (id: string, name: string, i: IconNode) =>
  `<button class="glass" id="${id}" title="${name}" aria-label="${name}">${icon(i)}</button>`
export const modes = ['Walk', 'Fly', 'Cinematic', 'Miniature', 'Soar'],
  places = [
    'Stillwater Lake',
    'Silver Falls',
    'Birch Hollow',
    'Wildflower Vale',
    'High Ridge',
    'Reed Marsh',
  ],
  weather = ['Clear', 'Overcast', 'Rain', 'Storm', 'Dynamic'],
  seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
const select = (id: string, label: string, options: string[]) =>
  `<label>${label}<select id=${id}>${options.map((o) => '<option>' + o + '</option>').join('')}</select></label>`
const slider = (
  id: string,
  label: string,
  max: number,
  value: number,
  min = 0,
  step = 1,
) =>
  `<label>${label}<input type=range min=${min} max=${max} step=${step} value=${value} id=${id}></label>`
const title = (s: string) =>
  `<div class=row><h2>${s}</h2><button class=close aria-label="Close">${icon(X)}</button></div>`
export function setup() {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id=hud>
 <header><div class=logo><svg viewBox="0 0 38 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M5 46Q20 21 28 6M14 31Q1 27 9 13Q16 21 14 31M21 19Q14 12 25 2L28 1Q31 15 21 19M18 25Q26 15 37 17Q32 28 18 25M11 36Q19 28 30 31Q21 41 11 36"/><path d="M9 18L13 31M21 23L32 19M14 35L25 33"/></svg>Birch</div>
 <div class=row>${btn('audio', 'Sound', VolumeX)}${btn('photo', 'Photography', Camera)}${btn('full', 'Full screen', Maximize)}${btn('settings', 'Environment', SlidersHorizontal)}</div></header>
 <div class=compass><span id=heading>N</span></div>
 <footer><div><button id=spot title="Travel to location"><span id=location>Stillwater Lake</span>${icon(ChevronDown)}</button>
 <div class=conditions id=conditions></div></div>
 <nav>${modes.map((m, i) => `<button id=m${i} aria-label="${m}" title="${m} (${i + 1})">${icon([Footprints, Feather, Clapperboard, Mountain, Rocket][i])}<span>${m}</span></button>`).join('')}</nav>
 <button id=help>${icon(Keyboard)}<span>Controls</span></button></footer>
 <div id=stick><b></b></div>
 <div id=flight hidden><span id=telemetry></span><div id=thrusters><button id=rise aria-label="Climb">↑</button><button id=boost>Boost</button><button id=dive aria-label="Dive">↓</button></div></div>
 <aside hidden id=panel>${title('Environment')}
 <div class=row><label for=time>Time of day</label><button id=cycle></button></div><input aria-label="Time of day" id=time type=range min=0 max=23.99 step=.01 value=17.25>
 ${select('weather', 'Weather', weather)}${select('season', 'Season', seasons)}${slider('wind', 'Wind intensity', 100, 47)}
 ${cloudPanel}
 <div class=row><label>World seed <input type=number id=seed value=418></label><button id=apply>Go</button><button id=random aria-label="New world">${icon(Shuffle)}</button></div>
 ${select('mode', 'Exploration', modes)}${slider('speed', 'Speed', 40, 10, 1)}${slider('volume', 'Sound volume', 100, 0)}
 ${select('quality', 'Graphics', ['Low', 'Adaptive', 'High'])}${slider('range', 'View distance', 1500, 1100, 500, 100)}
 <button class=wide id=screen>Toggle full screen</button></aside>
 <aside hidden id=places>${title('Travel to')}${places.map((p, i) => `<button class=wide id=p${i}>${icon(MapPin)}${p}</button>`).join('')}</aside>
 <aside hidden id=guide>${title('Controls')}<p>Drag to look around. Use WASD or arrow keys to move, or drag the touch stick. Fly in the direction you face. Choose Soar (5) to launch. Hold Shift to boost forward, drag to steer and release movement controls to hover. To fly through clouds, choose Sea of clouds under Environment → Clouds and climb to about 230 m at default altitude.</p><p>Q / E &nbsp; Descend / ascend<br>Shift &nbsp; Move faster<br>Scroll &nbsp; Change speed<br>1 – 5 &nbsp; Change mode<br>Space &nbsp; Freeze or resume<br>H &nbsp; Hide or show interface<br>P &nbsp; Save photograph<br>Esc &nbsp; Close or restore interface</p><p>Select the location name to travel.</p></aside>
 <aside hidden id=studio>${title('Photography')}<p>Drag to compose. Press P to save a high-resolution PNG with no interface. Tap twice or press H to bring the interface back.</p><button class=wide id=freeze></button><button class=wide id=hide>Hide interface</button><button class="solid wide" id=save>${icon(Download)} Save photograph</button></aside>
 </div><div id=load>Birch<small>Growing the wilderness</small></div>`,
  )
  setupClouds()
  $('season').value = 'Summer'
  $('quality').value = 'Adaptive'
  for (let [a, b] of [
    ['settings', 'panel'],
    ['spot', 'places'],
    ['help', 'guide'],
    ['photo', 'studio'],
  ])
    $(a).onclick = () => {
      let h = $(b).hidden
      close()
      $(b).hidden = !h
    }
  document
    .querySelectorAll<HTMLButtonElement>('.close')
    .forEach((b) => (b.onclick = close))
  $('screen').onclick = $('full').onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
  $('hide').onclick = () => toggle()
}
export function close() {
  document.querySelectorAll('aside').forEach((a) => (a.hidden = true))
}
export function toggle() {
  close()
  $('hud').hidden = !$('hud').hidden
}
export function sound() {
  $('audio').innerHTML = icon(+$('volume').value ? Volume2 : VolumeX)
}
export function timeLabel(h: number) {
  return [Math.floor(h), Math.floor(h * 60) % 60]
    .map((a) => String(a).padStart(2, '0'))
    .join(':')
}
let last = ''
export function status(
  hour: number,
  yaw: number,
  cycle: boolean,
  frozen: boolean,
  weatherName: string,
) {
  const direction = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][
    ((Math.round((-yaw * 4) / Math.PI) % 8) + 8) % 8
  ]
  let time = timeLabel(hour),
    key = [
      time,
      direction,
      cycle,
      frozen,
      weatherName,
      $('season').value,
    ].join()
  if (last === key) return
  last = key
  $('heading').textContent = direction
  $('conditions').innerHTML =
    icon(
      hour >= 18 || hour < 6
        ? Moon
        : weatherName === 'Clear'
          ? Sun
          : weatherName === 'Overcast'
            ? Cloud
            : CloudRain,
    ) +
    time +
    '<i></i>' +
    weatherName +
    '<i></i>' +
    icon($('season').value === 'Winter' ? Snowflake : Leaf) +
    $('season').value
  $('cycle').innerHTML = icon(cycle ? Pause : Play) + time
  $('freeze').textContent = frozen ? 'Resume simulation' : 'Freeze simulation'
}
