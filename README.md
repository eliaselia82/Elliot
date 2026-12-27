# Blockvärlden

A browser-based 3D survival and building game using Three.js modules.

## Run
Open `index.html` in a modern browser with an internet connection. Three.js is loaded from jsDelivr.

## Controls
- **WASD** — move
- **Mouse** — look around (click Play to capture the mouse)
- **Mouse wheel** — zoom camera in/out
- **Space** — jump
- **E** — gather nearby wood, stone or berries
- **F** — melee attack in the direction you are facing
- **B** — toggle building mode
- **1–5** — select wall, floor, roof, stairs or barrier
- **R** — rotate the selected building piece
- **Left click** — place a building piece
- **Right click** — remove a nearby piece you built
- **Esc** — release the mouse

## Gameplay systems
- XZ-plane circle-vs-AABB collision with sub-stepped movement and wall sliding.
- Three enemy archetypes with health, patrol/chase/attack states and environmental collision.
- Grid-snapped building previews, resource costs, solid colliders and demolition.
- Smooth third-person camera with adjustable zoom and obstacle clipping.

## Project structure
- `src/main.js` — scene setup, world, input and game loop
- `src/Collision.js` — collision world and camera obstruction checks
- `src/Player.js` — player movement, health and melee attack
- `src/Enemy.js` — enemy types and simple AI
- `src/BuildingSystem.js` — grid placement, previews and demolition
- `src/CameraController.js` — third-person follow camera and zoom

## Publish
GitHub Actions deploys the repository to GitHub Pages when changes are pushed to `main`. Check the **Actions** tab if the latest version has not appeared yet.
