# McLaren VELOCITY

### An Immersive Automotive Experience

**McLaren VELOCITY** is an interactive 3D automotive experience built around the iconic McLaren Ultimate Vision GT. Combining cinematic storytelling, real-time 3D rendering and an interactive vehicle configurator, the project transforms a traditional website into an immersive digital automotive environment.

**Live Experience:** https://mclaren.uz

---

## Overview

The experience features the original McLaren Ultimate Vision GT model, Studio V1 environment and opening cinematic film, brought together through a unified rendering architecture.

A single Three.js renderer and one loaded vehicle instance power all six cinematic chapters and the interactive configurator, ensuring visual continuity and efficient resource management throughout the experience.

## Key Features

- **Immersive 3D Environment** — Real-time vehicle rendering inside a custom studio environment.
- **Cinematic Navigation** — Six full-screen chapters connected through carefully timed transitions.
- **Interactive Configuration** — Customize body paint, accent details and wheel colors independently.
- **Dynamic Studio Lighting** — Switch between Dark, Light and Night environments.
- **Camera Interaction** — Dedicated camera perspectives for wheels, configuration details and manual exploration.
- **Integrated Audio Experience** — Original cinematic soundtrack with additional camera and configuration sound effects.
- **Persistent Configuration** — Save and restore your preferred vehicle setup.
- **Responsive Navigation** — Mouse wheel, trackpad, keyboard and touch gesture support.

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19.2.0 | Interface architecture |
| Three.js 0.180.0 | Real-time 3D rendering |
| GSAP 3.14.2 | Animation and transitions |
| ScrollTrigger | Cinematic navigation |
| Web Audio API | Interactive sound effects |
| HTML / CSS / JavaScript | Application structure and presentation |

## Getting Started

### Requirements

- Node.js 22 or newer
- Windows, macOS or Linux
- Modern WebGL-compatible browser

### Run Locally

Clone the repository:

```bash
git clone https://github.com/MrOybek1202/mclaren-velocity.git
cd mclaren-velocity
```

Start the experience:

```bash
npm start
```

Open:

```text
http://127.0.0.1:8086/monolith.html
```

**Windows:** Alternatively, launch the application using `START-VELOCITY.cmd`.

No additional npm installation is required. React and GSAP are bundled, while Three.js and fonts are loaded from their existing CDNs.

## Validation & Production Build

Run the project checks:

```bash
npm run check
npm test
npm run build
```

The production-ready application is generated inside:

```text
dist/
```

The build contains the active HTML entry points, modules, libraries and required assets. Relative asset paths support deployment under a GitHub Pages repository subpath.

For a standalone local preview:

```bash
npm run preview:standalone
```

This generates `monolith-preview.html`, a self-contained preview file excluded from Git.

## Experience Controls

| Control | Function |
|---|---|
| SOUND ON / OFF | Toggle cinematic audio and interactive sound effects |
| Mouse Wheel / Trackpad | Navigate between cinematic chapters |
| Arrow Keys | Navigate forward and backward |
| Page Up / Page Down | Chapter navigation |
| Home / End | Jump to the first or last chapter |
| Touch Gestures | Navigate on supported touch devices |
| CHANGE CONFIGURATION | Open the vehicle configurator |
| Body Color | Customize the vehicle's primary paint |
| Accent Color | Modify secondary vehicle details |
| Wheel Color | Customize wheel appearance and focus the camera |
| Studio Lighting | Switch between Dark, Light and Night environments |
| Save | Preserve the current configuration |

## Deployment

The repository includes a GitHub Actions workflow:

```text
.github/workflows/pages.yml
```

The workflow automatically validates, tests, builds and publishes the `dist/` directory when changes are pushed to the `main` branch.

For GitHub Pages deployment:

1. Open repository Settings.
2. Navigate to Pages.
3. Set the deployment source to GitHub Actions.
4. Push changes to `main`.

Deployment requires an authenticated GitHub account with write access to the repository.

## Credits & Licensing

**3D Vehicle Model**

McLaren Ultimate Vision GT by VTX.

Original geometry and UVs retained. Rendering materials and lighting have been modified for the experience.

Source: https://sketchfab.com/3d-models/mclaren-ultimate-vision-gt-ffaaeb3b72ac4f12a35a4753bd9cc51b

License: [Creative Commons Attribution-NonCommercial-ShareAlike 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

**Studio Environment**

Studio V1 and embedded slate textures supplied by the project owner.

Source: https://www.cgtrader.com/free-3d-models/interior/other/free-studio-v1-for-car

Original asset licensing terms apply.

**Additional Assets**

- Opening cinematic film supplied by the project owner.
- Studio HDR and contact shadow baked from the supplied environment.

**Software**

React, React DOM and Three.js are distributed under the MIT License. GSAP is distributed under its applicable license. Original bundled library headers are retained.

---

## Project Information

**Project:** McLaren VELOCITY  
**Category:** Interactive 3D Automotive Experience  
**Platform:** Web  
**Core Technologies:** React, Three.js, GSAP  
**Website:** https://mclaren.uz  
**Repository:** https://github.com/MrOybek1202/mclaren-velocity

*Designed to bring automotive engineering, cinematic storytelling and interactive 3D technology together in one digital experience.*
