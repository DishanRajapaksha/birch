import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  await p.route('**/flight-test', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }),
  )
  await p.goto(
    new URL('/flight-test', process.env.URL || 'http://localhost:5173').href,
  )
  await p.evaluate(async () => {
    const { setup } = await import('/src/ui.ts')
    const { Navigator } = await import('/src/navigation.ts')
    const { cloudOptions } = await import('/src/clouds.ts')
    const { PerspectiveCamera } =
      await import('/node_modules/three/build/three.module.js')
    setup()
    const cam = new PerspectiveCamera(58)
    cam.position.y = 3.3
    cam.rotation.order = 'YXZ'
    const nav = new Navigator(cam, document.querySelector('canvas'))
    window.step = () => {
      for (let i = 0; i < 60; i++)
        nav.move(1 / 60, { height: () => 0, channel: () => 1000 }, false)
      return {
        y: cam.position.y,
        z: cam.position.z,
        speed: nav.velocity.length(),
        fov: cam.fov,
      }
    }
    window.options = () => cloudOptions('Storm', 1, 0)
  })
  await p.locator('#m4').tap()
  await p.waitForSelector('#flight:not([hidden])', { state: 'attached' })
  const launch = await p.evaluate(() => step())

  assert.ok(launch.y > 15)
  await p.keyboard.down('Shift')
  const fast = await p.evaluate(() => step())
  assert.ok(fast.z < -90 && fast.fov > 80)
  await p.keyboard.up('Shift')
  await p.keyboard.down('q')
  assert.ok((await p.evaluate(() => step())).y < fast.y)
  await p.keyboard.up('q')
  await p.locator('#m1').tap()
  assert.equal((await p.evaluate(() => step())).fov, 58)
  await p.locator('#settings').tap()
  await p.locator('#clouds summary').tap()
  assert.equal((await p.evaluate(() => options())).cloud, 'supercell')
  await p.selectOption('#family', 'cirrus')
  await p.uncheck('#autoCover')
  await p.locator('#shuffleCloud').tap()
  const options = await p.evaluate(() => window.options())
  assert.equal(options.cloud, 'cirrus')
  assert.notEqual(options.seed, 18)
  await p.locator('#resetCloud').tap()
  assert.equal((await p.evaluate(() => window.options())).seed, 18)
  console.log('Launch, boost, dive, mode switching and cloud controls passed.')
} finally {
  await browser.close()
}
