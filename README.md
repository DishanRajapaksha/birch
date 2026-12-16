# Birch

[Explore Birch on GitHub Pages](https://dishanrajapaksha.github.io/birch/)

A browser-based wilderness built from seeded terrain, generated textures and real-time WebGL 2 shaders. The first view looks north from Stillwater Lake at 17:15 on seed 418. No external services, game assets, skyboxes or recorded sound are required.

## Run

Use Node 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
```

The static build is committed in `docs/`. Run `npx vite preview --outDir docs` to serve it locally. GitHub Pages serves the root of the **gh-pages** branch. Rebuild and commit docs with each source change. To publish that build as the next commit on the distribution branch, run these commands from main after pushing the source. The normal push will reject a conflicting remote update.

```sh
git fetch origin gh-pages
release=$(git commit-tree HEAD:docs -p FETCH_HEAD -m "Publish Birch $(git rev-parse --short HEAD)")
git push origin "$release:refs/heads/gh-pages"
```

 Keep the relative build base so worker and font URLs work under a project path. A private repository requires a plan with Pages support. A published Pages site may be publicly readable.

With the development server running, `npm run browser` runs the Chromium smoke test. Set CHROME to the Chromium executable and URL to override the server. This test uses software WebGL, writes six captures under /tmp and logs a frame timing sample. The default launch settings are for a disposable Linux container.

## Explore

Drag to look around. Move with WASD, arrows or the touch stick. Fly in the direction you face. Q and E change height, Shift increases speed, and the wheel adjusts the speed setting. Keys 1 to 4 switch between walking, flying, an orbit around the valley ahead, and an elevated miniature view. Press 5 or choose Soar to launch, then drag to steer. Hold Shift to accelerate forward, use Q and E to dive or climb, and release the controls to hover. Touch devices show separate climb, boost and dive buttons. The location name opens the travel menu and identifies the last selected destination.

The sliders button opens Environment. Dragging time pauses the clock. The button next to it restarts the 72-minute day. Select Dynamic for changing weather. A fixed condition stays in place after the transition. Enter a signed 32-bit integer and press Go to replay a landscape or use shuffle for a fresh seed. The seed controls geography, plant distribution and starting animal positions. Motion, audio and the simulation clock are live.

Sound starts muted. Click the speaker or raise the volume to start Web Audio. Space freezes the simulation. H hides the interface, and H, Escape or a double tap restores it. P saves a PNG of the canvas. The camera menu exposes freeze, hide and capture controls.

## Implementation

- `world.ts` defines the continuous elevation function shared by camera collision, animals and workers. Warped simplex noise, ridges, a carved channel and a lake basin shape the valley. Moisture, elevation, temperature, slope and distance to shore influence plant distribution.
- `tile.ts`, `worker.ts` and `streaming.ts` generate 96 m tiles with five mesh resolutions, terrain skirts and nearest-first jobs on three workers. Superseded output is ignored. Geometry and instance buffers are released on eviction. Shared materials, primitive geometry and generated atlases stay cached.
- `terrain.ts` mixes rock, soil, snow and grass using slope and climate. Horizon samples approximate terrain shadowing. Veins and strata come from multiple noise frequencies in a common world-space rock shader. `vegetation.ts` paints branching trees and plants into procedural atlases, instances wind-animated cards and adds nearby trunk, root, wood and stone meshes.
- `canopy.ts` assembles individual sprays of leaves or needles around each nearby trunk. Oblique surfaces give each branch depth. The boughs switch to tree impostors at staggered distances. `understory.ts` recycles a viewer-centered patch of curved blade geometry and mushroom clusters. Every cell has an independent seed, so moving away and coming back reproduces the patch.
- `shade.ts` rasterizes a 128 m square around the viewer into three coverage channels. The terrain and foliage shaders use the root and crown layers for contact darkening, dappled light and a short integration along sun-facing rays.
- `atmosphere.ts`, `weather.ts` and `water.ts` share sun, cloud, wind, precipitation and time uniforms. A mirrored camera feeds the lake. A copy of the rendered scene supplies screen-space refraction at the shoreline. Angular reflection weighting, wind, rain impacts and duck positions determine the final normals and color. A separate flowing ribbon and spray particles trace the stream and cascade.
- `wildlife.ts` animates instanced articulated animals. Ground animals switch between rest, grazing, wandering and fleeing even outside the view. Birds travel in formation. Fish, butterflies and ducks follow local paths. `audio.ts` filters generated noise and schedules short, randomized calls. The falls are stereo-panned relative to the viewer.
- `navigation.ts`, `ui.ts` and `main.ts` handle input, camera motion, simulation and adaptive resolution. Low reduces internal resolution and reflection refresh. View distance affects the streamed area. Large captures temporarily require more GPU memory.

## Scope and trade-offs

Hardware-accelerated WebGL 2 is recommended. Software rasterization can be extremely slow. Dense transparent foliage, reflections and large drawing buffers are expensive. Tile changes can be visible during fast flight. Terrain uses world coordinates so extreme travel can lose precision. Collision follows the continuous height field, with no solid vegetation or rocks.

The designed hydrology and wildlife population are concentrated around the starting valley. Terrain streams beyond it, without a global watershed or a persistent ecosystem. Animal shapes and behavior are simplified. The sky, haze, canopy shading and water are artistic approximations. Light shafts sample a projected canopy, and screen-space refraction can only show objects inside the frame. There is no full volumetric transport, fluid solver or physical weather model. Distant trees and small flowers use camera-facing textures. The transition to 3D branches can be visible when flying. Time and weather can be frozen for stills, but audio remains live.

## Libraries

Three.js renders WebGL, simplex-noise supplies noise functions and Lucide supplies control icons. Inter and Cormorant Garamond are locally packaged through Fontsource. See [third-party notices](public/licenses.txt). Vite, TypeScript and Playwright are development tools.

### Volumetric sky

Birch uses all eight cloud families from [Cloud Lab](https://github.com/lovisdotio/cloud-lab/tree/ca81df1/engine) by Lovis Odin, under the [MIT license](public/cloud-lab/LICENSE). A WebGL 2 worker ray marches in every direction from the current camera position and returns colour and extinction-weighted depth. Birch depth-tests the cloud layer against the scene. The single depth per ray approximates intersections with terrain and water. Sun angles and weather are quantized to reuse the volume caches. Wind advances simulation time. The procedural sky remains available during startup and if worker initialization fails.

Open Environment → Clouds to choose a formation. Auto selects stratocumulus for clear conditions, sea of clouds for overcast, cumulonimbus for rain and supercell for storms. Turn off weather-controlled coverage for manual adjustments. Coverage adjusts the density boundary, so the exact area occupied varies by formation. Altitude and scale are relative to the preset. Isolated formations appear ahead when selected. Select Sea of clouds, press 5 and hold E to climb through the deck near 230 m. Look down at 600 m or dive back through with Q. For an isolated formation, aim toward its centre about 650 m ahead and 235 m above sea level at default settings.

With the Vite dev server running, use `node cloud-check.mjs` for sky opacity, `node formations.mjs` for all eight formations, `node crossing.mjs` for vertical and horizontal cloud crossings and `node flight-check.mjs` for the navigation and settings controls in Chromium.
