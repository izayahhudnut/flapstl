# Flappy Bird Saint Louis Edition

**Play it live: [flapstl.vercel.app](https://flapstl.vercel.app/)**

A custom Flappy Bird clone built from scratch with a Saint Louis twist. Built with Next.js, React, and the HTML5 Canvas API — no game engine, no dependencies beyond the web framework.

---

## What This Is

A one-to-one recreation of the original Flappy Bird gameplay, skinned and extended with Saint Louis culture. The bird flies through pipes labeled with real STL neighborhoods, the fleur-de-lis decorates every pipe, and hitting score 10 unlocks **Kitchens Mode** — a chaotic alternate mode with a different background, meteors falling from the sky, and an aggressively bouncing Kitchens image.

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| **Next.js 15** (App Router) | Framework, routing, static asset serving |
| **React 19** | Component model, state, refs, hooks |
| **HTML5 Canvas API** | All game rendering — no game engine |
| **Tailwind CSS 3** | UI shell, overlays, animations |
| **Web Audio API** | Procedurally generated sound effects |
| **localStorage** | Persistent high score |

---

## How the Game Works

### Game Loop
The entire game runs inside a `requestAnimationFrame` loop. Each frame:
1. Calculates `delta` time (capped at 33ms to prevent physics explosions on tab switch)
2. Runs `update(delta)` — physics, pipe movement, scoring, collision
3. Runs `draw()` — clears canvas, redraws everything in layer order

### Physics
- **Gravity** pulls the bird down at 1700 units/s²
- **Flap** applies an upward impulse of -470 units/s
- **Max fall speed** is capped at 650 to match original feel
- Bird **rotation** is derived from vertical velocity for that nose-dive look

### Pipes
- Spawn on a timer every 1.45 seconds off the right edge
- Move left at 190 units/s
- Random gap height within playable bounds
- Each pipe is assigned a random Saint Louis neighborhood name on creation

### Collision Detection
- Bird is treated as a **circle**
- Pipes are **rectangles**
- Uses circle-rect collision math (nearest point on rect to circle center)
- Ground and ceiling are simple y-boundary checks

### Scoring
- Score increments when the bird's x passes the right edge of a pipe
- High score persists via `localStorage`

---

## Kitchens Mode

Activates automatically based on score ranges:

| Score Range | Mode |
|-------------|------|
| 0-9 | Normal |
| 10-19 | Kitchens Mode |
| 20-29 | Normal |
| 30-39 | Kitchens Mode |
| ... | alternates every 10 |

When Kitchens Mode is active:
- Background switches from `background.svg` to `background2.svg`
- `kitch.png` appears in the top right, bouncing fiercely with rotation
- KITCHENS MODE text pulses bigger and smaller
- Meteors spawn from the top of the screen and fall with fire trails

---

## Sound Effects

All sounds are generated in real-time using the **Web Audio API** — no audio files needed:

| Sound | Trigger | How |
|-------|---------|-----|
| Wing flap | Every tap/click | Sine wave, short decay |
| Point | Passing a pipe | Square wave at 800Hz |
| Hit | Collision | Sawtooth wave at 100Hz |
| Die | Game over | Sine wave, pitch drops 400 to 50Hz |

The AudioContext is created on first user interaction to comply with browser autoplay policies.

---

## Assets

All assets live in `/public` and are loaded via `Promise.all` at startup:

| File | Used For |
|------|---------|
| `background.svg` | Normal mode scrolling background |
| `background2.svg` | Kitchens Mode background |
| `bird.svg` | The player character |
| `pipe.png` | Pipe sprite |
| `fleur.png` | Fleur-de-lis icon on every pipe |
| `kitch.png` | Kitchens Mode popup image |
| `cara.png` | New high score celebration popup |

The background tiles horizontally at 0.5x scale and scrolls at 50% of pipe speed for a parallax effect.

---

## Saint Louis Details

- 40 real STL neighborhoods are randomly assigned to pipes (The Hill, Soulard, Cherokee, The Grove, CWE, The Loop, Tower Grove, Lafayette Square, and many more)
- The neighborhood name displays horizontally on each pipe section
- A fleur-de-lis icon sits beneath each neighborhood name — Saint Louis's civic symbol

---

## Project Structure

```
/
├── app/
│   ├── globals.css       # Tailwind base + custom keyframe animations
│   ├── layout.jsx        # Root layout
│   └── page.jsx          # Entry point, renders FlappyGame
├── components/
│   └── flappy-game.jsx   # Entire game — physics, rendering, UI
└── public/
    ├── background.svg
    ├── background2.svg
    ├── bird.svg
    ├── pipe.png
    ├── fleur.png
    ├── kitch.png
    └── cara.png
```

---

## Setup & Running

```bash
npm install
npm run dev
```

Open http://localhost:3000

### Controls

| Input | Action |
|-------|--------|
| Space / Arrow Up | Flap |
| Mouse click / Tap | Flap |
| Enter | Restart after game over |

### Build for Production

```bash
npm run build
npm run start
```
