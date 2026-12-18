# PHYSICS.EXE

A simple, real-time particle physics simulator that runs in the browser.

Built with HTML, CSS, JavaScript, and the Canvas API, it includes interactive force fields, particle collisions, adjustable settings, and live telemetry.

## Features

- Eight selectable simulation modes
- Real-time particle movement and collisions
- Adjustable gravity, velocity, particle count, size, and force
- Mouse-based particle interaction
- Five particle colors
- Pause, step, spawn, burst, reset, and time-scale controls
- Live FPS, energy, speed, and particle count

## Run Locally

No installation or build step is required.

```bash
git clone https://github.com/Abir2021-now/Physics-Simulator.git
cd Physics-Simulator
```

Open `index.html` directly in a browser, or start a local server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Controls

- **Mouse:** Move over the canvas to influence particles while holding the mouse button.
- **Click:** Spawn a particle cluster.
- **Right click:** Create an explosion burst.
- **Space:** Pause or resume the simulation.
- **R:** Reset the simulation.

## Technologies

- HTML5
- CSS3
- JavaScript
- Canvas API
