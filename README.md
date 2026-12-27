# Blockvärlden – Öns äventyr

A browser-based, original toy-brick-inspired 3D survival and building adventure made with Three.js. It takes inspiration from the colourful, playful building-and-exploration genre, while using original geometry and game code.

## Play
Open the GitHub Pages site: https://eliaselia82.github.io/Elliot/

## Controls
- **WASD** — move
- **Mouse** — look around (click Play to capture the mouse)
- **Mouse wheel** — zoom camera
- **Space** — jump
- **E** — gather nearby wood, stone or berries
- **F** — close-range creature defense
- **B** — toggle building mode
- **1–9** — wall, floor, roof, stairs, barrier, door, window, pillar, watchtower
- **R** — rotate selected building part
- **Left click** — place a part
- **Q / right click** — remove a part you built
- **Esc** — pause / release the mouse

## Current features
- Procedurally shaped island with rolling terrain, shoreline, ocean, forest, rocks, berries, clouds and distant mountains.
- Toy-brick minifigure player with movement animation, jumping, health and stamina-like survival pressure through hunger.
- Three fantasy creature types with health bars and patrol/chase/approach AI; player and creatures block one another during movement.
- Grid-snapped building with rotated collision checks, ghost placement validation, brick seams/studs, doors, windows, stairs, roofs, floors, pillars, watchtowers, destructible building-part health and demolition.
- Smooth third-person camera with mouse look, scroll zoom and obstacle clipping.
- Day/night lighting, simple quest objective, inventory HUD and responsive touch action buttons.

## Project structure
- `src/main.js` — game setup, input, HUD, quests and game loop
- `src/World.js` — procedural island, forest, landmarks, clouds and resources
- `src/Collision.js` — collision world and camera obstruction checks
- `src/Player.js` — toy-brick player, movement, health and combat input
- `src/Enemy.js` — fantasy creature types and simple AI
- `src/BuildingSystem.js` — building catalogue, preview, placement and demolition
- `src/CameraController.js` — third-person camera and zoom

## Deployment
GitHub Actions deploys the site to GitHub Pages after commits to `main`. See the repository's Actions tab for the latest deployment.
