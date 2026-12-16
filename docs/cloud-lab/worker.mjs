import { clouds, createCloudRenderer } from './index.mjs'

const canvas = new OffscreenCanvas(1024, 256)
const initialization = createCloudRenderer(canvas)
let previous, azimuth
self.onmessage = async ({ data }) => {
  const renderer = await initialization
  const {
    time,
    cover,
    bearing,
    elevation,
    lighting,
    cloud = 'stratocumulus',
    seed = 18,
    heading = 0,
    coverage = 0.35 + 0.55 * cover,
    density = 1,
    erosion = 1,
    altitude = 1,
    scale = 1,
    ...lightingAndFlow
  } = data
  const { distance, kind, center } = clouds[cloud]
  const deck = kind === 5 || kind === 7
  // Anchor isolated formations to the direction of travel at selection.
  const key = cloud + seed
  if (previous !== key) {
    previous = key
    azimuth = heading
  }
  const radius = distance / scale
  const position = deck
    ? [4, (-1.6 * altitude) / scale, 2]
    : [
        radius * Math.sin(azimuth),
        center - distance * 0.29 * altitude,
        radius * Math.cos(azimuth),
      ]
  renderer.draw(
    {
      cloud,
      seed,
      lighting,
      bearing,
      elevation,
      coverage,
      density:
        density * (kind === 2 ? 1.6 : 0.65 + cover) * Math.min(1, coverage * 5),
      erosion: erosion * (deck ? 1.65 - cover * 0.7 : 1.38),
      ...lightingAndFlow,
      rays: (lightingAndFlow.rays ?? 0.35) * Math.min(1, coverage * 5),
    },
    { position, yaw: 0, pitch: 0, fov: 90 },
    time,
    { quality: 0, history: 0.65 },
  )
  const frame = canvas.transferToImageBitmap()
  self.postMessage(frame, [frame])
}
