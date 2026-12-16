import { createCloudRenderer } from './index.mjs'

const canvas = new OffscreenCanvas(1024, 256)
const initialization = createCloudRenderer(canvas)
const camera = { position: [4, -1.6, 2], yaw: 0, pitch: 0, fov: 90 }
self.onmessage = async ({
  data: { time, cover, bearing, elevation, lighting },
}) => {
  const renderer = await initialization
  renderer.draw(
    {
      cloud: 'stratocumulus',
      seed: 18,
      lighting,
      bearing,
      elevation,
      density: 0.65 + cover,
      erosion: 1.65 - cover * 0.7,
      rays: 0,
    },
    camera,
    time,
    { quality: 0, history: 0.65 },
  )
  const frame = canvas.transferToImageBitmap()
  self.postMessage(frame, [frame])
}
