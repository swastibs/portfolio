# Swastisunder's Developer World

An interactive portfolio with two ways in: a minimal editorial portfolio and a stylized, procedural 3D city. The game world is built with Three.js, React, Vite, and Cannon-es.

## Run locally

```sh
npm install
npm run dev
```

## Experiences

- **Normal portfolio:** introduction, selected projects, skills, education, achievements, resume, and contact links.
- **Open world:** Downtown, Old Town, Pinevale Forest, Blue Coast, Ironworks, Highlands, Sunfield Farms, and The Build Site.
- **Living city:** wandering pedestrians, village wildlife, traffic, drivable vehicles, landmarks, and collectible finds.
- **Changing atmosphere:** accelerated day/night lighting, stars, illuminated windows, weather particles, fog, wind, wet roads, and snow traction.

## Game controls

- `W A S D`: move or drive
- `Shift`: sprint
- `Space`: jump
- Mouse drag: orbit the third-person camera; scroll to zoom
- `E`: interact with portfolio landmarks
- `F`: enter or leave a nearby vehicle
- `S`: brake or reverse while driving
- `Escape`: close a district or pause/resume
- Use the top navigation to set a region waypoint. The weather and clock controls cycle the atmosphere and pause time.
- On touch screens, hold the directional pad; use the Jump, E, and F buttons for actions.

Vehicle handling is intentionally arcade-style for a lightweight browser portfolio, with rigid-body momentum and obstacle collisions rather than a full simulator.
