import { readFileSync } from 'fs';
const src = readFileSync(new URL('./game.js', import.meta.url), 'utf8');

// minimal stubs like the smoke test
const elements = {};
const elStub = () => ({ classList: { add(){}, remove(){}, contains(){ return false; } }, textContent: '', style: {}, width: 960, height: 600, addEventListener(){}, getContext: () => new Proxy({}, { get: () => () => {} }) });
globalThis.document = { getElementById: (id) => (elements[id] ||= elStub()), querySelector: () => null };
globalThis.window = { addEventListener(){} };
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
let tNow = 0;
globalThis.performance = { now: () => tNow };
globalThis.requestAnimationFrame = () => {};

const mod = new Function(src + '\n;return { keys, tank, get missiles(){return missiles;}, drones: () => drones, state: () => ({running, timeLeft}), startGame, frame, fireMissile, spawnObjective };')();

mod.startGame();
// park tank, freeze a drone right above it, fire a nuke straight up toward it
const d = mod.drones()[0];
d.x = mod.tank.x; d.y = mod.tank.y - 200; d.wpX = d.x; d.wpY = d.y;
mod.tank.cooldown = 0;
mod.fireMissile();
console.log('missile fired:', mod.missiles.length === 1);

let missileKilled = false;
let droneFired = false;
for (let i = 0; i < 300 && mod.state().running; i++) {
  tNow += 16.7;
  const before = mod.missiles.length;
  mod.frame(tNow);
  if (mod.missiles.length < before) missileKilled = true;
  if (d.cooldown > 0) droneFired = true;
}
console.log('drone engaged (missile destroyed mid-flight):', missileKilled || mod.missiles.length === 0);
console.log('drone fired its intercept shot during run:', droneFired);