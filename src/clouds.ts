const families = {
  auto: 'Auto',
  cumulus: 'Cumulus',
  cumulonimbus: 'Cumulonimbus',
  cirrus: 'Cirrus',
  lenticular: 'Lenticular',
  mammatus: 'Mammatus',
  stratocumulus: 'Stratocumulus',
  supercell: 'Supercell',
  sea: 'Sea of clouds',
}
const controls = {
  coverage: ['Coverage', 0, 100, 45, '%'],
  density: ['Density', 10, 200, 100, '%'],
  altitude: ['Altitude', 30, 250, 100, '%'],
  scale: ['Scale', 50, 180, 100, '%'],
  direction: ['Wind direction', 0, 360, 90, '°'],
  shear: ['Shape shear', 0, 150, 36, '%'],
  erosion: ['Erosion', 0, 200, 100, '%'],
  sunlight: ['Sunlight', 0, 200, 100, '%'],
  scattering: ['Scattering', 0, 200, 100, '%'],
  rays: ['God rays', 0, 200, 35, '%'],
} as const
const input = (id: string) => document.getElementById(id) as HTMLInputElement
let seed = 18
export const cloudPanel = `<details id="clouds"><summary>Clouds <span id="cloudName">Auto</span></summary>
<label>Formation<select id="family">${Object.entries(families)
  .map(([id, name]) => `<option value="${id}">${name}</option>`)
  .join('')}</select></label>
<label>Weather controls coverage<input type="checkbox" id="autoCover" checked></label>
${Object.entries(controls)
  .map(
    ([id, [label, min, max, value]]) =>
      `<label>${label}<output id="${id}Value" for="${id}"></output><input id="${id}" type="range" min="${min}" max="${max}" value="${value}"></label>`,
  )
  .join('')}
<div class="row"><button id="shuffleCloud">New formation</button><button id="resetCloud">Reset clouds</button></div></details>`
export function setupClouds() {
  for (const [id, config] of Object.entries(controls)) {
    const update = () => {
      input(id + 'Value').value = input(id).value + config[4]
    }
    input(id).oninput = update
    update()
  }
  const sync = () => {
    input('coverage').disabled = input('autoCover').checked
  }
  input('autoCover').onchange = sync
  sync()
  input('shuffleCloud').onclick = () => {
    seed = (seed + 7919) >>> 0
  }
  input('resetCloud').onclick = () => {
    seed = 18
    input('family').value = 'auto'
    input('autoCover').checked = true
    sync()
    for (const id of Object.keys(controls)) {
      input(id).value = input(id).defaultValue
      input(id).dispatchEvent(new Event('input'))
    }
  }
}
export function cloudOptions(weather: string, cover: number, heading: number) {
  const auto = input('family').value === 'auto'
  const cloud = (
    auto
      ? weather === 'Storm'
        ? 'supercell'
        : weather === 'Rain'
          ? 'cumulonimbus'
          : weather === 'Overcast'
            ? 'sea'
            : 'stratocumulus'
      : input('family').value
  ) as keyof typeof families
  input('cloudName').textContent = (auto ? 'Auto · ' : '') + families[cloud]
  if (input('autoCover').checked) {
    input('coverage').value = String(Math.round(35 + cover * 55))
    input('coverageValue').value = input('coverage').value + '%'
  }
  const value = (key: keyof typeof controls) => +input(key).value / 100
  return {
    cloud,
    seed,
    heading,
    coverage: input('autoCover').checked
      ? 0.35 + cover * 0.55
      : value('coverage'),
    density: value('density'),
    altitude: value('altitude'),
    scale: value('scale'),
    direction: (+input('direction').value * Math.PI) / 180,
    shear: value('shear'),
    erosion: value('erosion'),
    sunlight: value('sunlight'),
    scattering: value('scattering'),
    rays: value('rays'),
  }
}
