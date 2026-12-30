# zell

Concept demo site for zelpi. A single 3D scene (Three.js) that the camera travels through as you scroll, with GSAP handling scroll, slides and text.

```
npm install
npm run dev            # local development
npm run build          # static site in dist/
npm run build:single   # one portable HTML file in dist-single/
```

Click **Present** for slideshow mode: arrow keys move between the 12 stops, Escape exits.

- `src/data.js`: model copy, evaluation numbers and camera stops
- `src/scene.js`, `src/robot.js`: 3D work cell, network and voxel sculptures
- `src/main.js`: scroll, slides, presentation mode
- `src/console.js`: simulated deploy flow and console (makes no network calls)

Model results come from Zelpi's public `/api/eval` endpoint. Deployments, keys and calls are simulated.
