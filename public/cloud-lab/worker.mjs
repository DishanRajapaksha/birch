import { clouds, createCloudRenderer } from './index.mjs'

const canvas = new OffscreenCanvas(2048, 2048)
const initialization = createCloudRenderer(canvas)
let previous, anchorX, anchorZ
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
    observer = [0, 0, 0],
    coverage = 0.35 + 0.55 * cover,
    density = 1,
    erosion = 1,
    altitude = 1,
    scale = 1,
    ...lightingAndFlow
  } = data
  const { distance, kind, center } = clouds[cloud]
  const deck = kind === 5 || kind === 7
  // Convert Birch metres to the formation's native units. Only a new
  // formation changes the anchor, so looking around never moves a cloud.
  const [x, y, z] = observer
  const key = cloud + seed
  if (previous !== key) {
    previous = key
    anchorX = x - 650 * Math.sin(heading)
    anchorZ = z - 650 * Math.cos(heading)
  }
  const metres = (deck ? 80 : 650 / distance) * scale
  const position = deck
    ? [4 + x / metres, center + (y - 230 * altitude) / metres, 2 + z / metres]
    : [
        (x - anchorX) / metres,
        center + (y - 235 * altitude) / metres,
        (z - anchorZ) / metres,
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
    { position, metres, yaw: 0, pitch: 0, fov: 90 },
    time,
    { quality: 2, history: 0.88 },
  )
  const frame = canvas.transferToImageBitmap()
  self.postMessage(frame, [frame])
}
