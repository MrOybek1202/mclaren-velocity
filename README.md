# McLaren VELOCITY

React and Three.js automotive experience with the original McLaren Ultimate Vision GT, Studio V1 and opening film. One renderer and one loaded vehicle serve all six chapters and the configurator.

## Run locally

Requires Node.js 22 or newer. No npm installation is needed; React and GSAP are bundled. Three.js 0.180.0 and fonts load from their existing CDNs.

```powershell
npm start
```

Open http://127.0.0.1:8086/monolith.html, or double-click `START-VELOCITY.cmd` on Windows.

## Validate and build

```text
npm run check
npm test
npm run build
```

The deployable site is `dist/`. It contains only the active HTML, modules, libraries and five required assets. All URLs are relative, including support for a GitHub Pages repository subpath. `index.html` and `monolith.html` open the same experience.

Optional: `npm run preview:standalone` generates the large, self-contained `monolith-preview.html` for local sharing. It remains excluded from Git.

## Controls

- SOUND ON/OFF at the top right controls the original film soundtrack and subtle camera/configuration cues. Sound starts off and is enabled by a click; one lazy audio context generates the cues without additional downloads. Hidden tabs pause the film and suspend the audio context.
- A wheel/trackpad gesture advances one 100vh chapter over 2.6 seconds. One new gesture can be queued during a transition. Reversing direction works without waiting for the previous gesture's inertia to end.
- Arrow keys, Page Up/Down, Home/End and touch gestures navigate chapters.
- CHANGE CONFIGURATION appears once, on Hero. Wheel colors focus the wheel; Accent and Body color restore the configuration overview. Manual orbit and zoom remain available.
- Body, accent and wheel colors are independent. Body pigment retains the carbon texture and normal maps; Original restores the graphite material.
- Dark, Light and Night change the visible studio surfaces, white strip lights and environmental illumination. Lighting controls remain independent of paint colors.
- Save retains the configuration in local storage. Closing also preserves the current draft for the visit.

## GitHub Pages

The included `.github/workflows/pages.yml` checks, tests, builds and publishes `dist/` on pushes to `main`. Enable **Settings → Pages → Source → GitHub Actions** in the destination repository. Deployment requires an authenticated account with write access to that repository.

## Credits

Vehicle: **McLaren Ultimate Vision GT by VTX**, https://sketchfab.com/3d-models/mclaren-ultimate-vision-gt-ffaaeb3b72ac4f12a35a4753bd9cc51b . Licensed under CC BY-NC-SA 4.0, https://creativecommons.org/licenses/by-nc-sa/4.0/ . Original geometry and UVs retained; rendering, materials and lighting modified.

Studio V1: studio and embedded slate textures supplied by the project owner from https://www.cgtrader.com/free-3d-models/interior/other/free-studio-v1-for-car . Original asset terms apply. Opening film supplied by the project owner. The studio HDR and contact shadow were baked from the supplied scene.

React / React DOM 19.2.0 and Three.js 0.180.0: MIT. GSAP / ScrollTrigger 3.14.2: standard GSAP license. Existing bundled library headers are retained.
