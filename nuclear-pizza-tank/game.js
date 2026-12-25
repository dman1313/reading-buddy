// Nuclear Pizza Tank — helpers, tank, pizza objectives, nukes

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;   // 960
const H = canvas.height;  // 600

const GAME_LENGTH = 60;      // seconds per run
const START_MISSILES = 5;
const DELIVERY_SCORE = 100;
const KILL_SCORE = 25;
const TANK_SPEED = 170;
const TANK_TURN = 3.0;
const MISSILE_SPEED = 340;
const FIRE_COOLDOWN = 0.6;
const PICKUP_RADIUS = 34;
const DROPOFF_RADIUS = 40;

const TAU = Math.PI * 2;

function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function angleDelta(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function turnToward(cur, target, maxStep) {
  const d = angleDelta(cur, target);
  return cur + clamp(d, -maxStep, maxStep);
}

// ---------- state ----------
let running = false;
let pizzasDelivered = 0;
let missilesLeft = START_MISSILES;
let timeLeft = GAME_LENGTH;
let score = 0;

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

const tank = { x: W / 2, y: H / 2, angle: -Math.PI / 2, cooldown: 0 };
let carryingPizza = false;
let objective = null; // { kind: 'pickup'|'dropoff', x, y }

let missiles = [];
let explosions = [];

// ---------- messages ----------
const messageBox = document.getElementById('messageBox');
let messageTimer = null;
function showMessage(text, ms = 1500) {
  messageBox.textContent = text;
  messageBox.classList.remove('hidden');
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => messageBox.classList.add('hidden'), ms);
}

// ---------- HUD ----------
const elPizza = document.getElementById('pizzaCount');
const elMissiles = document.getElementById('missileCount');
const elScore = document.getElementById('score');
const elTimer = document.getElementById('timer');

function syncHud() {
  elPizza.textContent = pizzasDelivered;
  elMissiles.textContent = missilesLeft;
  elScore.textContent = score;
  elTimer.textContent = Math.ceil(timeLeft);
}

// ---------- pizza objectives ----------
function spawnObjective(kind) {
  // keep away from the tank so it isn't instantly grabbed
  let x, y, tries = 0;
  do {
    x = rand(60, W - 60);
    y = rand(60, H - 60);
    tries++;
  } while (dist({ x, y }, tank) < 140 && tries < 30);
  objective = { kind, x, y };
}

function updateObjective() {
  if (!objective) return;
  const near = dist(objective, tank) < (objective.kind === 'pickup' ? PICKUP_RADIUS : DROPOFF_RADIUS);
  if (!near) return;

  if (objective.kind === 'pickup') {
    carryingPizza = true;
    showMessage('Pizza acquired! Deliver it to the drop zone.', 1600);
    spawnObjective('dropoff');
  } else {
    carryingPizza = false;
    pizzasDelivered++;
    score += DELIVERY_SCORE;
    if (missilesLeft < 9) missilesLeft++;
    showMessage(`Delivered! +${DELIVERY_SCORE} pts, +1 missile`, 1600);
    spawnObjective('pickup');
  }
}

function drawObjective() {
  if (!objective) return;
  const o = objective;
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.kind === 'pickup') {
    // pulsing ring + pizza slice icon
    const pulse = 1 + 0.12 * Math.sin(performance.now() / 220);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, PICKUP_RADIUS * pulse, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(12, 10);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(-3, 2, 2.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(4, 5, 2.5, 0, TAU); ctx.fill();
  } else {
    // drop zone: dashed square
    ctx.strokeStyle = '#5ad46a';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(-DROPOFF_RADIUS, -DROPOFF_RADIUS, DROPOFF_RADIUS * 2, DROPOFF_RADIUS * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(90, 212, 106, 0.15)';
    ctx.fillRect(-DROPOFF_RADIUS, -DROPOFF_RADIUS, DROPOFF_RADIUS * 2, DROPOFF_RADIUS * 2);
    ctx.fillStyle = '#5ad46a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DROP', 0, 4);
  }
  ctx.restore();
}

// ---------- tank ----------
function updateTank(dt) {
  const up = keys['KeyW'] || keys['ArrowUp'];
  const down = keys['KeyS'] || keys['ArrowDown'];
  const left = keys['KeyA'] || keys['ArrowLeft'];
  const right = keys['KeyD'] || keys['ArrowRight'];

  if (left) tank.angle -= TANK_TURN * dt;
  if (right) tank.angle += TANK_TURN * dt;

  let move = 0;
  if (up) move = TANK_SPEED;
  if (down) move = -TANK_SPEED * 0.6;
  tank.x = clamp(tank.x + Math.cos(tank.angle) * move * dt, 20, W - 20);
  tank.y = clamp(tank.y + Math.sin(tank.angle) * move * dt, 20, H - 20);

  tank.cooldown = Math.max(0, tank.cooldown - dt);
  if (keys['Space'] && tank.cooldown === 0) fireMissile();

  if (keys['KeyE']) {
    keys['KeyE'] = false; // consume so one press = one action
    updateObjective();
  }
}

function drawTank() {
  ctx.save();
  ctx.translate(tank.x, tank.y);
  ctx.rotate(tank.angle);

  // treads
  ctx.fillStyle = '#3a3f45';
  ctx.fillRect(-18, -16, 36, 7);
  ctx.fillRect(-18, 9, 36, 7);
  // hull
  ctx.fillStyle = '#6b7a3a';
  ctx.fillRect(-16, -11, 32, 22);
  // turret
  ctx.fillStyle = '#7d8f45';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, TAU);
  ctx.fill();
  // barrel
  ctx.fillStyle = '#4a5528';
  ctx.fillRect(6, -3, 20, 6);
  // pizza flag when carrying
  if (carryingPizza) {
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(-2, -14);
    ctx.lineTo(-6, -22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------- nuclear missiles ----------
function fireMissile() {
  if (tank.cooldown > 0) return;
  if (missilesLeft <= 0) {
    showMessage('Out of nukes! Deliver pizza to earn more.', 1200);
    return;
  }
  missilesLeft--;
  tank.cooldown = FIRE_COOLDOWN;
  missiles.push({
    x: tank.x + Math.cos(tank.angle) * 26,
    y: tank.y + Math.sin(tank.angle) * 26,
    angle: tank.angle,
    speed: MISSILE_SPEED,
    exploded: false,
  });
}

function explode(x, y, color = '#ff8c42', radius = 70) {
  explosions.push({ x, y, r: 6, maxR: radius, color });
}

function updateMissiles(dt) {
  for (const m of missiles) {
    if (m.exploded) continue;
    m.x += Math.cos(m.angle) * m.speed * dt;
    m.y += Math.sin(m.angle) * m.speed * dt;
    if (m.x < 0 || m.x > W || m.y < 0 || m.y > H) {
      m.exploded = true;
      explode(clamp(m.x, 0, W), clamp(m.y, 0, H), '#ff8c42', 55);
    }
  }
  missiles = missiles.filter(m => !m.exploded);
}

function drawMissiles() {
  for (const m of missiles) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    // flame trail
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-16 - Math.random() * 6, -3);
    ctx.lineTo(-16 - Math.random() * 6, 3);
    ctx.closePath();
    ctx.fill();
    // body
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-8, -3, 14, 6);
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.lineTo(12, 0);
    ctx.lineTo(6, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ---------- explosions ----------
function updateExplosions(dt) {
  for (const e of explosions) e.r += (e.maxR - e.r) * 8 * dt + 40 * dt;
  explosions = explosions.filter(e => e.r < e.maxR * 0.98);
}

function drawExplosions() {
  for (const e of explosions) {
    const t = e.r / e.maxR;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = (1 - t) * 0.6;
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

// ---------- drones, main loop, HUD wiring ----------

const DRONE_SPEED = 130;
const DRONE_TURN = 2.6;
const DRONE_COOLDOWN = 1.4;
const INTERCEPT_RANGE = 300;
const DRONE_SHOT_SPEED = 320;

let drones = [];
let droneShots = [];

function spawnDrones(n) {
  drones = [];
  for (let i = 0; i < n; i++) {
    const d = {
      x: rand(60, W - 60),
      y: rand(60, H - 60),
      angle: rand(0, TAU),
      wpX: rand(60, W - 60),
      wpY: rand(60, H - 60),
      cooldown: rand(0, DRONE_COOLDOWN),
      exploded: false,
    };
    drones.push(d);
  }
}

function updateDrones(dt) {
  for (const d of drones) {
    if (d.exploded) continue;
    d.cooldown = Math.max(0, d.cooldown - dt);

    // Find nearest live missile to intercept
    let target = null;
    let best = Infinity;
    for (const m of missiles) {
      if (m.exploded) continue;
      const dd = dist(d, m);
      if (dd < INTERCEPT_RANGE && dd < best) {
        best = dd;
        target = m;
      }
    }

    if (target) {
      // Chase the missile and shoot it down
      const desired = Math.atan2(target.y - d.y, target.x - d.x);
      d.angle = turnToward(d.angle, desired, DRONE_TURN * dt);
      d.x += Math.cos(d.angle) * DRONE_SPEED * 1.3 * dt;
      d.y += Math.sin(d.angle) * DRONE_SPEED * 1.3 * dt;

      const aimErr = Math.abs(angleDelta(d.angle, Math.atan2(target.y - d.y, target.x - d.x)));
      if (aimErr < 0.25 && d.cooldown === 0) {
        d.cooldown = DRONE_COOLDOWN;
        droneShots.push({
          x: d.x,
          y: d.y,
          vx: Math.cos(d.angle) * DRONE_SHOT_SPEED,
          vy: Math.sin(d.angle) * DRONE_SHOT_SPEED,
          life: 2,
        });
      }
    } else {
      // Patrol toward waypoint
      const desired = Math.atan2(d.wpY - d.y, d.wpX - d.x);
      d.angle = turnToward(d.angle, desired, DRONE_TURN * dt);
      d.x += Math.cos(d.angle) * DRONE_SPEED * dt;
      d.y += Math.sin(d.angle) * DRONE_SPEED * dt;
      if (dist(d, { x: d.wpX, y: d.wpY }) < 20) {
        d.wpX = rand(60, W - 60);
        d.wpY = rand(60, H - 60);
      }
    }

    d.x = clamp(d.x, 20, W - 20);
    d.y = clamp(d.y, 20, H - 20);
  }
  drones = drones.filter((d) => !d.exploded);

  // Drone bullets
  for (const s of droneShots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    for (const m of missiles) {
      if (!m.exploded && dist(s, m) < 14) {
        m.exploded = true;
        s.life = 0;
        explode(m.x, m.y, '#ff8c42', 40);
        showMessage('Drone shot down your nuke!', 1200);
      }
    }
    // Drone bullets also hurt the tank
    if (s.life > 0 && dist(s, tank) < 20) {
      s.life = 0;
      score = Math.max(0, score - 10);
      explode(tank.x, tank.y, '#ff4242', 30);
      showMessage('Hit by drone! -10 points', 1200);
    }
  }
  droneShots = droneShots.filter((s) => s.life > 0 && s.x > 0 && s.x < W && s.y > 0 && s.y < H);
}

function drawDrones() {
  for (const d of drones) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    ctx.fillStyle = '#7bdff2';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, TAU);
    ctx.fill();
    // rotor arms
    ctx.strokeStyle = '#b8f2e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(12, 12);
    ctx.moveTo(12, -12);
    ctx.lineTo(-12, 12);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd23f';
  for (const s of droneShots) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, TAU);
    ctx.fill();
  }
}

// ---------- Main loop ----------

let lastTime = 0;

function endGame() {
  running = false;
  document.getElementById('finalPizzas').textContent = pizzasDelivered;
  document.getElementById('finalScore').textContent = score;
  document.getElementById('gameOverScreen').classList.remove('hidden');
}

function resetGame() {
  score = 0;
  pizzasDelivered = 0;
  missilesLeft = START_MISSILES;
  timeLeft = GAME_LENGTH;
  missiles = [];
  explosions = [];
  droneShots = [];
  tank.x = W / 2;
  tank.y = H / 2;
  tank.angle = -Math.PI / 2;
  spawnObjective('pickup');
  spawnDrones(3);
  syncHud();
}

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (running) {
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      syncHud();
      endGame();
    } else {
      updateTank(dt);
      updateObjective(dt);
      updateMissiles(dt);
      updateDrones(dt);
      updateExplosions(dt);
      syncHud();
    }
  }

  // Render
  ctx.clearRect(0, 0, W, H);
  drawGrid();
  drawObjective();
  drawTank();
  drawMissiles();
  drawDrones();
  drawExplosions();

  requestAnimationFrame(frame);
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}

// ---------- Start / restart ----------

function startGame() {
  document.getElementById('startScreen').classList.add('hidden');
  document.getElementById('gameOverScreen').classList.add('hidden');
  resetGame();
  running = true;
}

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

requestAnimationFrame((t) => {
  lastTime = t;
  requestAnimationFrame(frame);
});