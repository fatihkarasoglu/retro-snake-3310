# Snake 3310

A retro handheld Snake game inspired by the classic 3310 monochrome LCD experience, built with React 19, TypeScript, and Vite.

**Live Demo:** https://fatihkarasoglu.github.io/retro-snake-3310/

## Features

- **Monochrome `<canvas>` LCD:** DPR-aware crisp pixel rendering (`21 × 15` grid) with `#9BBC0F` / `#0F380F` palette, directional pixel head, segmented body, tapered tail, classic food, and animated bonus food.
- **Two Game Modes:**
  - **Classic (`I`):** Solid walls with standard scoring.
  - **Wrap (`II`):** Seamless edge wrap-around plus a timed bonus food spawning every 5 normal foods.
- **9 Deterministic Speed Levels:** Selectable levels `1`–`9` with fixed-timestep `requestAnimationFrame` scheduling.
- **2-Step Input Buffering:** Prevents accidental self-reversal deaths when pressing rapid consecutive turns inside a single tick.
- **Multi-Input Controls:** Keyboard (`Arrows`, `WASD`, `2/4/6/8`, `Space`, `Enter`, `Escape`, `R`), zero-latency tactile keypad (`onPointerDown`), and LCD touch swipe gestures.
- **Persistent High Scores:** Mode-separated `localStorage` persistence with automatic pause on tab switch (`visibilitychange`).
- **Pure Engine & Unit Tests:** Framework-agnostic game engine covered by 15 deterministic Vitest unit tests.

## Tech Stack

- Vite + React 19 + TypeScript (`strict: true`)
- Vitest (unit testing) & ESLint (flat config)
- GitHub Actions automated deployment to GitHub Pages

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm run test
npm run lint
npm run build
```
