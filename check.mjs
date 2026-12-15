import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  let p = await b.newPage({ viewport: { width: 900, height: 560 } })
  let errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 480))
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  await p.goto(process.env.URL || 'http://localhost:5173')
  await p.waitForSelector('#load[style*="opacity: 0"]', { timeout: 45000 })
  let snap = async (n) => {
    await p.screenshot({ path: '/tmp/' + n + '.jpg', timeout: 60000 })
    console.log(n)
  }
  await snap('lake')
  await p.setViewportSize({ width: 640, height: 420 })
  await p.evaluate(() => {
    let $ = (id) => document.getElementById(id)
    $('audio').click()
    $('audio').click()
    for (let i = 0; i < 4; i++) {
      $('m' + i).click()
      if (!$('m' + i).classList.contains('active')) throw Error('mode')
    }
    $('p1').click()
    $('quality').value = 'Low'
    $('quality').onchange()
    $('time').value = 12
    $('time').oninput()
  })
  await p.waitForTimeout(3500)
  await snap('falls')
  await p.evaluate(() => {
    document.getElementById('p2').click()
    let t = document.getElementById('time')
    t.value = 21
    t.oninput()
  })
  await p.waitForTimeout(3000)
  await snap('forest')
  await p.evaluate(() => {
    document.getElementById('p3').click()
    let t = document.getElementById('time')
    t.value = 8
    t.oninput()
    document.getElementById('weather').value = 'Rain'
  })
  await p.keyboard.down('w')
  console.log(
    'ms/frame',
    await p.evaluate(async () => {
      let start = performance.now()
      for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame)
      return (performance.now() - start) / 10
    }),
  )
  await p.keyboard.up('w')
  await snap('meadow')
  await p.evaluate(() => {
    let $ = (id) => document.getElementById(id)
    $('settings').click()
    if ($('panel').hidden) throw Error('Panel')
    for (let id of ['wind', 'speed', 'range']) $(id).value = $(id).min
    $('season').value = 'Winter'
    $('weather').value = 'Storm'
    $('p4').click()
    $('freeze').click()
    $('hide').click()
    if (!$('hud').hidden) throw Error('Photo mode')
  })
  await p.waitForTimeout(2000)
  await snap('ridge')
  await p.keyboard.press('Escape')
  await p.setViewportSize({ width: 390, height: 740 })
  await p.evaluate(() => {
    let $ = (id) => document.getElementById(id)
    $('freeze').click()
    $('p5').click()
    $('season').value = 'Autumn'
    $('settings').click()
  })
  await snap('phone')
  await p.evaluate(() => {
    document.getElementById('random').click()
  })
  await p.waitForSelector('#load[style*="opacity: 0"]', { timeout: 60000 })
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
