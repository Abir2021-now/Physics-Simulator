

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

let particles = [];
let running = true;
let mode = "gravity";
let color = "#00e5ff";
let timeScale = 1;

let mouse = {
  x: -1000,
  y: -1000,
  down: false
};

let config = {
  gravity: 0.15,
  count: 100,
  velocity: 2,
  size: 3,
  force: 500
};

let width = 0;
let height = 0;
let frame = 0;
let fps = 60;
let lastTime = performance.now();
let frameCount = 0;
let fpsTimer = 0;

let stepRequested = false;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  width = rect.width;
  height = rect.height;

  canvas.width = width * dpr;
  canvas.height = height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    this.vx = (Math.random() - 0.5) * config.velocity * 2;
    this.vy = (Math.random() - 0.5) * config.velocity * 2;

    this.radius = config.size * (0.6 + Math.random() * 0.8);
    this.mass = this.radius * this.radius;

    this.life = 1;
    this.decay = 0;
    this.hue = 0;
  }

  update(dt) {
    let ax = 0;
    let ay = 0;

    // Gravity
    if (mode === "gravity") {
      ay += config.gravity;
    }

    // Mouse force
    if (mouse.down) {
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;

      const distanceSq = dx * dx + dy * dy + 100;
      const distance = Math.sqrt(distanceSq);

      const force = Math.min(
        config.force / distanceSq,
        0.8
      );

      if (mode === "repel") {
        ax -= dx / distance * force;
        ay -= dy / distance * force;
      } else {
        ax += dx / distance * force;
        ay += dy / distance * force;
      }
    }

    // Magnetic field
    if (mode === "magnet") {
      const dx = width / 2 - this.x;
      const dy = height / 2 - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy) + 10;

      const force = 120 / distance;

      ax += dx / distance * force * 0.03;
      ay += dy / distance * force * 0.03;
    }
    
    // Vortex field
    if (mode === "vortex") {
      const cx = width / 2;
      const cy = height / 2;

      const dx = cx - this.x;
      const dy = cy - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy) + 10;

      const nx = dx / distance;
      const ny = dy / distance;

      const desiredRadius = Math.min(width, height) * 0.28;
      const radialError = distance - desiredRadius;
      const strength = config.force / 500;

      const tangentialForce =
        Math.max(0.04, Math.min(0.28, 0.12 * strength));
      const radialForce =
        Math.max(-0.06, Math.min(0.06, radialError * 0.0008));

      ax += -ny * tangentialForce - nx * radialForce;
      ay += nx * tangentialForce - ny * radialForce;
    }
    
    // Explosion field
    if (mode === "explosion") {
      const cx = width / 2;
      const cy = height / 2;
      const dx = this.x - cx;
      const dy = this.y - cy;
      const distanceSq = dx * dx + dy * dy + 100;
      const distance = Math.sqrt(distanceSq);

      const strength =
        (config.force / 500) * Math.min(0.3, 260 / distance);

      ax += dx / distance * strength;
      ay += dy / distance * strength;
    }
    

    // Orbital system
    if (mode === "orbit") {
      const cx = width / 2;
      const cy = height / 2;

      const dx = cx - this.x;
      const dy = cy - this.y;
      const distanceSq = dx * dx + dy * dy + 100;
      const distance = Math.sqrt(distanceSq);

      const strength = Math.min(config.force, 2000) / 500;
      const acceleration = Math.min(0.32, 0.9 * strength / distance);

      ax += dx / distance * acceleration;
      ay += dy / distance * acceleration;
    }
    
    // Black hole
    if (mode === "blackhole") {
      const dx = width / 2 - this.x;
      const dy = height / 2 - this.y;

      const distanceSq = dx * dx + dy * dy + 120;
      const distance = Math.sqrt(distanceSq);

      const force = Math.min(500 / distanceSq, 0.9);

      ax += dx / distance * force;
      ay += dy / distance * force;

      // Orbital movement
      ax += -dy / distance * 0.08;
      ay += dx / distance * 0.08;
    }

    // Apply forces
    this.vx += ax * dt;
    this.vy += ay * dt;

    // Velocity damping
    this.vx *= Math.pow(0.999, dt);
    this.vy *= Math.pow(0.999, dt);

    // Update position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Screen collisions
    if (this.x < this.radius) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx) * 0.9;
    }

    if (this.x > width - this.radius) {
      this.x = width - this.radius;
      this.vx = -Math.abs(this.vx) * 0.9;
    }

    if (this.y < this.radius) {
      this.y = this.radius;
      this.vy = Math.abs(this.vy) * 0.9;
    }

    if (this.y > height - this.radius) {
      this.y = height - this.radius;
      this.vy = -Math.abs(this.vy) * 0.9;
    }

    if (this.decay > 0) {
      this.life -= this.decay * dt;
    }
  }

  draw() {
    ctx.save();

    ctx.globalAlpha = Math.max(0, this.life);

    ctx.shadowBlur = 14;
    ctx.shadowColor = color;
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(
      this.x - this.radius * 0.25,
      this.y - this.radius * 0.25,
      this.radius * 0.25,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }
}

function spawnParticle(x = Math.random() * width,
                       y = Math.random() * height) {
  particles.push(new Particle(x, y));
}

function spawnCluster(x, y, amount = 12) {
  for (let i = 0; i < amount; i++) {
    spawnParticle(
      x + (Math.random() - 0.5) * 60,
      y + (Math.random() - 0.5) * 60
    );
  }
}

function burst(x = width / 2, y = height / 2) {
  for (let i = 0; i < 80; i++) {
    const p = new Particle(x, y);

    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 9 + 2;

    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;

    p.decay = 0.004 + Math.random() * 0.008;

    particles.push(p);
  }

  log("EXPLOSION EVENT GENERATED");
}

function collideParticles() {
  // Spatial grid avoids testing every particle against every other particle.
  const cellSize = 30;
  const grid = new Map();

  for (const p of particles) {
    const gx = Math.floor(p.x / cellSize);
    const gy = Math.floor(p.y / cellSize);
    const key = `${gx},${gy}`;

    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(p);
  }

  for (const p of particles) {
    const gx = Math.floor(p.x / cellSize);
    const gy = Math.floor(p.y / cellSize);

    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const nearby = grid.get(`${gx + ox},${gy + oy}`);
        if (!nearby) continue;

        for (const q of nearby) {
          if (p === q) continue;

          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const distSq = dx * dx + dy * dy;

          const minDist = p.radius + q.radius;

          if (distSq >= minDist * minDist || distSq < 0.001) {
            continue;
          }

          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;

          const overlap = minDist - dist;

          const invP = 1 / p.mass;
          const invQ = 1 / q.mass;
          const invTotal = invP + invQ;

          // Separate overlapping particles.
          p.x -= nx * overlap * invP / invTotal;
          p.y -= ny * overlap * invP / invTotal;
          q.x += nx * overlap * invQ / invTotal;
          q.y += ny * overlap * invQ / invTotal;

          // Elastic collision impulse.
          const rvx = q.vx - p.vx;
          const rvy = q.vy - p.vy;

          const relativeVelocity = rvx * nx + rvy * ny;

          if (relativeVelocity > 0) continue;

          const restitution = 0.85;

          const impulse =
            -(1 + restitution) * relativeVelocity / invTotal;

          p.vx -= impulse * invP * nx;
          p.vy -= impulse * invP * ny;

          q.vx += impulse * invQ * nx;
          q.vy += impulse * invQ * ny;
        }
      }
    }
  }
}

function updateFluid(dt) {
  const cellSize = 38;
  const grid = new Map();
  const restDistance = 18;
  const viscosity = 0.025;
  const pressure = 0.12;

  for (const p of particles) {
    const gx = Math.floor(p.x / cellSize);
    const gy = Math.floor(p.y / cellSize);
    const key = `${gx},${gy}`;

    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(p);
  }

  for (const p of particles) {
    const gx = Math.floor(p.x / cellSize);
    const gy = Math.floor(p.y / cellSize);

    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const nearby = grid.get(`${gx + ox},${gy + oy}`);
        if (!nearby) continue;

        for (const q of nearby) {
          if (p === q) continue;

          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const distanceSq = dx * dx + dy * dy;

          if (distanceSq >= restDistance * restDistance || distanceSq < 0.001) {
            continue;
          }

          const distance = Math.sqrt(distanceSq);
          const nx = dx / distance;
          const ny = dy / distance;
          const overlap = restDistance - distance;

          const force = overlap * pressure * dt;

          p.vx -= nx * force;
          p.vy -= ny * force;
          q.vx += nx * force;
          q.vy += ny * force;

          const relativeVx = q.vx - p.vx;
          const relativeVy = q.vy - p.vy;
          const smoothing = viscosity * dt;

          p.vx += relativeVx * smoothing;
          p.vy += relativeVy * smoothing;
          q.vx -= relativeVx * smoothing;
          q.vy -= relativeVy * smoothing;
        }
      }
    }
  }
}

function drawOrbitalSystem() {
  const cx = width / 2;
  const cy = height / 2;
  const maxRadius = Math.min(width, height) * 0.42;

  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = "#ffdf7a";
  ctx.shadowBlur = 24;
  ctx.shadowColor = "#ffb84d";
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(0, 229, 255, 0.22)";
  ctx.lineWidth = 1;

  for (let i = 1; i <= 6; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, (maxRadius / 6) * i, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBlackHole() {
  const x = width / 2;
  const y = height / 2;

  const gradient = ctx.createRadialGradient(
    x, y, 5,
    x, y, 100
  );

  gradient.addColorStop(0, "#000000");
  gradient.addColorStop(0.25, "#080014");
  gradient.addColorStop(0.5, "#922dff55");
  gradient.addColorStop(0.8, "#00e5ff12");
  gradient.addColorStop(1, "transparent");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, 100, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(frame * 0.015);

  ctx.strokeStyle = "#bc65ff";
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#bc65ff";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.ellipse(0, 0, 65, 23, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
}

function drawVortexField() {
  const cx = width / 2;
  const cy = height / 2;
  const rings = 8;
  const maxRadius = Math.min(width, height) * 0.42;

  ctx.save();
  ctx.translate(cx, cy);

  for (let i = 1; i <= rings; i++) {
    const radius = (maxRadius / rings) * i;
    const rotation = frame * 0.012 * (1 + i * 0.08);

    ctx.save();
    ctx.rotate(rotation);
    ctx.strokeStyle = `rgba(0, 229, 255, ${0.25 - i * 0.018})`;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.15, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawMagneticField() {
  const x = width / 2;
  const y = height / 2;

  ctx.save();
  ctx.strokeStyle = "#00e5ff35";
  ctx.lineWidth = 1;

  for (let r = 30; r < Math.max(width, height); r += 35) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMouseField() {
    ctx.strokeStyle =
    mode === "repel"
      ? "#ff3d9a"
      : mode === "explosion"
        ? "#ffb84d"
        : color;
}

function updateTelemetry() {
  const count = particles.length;

  let energy = 0;
  let speed = 0;

  for (const p of particles) {
    const v2 = p.vx * p.vx + p.vy * p.vy;

    energy += 0.5 * p.mass * v2;
    speed += Math.sqrt(v2);
  }

  $("statParticles").textContent = count;
  $("particleCount").textContent = count;

  $("statFPS").textContent = fps;
  $("statEnergy").textContent = Math.round(energy);
  $("statSpeed").textContent = count
    ? (speed / count).toFixed(2)
    : "0";
}

function log(message) {
  const el = $("eventLog");
  const p = document.createElement("p");

  p.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;

  el.prepend(p);

  while (el.children.length > 7) {
    el.lastChild.remove();
  }
}

function render() {
  ctx.clearRect(0, 0, width, height);

  if (mode === "blackhole") drawBlackHole();
  if (mode === "magnet") drawMagneticField();
  if (mode === "vortex") drawVortexField();
  if (mode === "orbit") drawOrbitalSystem();

  // Draw particles.
  for (const p of particles) {
    p.draw();
  }

  drawMouseField();
}

function update(dt) {
  for (const p of particles) {
    p.update(dt);
  }

  if (mode === "fluid") {
    updateFluid(dt);
  }

  collideParticles();
  particles = particles.filter(p => p.life > 0);
}

function animate(now) {
  requestAnimationFrame(animate);

  const rawDt = Math.min((now - lastTime) / 16.667, 3);
  lastTime = now;

  frameCount++;
  fpsTimer += now ? rawDt * 16.667 : 0;

  if (fpsTimer >= 500) {
    fps = Math.round(frameCount / (fpsTimer / 1000));
    frameCount = 0;
    fpsTimer = 0;
  }

  if (running) {
    const dt = rawDt * timeScale;
    update(dt);
    frame++;
  } else if (stepRequested) {
    update(timeScale);
    frame++;
    stepRequested = false;
  }

  render();
  updateTelemetry();
}

// Mouse interactions
canvas.addEventListener("pointermove", e => {
  const rect = canvas.getBoundingClientRect();

  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;

  $("mouseX").textContent = Math.round(mouse.x);
  $("mouseY").textContent = Math.round(mouse.y);
});

canvas.addEventListener("pointerdown", e => {
  if (e.button !== 0) return;

  const rect = canvas.getBoundingClientRect();

  spawnCluster(
    e.clientX - rect.left,
    e.clientY - rect.top,
    10
  );
});

canvas.addEventListener("pointerleave", () => {
  mouse.down = false;
});

canvas.addEventListener("pointerup", () => {
  mouse.down = false;
});

canvas.addEventListener("pointerdown", () => {
  mouse.down = true;
});

canvas.addEventListener("contextmenu", e => {
  e.preventDefault();
  burst(mouse.x, mouse.y);
});

// Mode selection
document.querySelectorAll(".mode").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach(b =>
      b.classList.remove("active")
    );

    button.classList.add("active");

    mode = button.dataset.mode;
    if (mode === "explosion") {
      particles = [];
      burst();
    }
    if (mode === "orbit") {
      const cx = width / 2;
      const cy = height / 2;

      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const distance = Math.sqrt(dx * dx + dy * dy) + 10;
        const speed = Math.sqrt(
          0.18 * Math.min(config.force, 2000) / distance
        );

        p.vx += (-dy / distance) * speed;
        p.vy += (dx / distance) * speed;
      }
    }
    $("activeMode").textContent = mode.toUpperCase();

    log(`MODE CHANGED: ${mode.toUpperCase()}`);
  });
});

// Parameter controls
function connectSlider(id, key, output, digits = 0) {
  $(id).addEventListener("input", e => {
    config[key] = Number(e.target.value);
    $(output).textContent = config[key].toFixed(digits);
  });
}

connectSlider("gravity", "gravity", "gravityValue", 2);
connectSlider("count", "count", "countValue");
connectSlider("velocity", "velocity", "velocityValue", 1);
connectSlider("size", "size", "sizeValue");
connectSlider("force", "force", "forceValue");

// Particle count
$("count").addEventListener("change", () => {
  while (particles.length < config.count) spawnParticle();

  if (particles.length > config.count) {
    particles.length = config.count;
  }

  log(`PARTICLE COUNT: ${config.count}`);
});

// Particle color
document.querySelectorAll(".color").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".color").forEach(b =>
      b.classList.remove("active")
    );

    button.classList.add("active");
    color = button.dataset.color;

    log("PARTICLE COLOR UPDATED");
  });
});

// Main controls
$("play").addEventListener("click", () => {
  running = !running;

  $("play").textContent = running ? "Ⅱ PAUSE" : "▶ RESUME";

  log(running ? "SIMULATION RESUMED" : "SIMULATION PAUSED");
});

$("step").addEventListener("click", () => {
  if (!running) stepRequested = true;
});

$("spawn").addEventListener("click", () => {
  for (let i = 0; i < 25; i++) spawnParticle();
  log("25 PARTICLES SPAWNED");
});

$("burst").addEventListener("click", () => burst());

$("timeScale").addEventListener("change", e => {
  timeScale = Number(e.target.value);
  log(`TIME SCALE: ${timeScale}x`);
});

$("reset").addEventListener("click", () => {
  particles = [];

  for (let i = 0; i < config.count; i++) {
    spawnParticle();
  }

  log("SIMULATION RESET");
});

document.addEventListener("keydown", e => {
  if (e.code === "Space" && e.target.tagName !== "INPUT") {
    e.preventDefault();
    $("play").click();
  }

  if (e.key.toLowerCase() === "r") {
    $("reset").click();
  }
});

// Initial world
for (let i = 0; i < config.count; i++) {
  spawnParticle();
}

log("PARTICLE ENGINE INITIALIZED");
log("GRAVITY FIELD ONLINE");

requestAnimationFrame(animate);
