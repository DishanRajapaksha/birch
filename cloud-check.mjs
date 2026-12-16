import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const base = process.env.URL || 'http://localhost:5173/'
  await page.goto(new URL('licenses.txt', base).href)
  const coverage = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const worker = new Worker('cloud-lab/worker.mjs', { type: 'module' })
        setTimeout(() => reject(Error('Cloud worker timed out')), 60000)
        worker.onerror = (e) => reject(Error(e.message))
        worker.onmessage = ({ data }) => {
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
            if (pixels[i] > 128) count++
          resolve(count / ((data.width * data.height) / 2))
          data.close()
          worker.terminate()
        }
        worker.postMessage({
          time: 0,
          cover: 0,
          bearing: 150,
          elevation: 30,
          lighting: 'alpine',
        })
      }),
  )
  assert.ok(
    coverage > 0.05 && coverage < 0.95,
    'Expected both clouds and open sky',
  )
  console.log('Clear weather cloud coverage', coverage)
} finally {
  await browser.close()
}
