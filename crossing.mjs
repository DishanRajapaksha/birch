import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage()
  await p.goto(
    new URL('licenses.txt', process.env.URL || 'http://localhost:5173').href,
  )
  const samples = []
  for (const observer of [
    [0, 0, 0],
    [0, 230, 0],
    [0, 620, 0],
    [0, 230, -650],
    [0, 230, -1300],
    [0, 230, -2000],
  ]) {
    const cloud = observer[2] === 0 ? 'sea' : 'cumulus'
    const result = await p.evaluate(
      ({ observer, cloud }) =>
        new Promise((resolve, reject) => {
          const w = (window.w ??= new Worker('cloud-lab/worker.mjs', {
            type: 'module',
          }))
          w.onerror = (e) => reject(Error(e.message))
          const timeout = setTimeout(() => reject(Error('timeout')), 60000)
          w.onmessage = ({ data }) => {
            clearTimeout(timeout)
            const n = data.width
            const ctx = new OffscreenCanvas(n, n).getContext('2d')
            ctx.drawImage(data, 0, 0)
            const pixels = ctx.getImageData(0, 0, n, n).data
            let above = 0,
              below = 0,
              near = 0
            for (let i = 0; i < (n * n) / 2; i++)
              if (pixels[i * 4 + 3] > 100) {
                if (i < (n * n) / 4) above++
                else below++
                // The lower half stores log2(1 + metres) / 12. Count hits within 100 m.
                if (pixels[2 * n * n + i * 4] < (255 * Math.log2(101)) / 12)
                  near++
              }
            resolve({ above, below, near })
            data.close()
          }
          w.postMessage({
            cloud,
            observer,
            cover: 0,
            time: 0,
            lighting: 'alpine',
            bearing: 150,
            elevation: 35,
            rays: 0,
          })
        }),
      { observer, cloud },
    )
    samples.push(result)
    console.log(cloud, observer, result)
  }
  const [ground, inside, high, before, core, after] = samples
  assert.ok(ground.above > 0 && ground.below === 0)
  assert.ok(inside.near > 1000 && inside.above > 0 && inside.below > 0)
  assert.ok(high.above === 0 && high.below > 0)
  assert.ok(before.near === 0 && core.near > 1000 && after.near === 0)
} finally {
  await b.close()
}
