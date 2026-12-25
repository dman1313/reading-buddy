// Headless smoke test: stub the DOM, load game.js, simulate a full game.
import { readFileSync } from 'node:fs';

const elements = {};
function makeEl(id) {
  return elements[id] ??= {
    id, textContent: '', classList: { add(){}, remove(){}, contains(){ return false; } },
    width: 960, height: 600, style: {},
    getContext: () => ctxStub,
    addEventListener(type, fn) { (this._h ??= {})[type] = fn; },
  };
}
const ctxStub = new Proxy({}, { get: (t, p) => {
  if (p === 'canvas') return makeEl('gameCanvas');
  return typeof p === 'string' ? (() => {}) : undefined;
}, set: () => true });

globalThis.document = { getElementById: makeEl };
globalThis.addEventListener = () => {}; // window keydown/keyup listeners
globalThis.removeEventListener = () => {};
globalThis.window = globalThis;
globalThis.requestAnimationFrame = () => {}; // we drive frame() manually
globalThis.performance = { now: () => tNow };
let tNow = 0;

const src = readFileSync(new URL('./game.js', import.meta.url), 'utf8');
const mod = new Function(src + '\n;return { keys, tank, get missiles() { return missiles; }, get objective() { return objective; }, drones: () => drones, state: () => ({ running, pizzasDelivered, missilesLeft, timeLeft, score, carryingPizza }), startGame, frame, fireMissile, spawnObjective, endGame, resetGame };')();

const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };

// --- Start game ---
mod.startGame();
let s = mod.state();
assert(s.running && s.timeLeft === 60 && s.missilesLeft === 5 && s.score === 0, 'initial state');
assert(mod.objective && mod.objective.kind === 'pickup', 'starts with pickup objective');

// --- Movement: hold W for 1 simulated second ---
mod.keys['KeyW'] = true;
for (let i = 0; i < 60; i++) { tNow += 16.7; mod.frame(tNow); }
mod.keys['KeyW'] = false;
assert(mod.tank.y < 300 || mod.tank.x !== 480 || mod.tank.y !== 300, 'tank moved');
assert(mod.state().timeLeft < 60 && mod.state().timeLeft > 58, 'timer ticking');

// --- Fire nuke ---
const before = mod.missiles.length;
mod.fireMissile();
assert(mod.missiles.length === before + 1, 'missile fired');
assert(mod.state().missilesLeft === 4, 'ammo decremented');
mod.fireMissile(); // cooldown should block this
assert(mod.missiles.length === before + 1, 'cooldown blocks second shot');

// --- Teleport onto pickup, press E ---
mod.spawnObjective('pickup');
mod.objective.x = mod.tank.x; mod.objective.y = mod.tank.y;
mod.keys['KeyE'] = true; tNow += 16.7; mod.frame(tNow); mod.keys['KeyE'] = false;
assert(mod.state().carryingPizza, 'pizza picked up');
assert(mod.objective.kind === 'dropoff', 'objective becomes dropoff');

// --- Deliver ---
mod.objective.x = mod.tank.x; mod.objective.y = mod.tank.y;
mod.keys['KeyE'] = true; tNow += 16.7; mod.frame(tNow); mod.keys['KeyE'] = false;
assert(!mod.state().carryingPizza, 'pizza delivered');
assert(mod.state().pizzasDelivered === 1, 'delivery counted');
assert(mod.state().score >= 100, 'score awarded');
assert(mod.state().missilesLeft <= 9, 'missile reward capped');

// --- Run out the clock ---
let guard = 0;
while (mod.state().running && guard++ < 10000) { tNow += 100; mod.frame(tNow); }
assert(!mod.state().running, 'game ends when timer expires');
assert(elements.finalScore.textContent !== '' && elements.finalPizzas.textContent !== '', 'game over screen populated');

// --- Restart ---
mod.resetGame();
s = mod.state();
assert(s.timeLeft === 60 && s.missilesLeft === 5 && s.score === 0 && s.pizzasDelivered === 0, 'reset works');

console.log('SMOKE TEST PASSED');