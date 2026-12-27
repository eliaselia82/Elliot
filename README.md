# Blockvärlden

A small browser-based 3D survival/building prototype inspired by block-building adventure games.

## Run locally
Open `index.html` in a modern browser with an internet connection. Three.js is loaded from jsDelivr.

## Controls
- **WASD** — move
- **Mouse** — look around (click Play to capture the mouse)
- **Space** — jump
- **E** — gather a nearby tree or rock
- **B** — toggle building mode
- **Left click** — place a wooden wall while building
- **Esc** — release the mouse

Collect wood and stone, then spend 4 wood to place a wall.

## Publish
The GitHub Actions workflow in `.github/workflows/pages.yml` deploys the repository to GitHub Pages whenever changes are pushed to `main`.

In the repository settings, make sure **Settings → Pages → Build and deployment → Source** is set to **GitHub Actions**. The first deployment can then be checked under the **Actions** tab.
