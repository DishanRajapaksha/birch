import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { clouds } from './public/cloud-lab/library.mjs'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage()
  p.on('pageerror', console.error)
  await p.goto(
    new URL('licenses.txt', process.env.URL || 'http://localhost:5173').href,
  )
  for (const cloud of Object.keys(clouds)) {
    const coverage = await p.evaluate(
      (cloud) =>
        new Promise((resolve, reject) => {
          const w = (window.w ??= new Worker('cloud-lab/worker.mjs', {
            type: 'module',
          }))
          w.onerror = (e) => reject(Error(e.message))
          const timer = setTimeout(() => reject(Error('timeout')), 60000)
          w.onmessage = ({ data }) => {
            clearTimeout(timer)
            const ctx = new OffscreenCanvas(data.width, data.height).getContext(
              '2d',
            )
            ctx.drawImage(data, 0, 0)
            const pixels = ctx.getImageData(
              0,
              0,
              data.width,
              data.height / 2,
            ).data
            let count = 0
            for (let i = 3; i < pixels.length; i += 4)
              if (pixels[i] > 80) count++
            resolve(count / ((data.width * data.height) / 2))
            data.close()
          }
          w.postMessage({
            cloud,
            time: 1,
            cover: 0,
            bearing: 150,
            elevation: 30,
            lighting: 'alpine',
            rays: 0,
          })
        }),
      cloud,
    )
    console.log(cloud, coverage)
    assert.ok(coverage > 0.0001)
  }
} finally {
  await b.close()
}
