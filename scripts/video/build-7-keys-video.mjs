#!/usr/bin/env node
/*
 * Build "The 7 Keys to Comprehension" explainer video.
 *
 * The frames are plain HTML/CSS rendered by Chromium, the narration is macOS
 * `say`, and ffmpeg adds gentle motion, a quiet music bed, transitions and
 * burned-in captions. Outputs:
 *   assets/video/7-keys-of-comprehension.mp4
 *   assets/video/7-keys-of-comprehension-poster.jpg
 *   assets/video/7-keys-of-comprehension.srt
 *
 * Run: node scripts/video/build-7-keys-video.mjs
 * Preview frames only: VIDEO_PREVIEW=1 node scripts/video/build-7-keys-video.mjs
 *
 * Local requirements: Google Chrome, ffmpeg/ffprobe, macOS say, and puppeteer-core
 * (set PUPPETEER_PATH if it is not in the default local node_modules path).
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_PATH || '/Users/dwayneprimeau/.local/lib/node_modules/puppeteer-core');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT_DIR = path.join(ROOT, 'assets', 'video');
const PREVIEW = process.env.VIDEO_PREVIEW === '1';
const KEEP_TMP = process.env.KEEP_TMP === '1';
const VOICE = process.env.VIDEO_VOICE || 'Samantha';
const RATE = Number(process.env.VIDEO_RATE || 155);
const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;
const XFADE = 0.45;
const LEAD = 0.35;
const TAIL = 0.85;

const KEY_ICONS = {
  images: 'i-key-images',
  background: 'i-key-background',
  questions: 'i-key-questions',
  inferences: 'i-key-inferences',
  importance: 'i-key-importance',
  synthesis: 'i-key-synthesis',
  fixup: 'i-key-fixup',
};

const SCENES = [
  {
    id: 'intro',
    type: 'intro',
    narration: 'The Seven Keys to Comprehension. Seven thinking moves that help every reader understand a book. Based on the book by Susan Zimmermann and Chryse Hutchins.',
    caption: 'The 7 Keys to Comprehension. Seven thinking moves for every reader. Based on the book by Susan Zimmermann and Chryse Hutchins.',
  },
  {
    id: 'cycle',
    type: 'cycle',
    narration: 'Good readers think before, during, and after reading. Watch how the seven keys work across the whole reading cycle.',
    caption: 'Good readers think before, during, and after reading. Watch how the seven keys work across the whole reading cycle.',
  },
  {
    id: 'key-1',
    type: 'key',
    number: 1,
    keyId: 'images',
    title: 'Create mental images',
    lead: 'Turn the words into a movie in your mind.',
    tryIt: 'What do you see, hear, and feel?',
    tone: 'yellow',
    narration: 'Key one: create mental images. Turn the words into a movie in your mind. What do you see, hear, and feel?',
    caption: 'Key one: create mental images. Turn the words into a movie in your mind. What do you see, hear, and feel?',
  },
  {
    id: 'key-2',
    type: 'key',
    number: 2,
    keyId: 'background',
    title: 'Use background knowledge',
    lead: 'Link new ideas to what you already know.',
    tryIt: 'What does this remind you of?',
    tone: 'blue',
    narration: 'Key two: use background knowledge. Link what is new to what you already know. What does this remind you of?',
    caption: 'Key two: use background knowledge. Link what is new to what you already know. What does this remind you of?',
  },
  {
    id: 'key-3',
    type: 'key',
    number: 3,
    keyId: 'questions',
    title: 'Ask questions',
    lead: 'Wonder while you read.',
    tryIt: 'Who? What? Why? What does this word mean?',
    tone: 'coral',
    narration: 'Key three: ask questions. Wonder while you read. Who? What? Why? What does this word mean?',
    caption: 'Key three: ask questions. Wonder while you read. Who? What? Why? What does this word mean?',
  },
  {
    id: 'key-4',
    type: 'key',
    number: 4,
    keyId: 'inferences',
    title: 'Make inferences',
    lead: 'Use clues to figure out what the book does not say.',
    tryIt: 'What do you think is really going on?',
    tone: 'sand',
    narration: 'Key four: make inferences. Use clues in the words and pictures to figure out what the book does not say. What do you think is really going on?',
    caption: 'Key four: make inferences. Use clues in the words and pictures to figure out what the book does not say. What do you think is really going on?',
  },
  {
    id: 'key-5',
    type: 'key',
    number: 5,
    keyId: 'importance',
    title: 'Determine the most important ideas',
    lead: 'Find the big ideas and the details that matter most.',
    tryIt: 'What is this part really about?',
    tone: 'yellow',
    longTitle: true,
    narration: 'Key five: determine the most important ideas. Look for the big ideas and the details that matter most. What is this part really about?',
    caption: 'Key five: determine the most important ideas. Look for the big ideas and the details that matter most. What is this part really about?',
  },
  {
    id: 'key-6',
    type: 'key',
    number: 6,
    keyId: 'synthesis',
    title: 'Synthesize information',
    lead: 'Put the pieces together.',
    tryIt: 'How do the ideas connect? How has your thinking changed?',
    tone: 'mint',
    narration: 'Key six: synthesize information. Put the pieces together. How do the ideas connect? How has your thinking changed?',
    caption: 'Key six: synthesize information. Put the pieces together. How do the ideas connect? How has your thinking changed?',
  },
  {
    id: 'key-7',
    type: 'key',
    number: 7,
    keyId: 'fixup',
    title: 'Use fix-up strategies',
    lead: 'When reading gets tricky, try a fix-up move.',
    tryIt: 'Back up. Reread. Slow down. Ask for help.',
    tone: 'blue',
    narration: 'Key seven: use fix-up strategies. Every reader gets stuck sometimes. Back up. Reread. Slow down. Ask for help. Then keep going.',
    caption: 'Key seven: use fix-up strategies. Every reader gets stuck sometimes. Back up. Reread. Slow down. Ask for help. Then keep going.',
  },
  {
    id: 'recap-1',
    type: 'recap',
    active: [1, 2, 3, 4],
    narration: 'Make pictures. Link to what you know. Ask questions. Make inferences.',
    caption: 'Make pictures. Link to what you know. Ask questions. Make inferences.',
  },
  {
    id: 'recap-2',
    type: 'recap',
    active: [5, 6, 7],
    narration: 'Find the big ideas. Put the pieces together. Fix it up when it gets tricky. Seven keys, one great reader.',
    caption: 'Find the big ideas. Put the pieces together. Fix it up when it gets tricky. Seven keys, one great reader.',
  },
  {
    id: 'outro',
    type: 'outro',
    narration: 'Try the seven keys today with Reading Buddy. Read, think, and talk about your book. Happy reading!',
    caption: 'Try the seven keys today with Reading Buddy. Read, think, and talk about your book. Happy reading!',
  },
];

const RECAP_KEYS = [
  { n: 1, label: 'Mental images', tone: 'yellow' },
  { n: 2, label: 'Background knowledge', tone: 'blue' },
  { n: 3, label: 'Ask questions', tone: 'coral' },
  { n: 4, label: 'Make inferences', tone: 'sand' },
  { n: 5, label: 'Important ideas', tone: 'yellow' },
  { n: 6, label: 'Synthesize', tone: 'mint' },
  { n: 7, label: 'Fix-up strategies', tone: 'blue' },
];

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function dataUri(file, mime) {
  const bytes = await readFile(file);
  return 'data:' + mime + ';base64,' + bytes.toString('base64');
}

async function loadAssets() {
  const tokensRaw = await readFile(path.join(ROOT, 'tokens.css'), 'utf8');
  const font500 = await dataUri(path.join(ROOT, 'assets/fonts/chillax-500.woff2'), 'font/woff2');
  const font600 = await dataUri(path.join(ROOT, 'assets/fonts/chillax-600.woff2'), 'font/woff2');
  const grain = await dataUri(path.join(ROOT, 'assets/grain.png'), 'image/png');
  const fibre = await dataUri(path.join(ROOT, 'assets/fibre.png'), 'image/png');
  const tokens = tokensRaw
    .replaceAll('./assets/fonts/chillax-500.woff2', font500)
    .replaceAll('./assets/fonts/chillax-600.woff2', font600)
    .replaceAll('./assets/grain.png', grain)
    .replaceAll('./assets/fibre.png', fibre);
  const indexHtml = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  const defsMatch = indexHtml.match(/<svg class="svg-defs"[\s\S]*?<\/svg>/);
  if (!defsMatch) throw new Error('Could not find the shared SVG artwork in index.html');
  return { tokens, svgDefs: defsMatch[0].replace('<svg class="svg-defs"', '<svg class="svg-defs video-defs"') };
}

const VIDEO_CSS = `
html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: var(--color-paper); }
body { font-family: var(--font-display); color: var(--color-ink); }
.video-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.frame {
  position: relative;
  width: ${WIDTH}px;
  height: ${HEIGHT}px;
  overflow: hidden;
  background: var(--grain), var(--fibre), var(--color-paper);
}
.frame::before {
  content: "";
  position: absolute;
  left: -4%;
  right: -4%;
  bottom: -40px;
  height: 240px;
  background: var(--grain), var(--fibre), var(--color-hill-1);
  clip-path: polygon(0 26%, 5% 20%, 11% 24%, 17% 17%, 24% 22%, 31% 14%, 39% 20%, 47% 13%, 55% 19%, 63% 12%, 71% 18%, 79% 13%, 87% 20%, 94% 16%, 100% 22%, 100% 100%, 0 100%);
}
.frame::after {
  content: "";
  position: absolute;
  left: -4%;
  right: -4%;
  bottom: -58px;
  height: 200px;
  background: var(--grain), var(--fibre), var(--color-hill-2);
  clip-path: polygon(0 30%, 6% 24%, 13% 28%, 21% 20%, 29% 25%, 37% 18%, 46% 24%, 55% 17%, 64% 23%, 73% 16%, 82% 22%, 91% 17%, 100% 24%, 100% 100%, 0 100%);
}
.topbar {
  position: absolute;
  top: 48px;
  left: 96px;
  right: 96px;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.brand { display: flex; align-items: center; gap: 16px; }
.brand-mark { width: 62px; height: 62px; filter: drop-shadow(0 3px 0 var(--color-edge)); }
.brand-name { font-size: 34px; font-weight: 600; letter-spacing: -0.025em; line-height: 1; }
.tag {
  display: inline-flex;
  align-items: center;
  min-height: 54px;
  padding: 0 26px;
  border: 2px solid var(--color-rule);
  border-radius: var(--radius-pill);
  background-color: var(--color-card);
  font-size: 24px;
  font-weight: 500;
  color: var(--color-ink-2);
  box-shadow: 0 3px 0 var(--color-edge);
}
.stage {
  position: absolute;
  top: 132px;
  left: 104px;
  right: 104px;
  bottom: 206px;
  z-index: 2;
}
.caption {
  position: absolute;
  left: 104px;
  right: 104px;
  bottom: 52px;
  z-index: 6;
  min-height: 124px;
  padding: 22px 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 28px;
  background-color: var(--color-ink);
  color: var(--color-paper);
  box-shadow: 0 8px 0 var(--color-accent);
  font-size: 37px;
  font-weight: 500;
  line-height: 1.28;
  text-align: center;
  letter-spacing: -0.01em;
}
.caption span { max-width: 1560px; text-wrap: balance; }

/* Intro and outro */
.hero {
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 54px;
  align-items: center;
}
.hero__copy { min-width: 0; }
.hero__title {
  margin: 0;
  max-width: 15ch;
  font-size: 118px;
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.04em;
}
.hero__title--outro { font-size: 106px; max-width: 14ch; }
.hero__sub {
  margin: 30px 0 0;
  max-width: 38ch;
  font-size: 40px;
  line-height: 1.3;
  color: var(--color-ink-2);
}
.hero__source {
  margin: 26px 0 0;
  padding-top: 22px;
  border-top: 2px solid var(--color-rule);
  max-width: 54ch;
  font-size: 26px;
  line-height: 1.35;
  color: var(--color-muted);
}
.hero__art { position: relative; height: 660px; display: grid; place-items: center; }
.paper-sheet {
  position: absolute;
  width: 610px;
  height: 600px;
  clip-path: polygon(0 3%, 7% 2%, 14% 3.5%, 22% 2%, 30% 3.8%, 38% 2.4%, 46% 3.7%, 54% 2.2%, 62% 3.6%, 70% 2.4%, 78% 3.8%, 86% 2.4%, 93% 3.6%, 100% 2.2%, 100% 97%, 93% 98.5%, 86% 97%, 78% 98.5%, 70% 97%, 62% 98.6%, 54% 97.2%, 46% 98.5%, 38% 97%, 30% 98.6%, 22% 97.2%, 14% 98.5%, 7% 97.3%, 0 98.5%);
}
.paper-sheet--blue { background: var(--grain), var(--fibre), var(--color-sugar); transform: translate(46px, 18px) rotate(4deg); }
.paper-sheet--yellow { background: var(--grain), var(--fibre), var(--color-accent); transform: translate(-18px, -8px) rotate(-3deg); }
.buddy { position: relative; z-index: 2; width: 440px; height: auto; transform: rotate(-2deg); filter: drop-shadow(10px 16px 0 var(--color-accent-deep)); }
.outro-keys { display: flex; gap: 12px; margin-top: 30px; }
.outro-keys span { width: 52px; height: 52px; display: grid; place-items: center; border: 2px solid var(--color-ink); border-radius: 16px; background-color: var(--color-card); box-shadow: 0 3px 0 var(--color-edge); }
.outro-keys svg { width: 30px; height: 30px; }
.outro-keys span:nth-child(1) { background-color: var(--color-accent); }
.outro-keys span:nth-child(2) { background-color: var(--color-sugar); }
.outro-keys span:nth-child(3) { background-color: var(--color-coral-soft); }
.outro-keys span:nth-child(4) { background-color: var(--color-paper-warm); }
.outro-keys span:nth-child(5) { background-color: var(--color-accent); }
.outro-keys span:nth-child(6) { background-color: var(--color-pear-soft); }
.outro-keys span:nth-child(7) { background-color: var(--color-sugar); }

/* Cycle overview */
.cycle { height: 100%; display: flex; flex-direction: column; justify-content: center; }
.cycle__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 48px; margin-bottom: 34px; }
.cycle__head h1 { margin: 0; max-width: 21ch; font-size: 76px; font-weight: 600; line-height: 1.02; letter-spacing: -0.035em; }
.cycle__head p { margin: 0 0 6px; max-width: 28ch; font-size: 28px; line-height: 1.35; color: var(--color-ink-2); }
.cycle-grid { display: grid; grid-template-columns: 1.04fr 0.92fr 1.04fr; gap: 26px; }
.cycle-card {
  display: grid;
  grid-template-columns: 184px minmax(0, 1fr);
  gap: 18px;
  align-items: center;
  padding: 22px 20px;
  border: 2px solid var(--color-rule);
  border-top: 8px solid var(--color-accent);
  border-radius: 30px;
  background: var(--grain), var(--fibre), var(--color-card);
  box-shadow: 0 6px 0 var(--color-edge);
}
.cycle-card:nth-child(2) { border-top-color: var(--color-accent-2); }
.cycle-card:nth-child(3) { border-top-color: var(--color-mint-deep); }
.cycle-card__art { display: grid; place-items: center; height: 170px; border-radius: 22px; background: var(--grain), var(--fibre), var(--color-paper-warm); overflow: hidden; }
.cycle-card__art svg { width: 100%; height: 100%; }
.cycle-card h2 { margin: 0; font-size: 36px; font-weight: 600; line-height: 1.05; letter-spacing: -0.025em; }
.cycle-card p { margin: 8px 0 0; font-size: 24px; line-height: 1.35; color: var(--color-ink-2); }
.cycle-card__keys { padding-top: 10px; border-top: 1px dashed var(--color-edge); font-size: 20px; font-weight: 600; line-height: 1.35; color: var(--color-muted); }
.cycle-card__keys span { white-space: nowrap; }
.cycle-card__keys span + span::before { content: " "; }

/* Key scenes */
.key-scene {
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);
  gap: 46px;
  align-items: center;
}
.key-copy { min-width: 0; padding-bottom: 8px; }
.key-badge {
  display: inline-flex;
  align-items: center;
  min-height: 52px;
  padding: 0 24px;
  border: 2px solid var(--color-ink);
  border-radius: var(--radius-pill);
  background-color: var(--color-card);
  box-shadow: 0 4px 0 var(--color-edge);
  font-size: 25px;
  font-weight: 600;
  line-height: 1;
}
.key-title {
  margin: 26px 0 0;
  max-width: 14ch;
  font-size: 96px;
  font-weight: 600;
  line-height: 0.99;
  letter-spacing: -0.04em;
  overflow-wrap: break-word;
}
.key-title--long { max-width: 15ch; font-size: 78px; line-height: 1.02; }
.key-lead { margin: 26px 0 0; max-width: 26ch; font-size: 38px; line-height: 1.3; color: var(--color-ink-2); }
.try {
  display: flex;
  align-items: center;
  gap: 18px;
  max-width: 760px;
  margin-top: 34px;
  padding: 18px 22px;
  border: 2px solid var(--color-ink);
  border-radius: 22px;
  background: var(--grain), var(--fibre), var(--color-card);
  box-shadow: 0 5px 0 var(--color-edge);
}
.try__label {
  flex: none;
  display: inline-flex;
  align-items: center;
  min-height: 42px;
  padding: 0 16px;
  border-radius: var(--radius-pill);
  background-color: var(--color-accent);
  color: var(--color-accent-ink);
  font-size: 23px;
  font-weight: 600;
  line-height: 1;
}
.try p { margin: 0; font-size: 29px; font-weight: 500; line-height: 1.28; }
.key-art { position: relative; height: 640px; display: grid; place-items: center; }
.key-art__blob {
  position: absolute;
  width: 560px;
  height: 560px;
  border-radius: 46% 54% 43% 57% / 53% 45% 55% 47%;
  background: var(--grain), var(--fibre), var(--tone-soft);
  border: 4px solid var(--tone-line);
  transform: rotate(-5deg);
}
.key-art__sheet {
  position: relative;
  z-index: 2;
  width: 520px;
  height: 500px;
  display: grid;
  place-items: center;
  border: 6px solid var(--color-ink);
  border-radius: 44px;
  background: var(--grain), var(--fibre), var(--tone-card);
  box-shadow: 22px 24px 0 var(--tone-shadow);
  transform: rotate(2.5deg);
}
.key-art__icon { width: 320px; height: 320px; color: var(--color-ink); }
.key-art__tag {
  position: absolute;
  z-index: 3;
  top: 44px;
  right: 36px;
  width: 88px;
  height: 88px;
  display: grid;
  place-items: center;
  border: 5px solid var(--color-ink);
  border-radius: 50%;
  background-color: var(--color-card);
  font-size: 44px;
  font-weight: 600;
  line-height: 1;
  box-shadow: 6px 7px 0 var(--color-ink);
  transform: rotate(6deg);
}
.key-art__spark { position: absolute; z-index: 3; width: 74px; height: 74px; left: 24px; top: 48px; color: var(--color-ink); transform: rotate(-12deg); }
.key-art__dot { position: absolute; z-index: 3; width: 40px; height: 40px; right: 44px; bottom: 36px; border-radius: 50%; border: 4px solid var(--color-ink); background-color: var(--tone-dot); }
.key-art__star { position: absolute; z-index: 3; width: 60px; height: 60px; left: 58px; bottom: 62px; }
.tone-yellow { --tone-soft: var(--color-accent); --tone-line: var(--color-accent-deep); --tone-card: var(--color-accent); --tone-shadow: var(--color-accent-deep); --tone-dot: var(--color-accent-2); }
.tone-blue { --tone-soft: var(--color-sugar); --tone-line: var(--color-accent-2); --tone-card: var(--color-sugar); --tone-shadow: var(--color-accent-2); --tone-dot: var(--color-accent); }
.tone-coral { --tone-soft: var(--color-coral-soft); --tone-line: var(--color-accent-3); --tone-card: var(--color-coral-soft); --tone-shadow: var(--color-accent-3); --tone-dot: var(--color-accent); }
.tone-sand { --tone-soft: var(--color-paper-warm); --tone-line: var(--color-kraft); --tone-card: var(--color-paper-warm); --tone-shadow: var(--color-kraft); --tone-dot: var(--color-accent-3); }
.tone-mint { --tone-soft: var(--color-pear-soft); --tone-line: var(--color-pear-deep); --tone-card: var(--color-pear-soft); --tone-shadow: var(--color-pear-deep); --tone-dot: var(--color-accent-2); }

/* Recap */
.recap { height: 100%; display: flex; flex-direction: column; justify-content: center; }
.recap__head { text-align: center; margin-bottom: 30px; }
.recap__head h1 { margin: 0; font-size: 82px; font-weight: 600; line-height: 1.02; letter-spacing: -0.04em; }
.recap__head p { margin: 12px 0 0; font-size: 30px; color: var(--color-ink-2); }
.recap-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
.recap-tile {
  position: relative;
  min-height: 360px;
  padding: 24px 16px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 14px;
  border: 2px solid var(--color-rule);
  border-radius: 28px;
  background: var(--grain), var(--fibre), var(--color-card);
  color: var(--color-muted);
  box-shadow: 0 5px 0 var(--color-edge);
}
.recap-tile__num { font-size: 22px; font-weight: 600; line-height: 1; color: var(--color-muted); }
.recap-tile__icon { width: 92px; height: 92px; color: var(--color-muted); }
.recap-tile__label { font-size: 26px; font-weight: 600; line-height: 1.18; }
.recap-tile__check { width: 34px; height: 34px; margin-top: auto; color: var(--color-pear-deep); }
.recap-tile.is-focus { border: 4px solid var(--color-ink); background: var(--grain), var(--fibre), var(--tile-soft); color: var(--color-ink); box-shadow: 0 8px 0 var(--tile-shadow); transform: translateY(-8px) rotate(-1.2deg); }
.recap-tile.is-focus:nth-child(even) { transform: translateY(-8px) rotate(1.2deg); }
.recap-tile.is-focus .recap-tile__num, .recap-tile.is-focus .recap-tile__icon { color: var(--color-ink); }
.recap-tile.is-done { border-color: var(--color-mint-deep); background: var(--grain), var(--fibre), var(--color-pear-soft); color: var(--color-ink-2); }
.recap-tile.is-done .recap-tile__num, .recap-tile.is-done .recap-tile__icon { color: var(--color-ink); }
.recap-tile.tile-yellow { --tile-soft: var(--color-accent); --tile-shadow: var(--color-accent-deep); }
.recap-tile.tile-blue { --tile-soft: var(--color-sugar); --tile-shadow: var(--color-accent-2); }
.recap-tile.tile-coral { --tile-soft: var(--color-coral-soft); --tile-shadow: var(--color-accent-3); }
.recap-tile.tile-sand { --tile-soft: var(--color-paper-warm); --tile-shadow: var(--color-kraft); }
.recap-tile.tile-mint { --tile-soft: var(--color-pear-soft); --tile-shadow: var(--color-pear-deep); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;

function topbarHtml() {
  return `
    <header class="topbar">
      <div class="brand">
        <svg class="brand-mark" viewBox="0 0 120 120" aria-hidden="true"><use href="#buddy-face-art"/></svg>
        <span class="brand-name">Reading Buddy</span>
      </div>
      <span class="tag">7 Keys to Comprehension</span>
    </header>`;
}

function captionHtml(scene, poster) {
  if (poster) return '';
  return `<div class="caption"><span>${esc(scene.caption)}</span></div>`;
}

function buddyArt() {
  return `
    <div class="hero__art" aria-hidden="true">
      <div class="paper-sheet paper-sheet--blue"></div>
      <div class="paper-sheet paper-sheet--yellow"></div>
      <svg class="buddy" viewBox="-50 0 360 330"><use href="#buddy-art"/></svg>
    </div>`;
}

function introHtml(scene, poster) {
  return `
  <div class="stage">
    <div class="hero">
      <div class="hero__copy">
        <h1 class="hero__title">The 7 Keys to Comprehension</h1>
        <p class="hero__sub">Seven thinking moves for every reader.</p>
        <p class="hero__source">Based on the book by Susan Zimmermann and Chryse Hutchins</p>
      </div>
      ${buddyArt()}
    </div>
  </div>
  ${captionHtml(scene, poster)}`;
}

function outroHtml(scene) {
  return `
  <div class="stage">
    <div class="hero">
      <div class="hero__copy">
        <h1 class="hero__title hero__title--outro">Try the 7 keys with Reading Buddy</h1>
        <p class="hero__sub">Read, think, and talk about your book.</p>
        <div class="outro-keys" aria-hidden="true">
          ${Object.values(KEY_ICONS).map((icon) => `<span><svg viewBox="0 0 24 24"><use href="#${icon}"/></svg></span>`).join('')}
        </div>
      </div>
      ${buddyArt()}
    </div>
  </div>
  ${captionHtml(scene, false)}`;
}

function cycleHtml(scene) {
  const cards = [
    {
      art: 'art-cycle-before',
      title: 'Before reading',
      text: 'Think about what you already know. Ask a question.',
      keys: ['Background knowledge.', 'Ask questions.'],
    },
    {
      art: 'art-cycle-during',
      title: 'During reading',
      text: 'Make pictures. Notice important ideas. Fix up tricky parts.',
      keys: ['Mental images.', 'Important ideas.', 'Fix-up strategies.'],
    },
    {
      art: 'art-cycle-after',
      title: 'After reading',
      text: 'Make inferences. Put the pieces together. Share what you noticed.',
      keys: ['Inferences.', 'Synthesize.', 'Talk about it.'],
    },
  ];
  return `
  <div class="stage">
    <div class="cycle">
      <div class="cycle__head">
        <h1>Think before, during, and after reading</h1>
        <p>The seven keys work across the whole reading cycle.</p>
      </div>
      <div class="cycle-grid">
        ${cards.map((card) => `
          <article class="cycle-card">
            <div class="cycle-card__art" aria-hidden="true"><svg viewBox="0 0 160 120"><use href="#${card.art}"/></svg></div>
            <div>
              <h2>${esc(card.title)}</h2>
              <p>${esc(card.text)}</p>
              <p class="cycle-card__keys">${card.keys.map((key) => '<span>' + esc(key) + '</span>').join(' ')}</p>
            </div>
          </article>`).join('')}
      </div>
    </div>
  </div>
  ${captionHtml(scene, false)}`;
}

function keyHtml(scene) {
  const icon = KEY_ICONS[scene.keyId];
  return `
  <div class="stage">
    <div class="key-scene tone-${scene.tone}">
      <div class="key-copy">
        <span class="key-badge">Key ${scene.number} of 7</span>
        <h1 class="key-title${scene.longTitle ? ' key-title--long' : ''}">${esc(scene.title)}</h1>
        <p class="key-lead">${esc(scene.lead)}</p>
        <div class="try">
          <span class="try__label">Try it</span>
          <p>${esc(scene.tryIt)}</p>
        </div>
      </div>
      <div class="key-art" aria-hidden="true">
        <div class="key-art__blob"></div>
        <div class="key-art__sheet">
          <svg class="key-art__icon" viewBox="0 0 24 24"><use href="#${icon}"/></svg>
        </div>
        <span class="key-art__tag">${scene.number}</span>
        <svg class="key-art__spark" viewBox="0 0 24 24"><use href="#i-spark"/></svg>
        <svg class="key-art__star" viewBox="0 0 24 24" style="color: var(--tone-shadow)"><use href="#i-key-importance"/></svg>
        <span class="key-art__dot"></span>
      </div>
    </div>
  </div>
  ${captionHtml(scene, false)}`;
}

function recapHtml(scene) {
  const active = new Set(scene.active);
  const firstGroup = scene.active[0] <= 4;
  return `
  <div class="stage">
    <div class="recap">
      <div class="recap__head">
        <h1>Seven keys, one great reader</h1>
        <p>${firstGroup ? 'Keys 1 to 4' : 'Keys 5 to 7'}</p>
      </div>
      <div class="recap-grid">
        ${RECAP_KEYS.map((item) => {
          const focus = active.has(item.n);
          const done = !focus && !firstGroup;
          const stateClass = focus ? ' is-focus' : (done ? ' is-done' : ' is-next');
          return `
          <div class="recap-tile tile-${item.tone}${stateClass}">
            <span class="recap-tile__num">Key ${item.n}</span>
            <svg class="recap-tile__icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#${KEY_ICONS[Object.keys(KEY_ICONS)[item.n - 1]]}"/></svg>
            <span class="recap-tile__label">${esc(item.label)}</span>
            ${done ? '<svg class="recap-tile__check" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>' : ''}
          </div>`;
        }).join('')}
      </div>
    </div>
  </div>
  ${captionHtml(scene, false)}`;
}

function sceneBody(scene, poster) {
  if (scene.type === 'intro') return introHtml(scene, poster);
  if (scene.type === 'cycle') return cycleHtml(scene);
  if (scene.type === 'key') return keyHtml(scene);
  if (scene.type === 'recap') return recapHtml(scene);
  if (scene.type === 'outro') return outroHtml(scene);
  throw new Error('Unknown scene type ' + scene.type);
}

function buildHtml(assets, scene, options) {
  const opts = options || {};
  const poster = !!opts.poster;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(scene.id)}</title>
<style>${assets.tokens}</style>
<style>${VIDEO_CSS}</style>
</head>
<body>
${assets.svgDefs}
<div class="frame">
  ${topbarHtml()}
  ${sceneBody(scene, poster)}
</div>
</body>
</html>`;
}

function run(command, args, options) {
  const result = spawnSync(command, args, { encoding: 'utf8', ...options });
  if (result.status !== 0) {
    throw new Error(command + ' failed (' + result.status + '): ' + (result.stderr || result.stdout || '').trim());
  }
  return result;
}

function probeDuration(file) {
  const result = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  const value = Number(String(result.stdout).trim());
  if (!Number.isFinite(value) || value <= 0) throw new Error('Bad duration for ' + file);
  return value;
}

async function renderFrames(assets, tmpDir) {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  const frames = [];
  for (let i = 0; i < SCENES.length; i += 1) {
    const scene = SCENES[i];
    const html = buildHtml(assets, scene);
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const file = path.join(tmpDir, 'frame-' + String(i).padStart(2, '0') + '.png');
    await page.screenshot({ path: file, type: 'png' });
    frames.push(file);
    console.log('frame', String(i + 1).padStart(2, '0'), scene.id);
  }
  // Extra poster frame without the caption band.
  const intro = SCENES[0];
  await page.setContent(buildHtml(assets, intro, { poster: true }), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const posterPng = path.join(tmpDir, 'poster.png');
  await page.screenshot({ path: posterPng, type: 'png' });
  await browser.close();
  return { frames, posterPng };
}

function synthesizeMusic(file, seconds, sampleRate) {
  const sr = sampleRate || 44100;
  const totalSamples = Math.ceil((seconds + 0.5) * sr);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const chords = [
    [130.81, 164.81, 196.0, 261.63], // C
    [110.0, 130.81, 164.81, 220.0], // Am
    [87.31, 130.81, 174.61, 220.0], // F
    [98.0, 146.83, 196.0, 246.94], // G
  ];
  const chordLen = 6.4;
  const chordStep = 4.8;

  // Gentle pad with sparse bell-like plucks on chord tones.
  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sr;
    const chordPos = (t % (chordStep * chords.length));
    const cIndex = Math.floor(chordPos / chordStep) % chords.length;
    const local = chordPos - Math.floor(chordPos / chordStep) * chordStep;
    const chord = chords[cIndex];
    let l = 0;
    let r = 0;
    const padEnv = Math.min(1, local / 1.1) * Math.min(1, Math.max(0, (chordLen - local) / 1.5));
    chord.forEach((freq, index) => {
      const pan = (index - 1.5) / 3;
      const sample = (Math.sin(2 * Math.PI * freq * t) * 0.86
        + Math.sin(2 * Math.PI * freq * 2.003 * t + index) * 0.1
        + Math.sin(2 * Math.PI * freq * 0.499 * t) * 0.04) * 0.034 * padEnv;
      l += sample * (1 - pan * 0.3);
      r += sample * (1 + pan * 0.3);
    });
    const plucks = [
      { at: 0.0, tone: 2, amp: 0.036, pan: -0.4, decay: 2.1 },
      { at: 2.4, tone: 3, amp: 0.032, pan: 0.4, decay: 2.4 },
      { at: 3.6, tone: 4, amp: 0.017, pan: 0.1, decay: 2.8 },
    ];
    plucks.forEach((pluck) => {
      const age = local - pluck.at;
      if (age < 0) return;
      const env = Math.exp(-age * pluck.decay) * Math.min(1, age / 0.012);
      const freq = chord[Math.min(3, pluck.tone - 2)] * 2;
      const sample = Math.sin(2 * Math.PI * freq * age) * pluck.amp * env;
      l += sample * (1 - pluck.pan * 0.35);
      r += sample * (1 + pluck.pan * 0.35);
    });
    left[i] = l;
    right[i] = r;
  }

  const data = Buffer.alloc(totalSamples * 4);
  for (let i = 0; i < totalSamples; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    data.writeInt16LE(Math.round(l * 32767), i * 4);
    data.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sr, 24);
  header.writeUInt32LE(sr * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function srtTime(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const rest = ms % 1000;
  const pad = (n, w) => String(n).padStart(w, '0');
  return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + ',' + pad(rest, 3);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'reading-buddy-video-'));
  console.log('Working in', tmpDir);
  const assets = await loadAssets();
  try {
    const { frames, posterPng } = await renderFrames(assets, tmpDir);
    if (PREVIEW) {
      const previewDir = path.join(OUT_DIR, 'preview');
      await mkdir(previewDir, { recursive: true });
      for (let i = 0; i < frames.length; i += 1) {
        await copyFile(frames[i], path.join(previewDir, SCENES[i].id + '.png'));
      }
      console.log('Preview frames written to', previewDir);
      return;
    }

    // Narration clips and timings
    const clips = [];
    for (let i = 0; i < SCENES.length; i += 1) {
      const scene = SCENES[i];
      const aiff = path.join(tmpDir, 'voice-' + String(i).padStart(2, '0') + '.aiff');
      run('say', ['-v', VOICE, '-r', String(RATE), '-o', aiff, scene.narration]);
      const speech = probeDuration(aiff);
      clips.push({ aiff, speech });
      console.log('voice', String(i + 1).padStart(2, '0'), scene.id, speech.toFixed(2) + 's');
    }

    const durations = clips.map((clip) => Number((LEAD + clip.speech + TAIL).toFixed(3)));
    const starts = [];
    let cursor = 0;
    for (let i = 0; i < durations.length; i += 1) {
      starts.push(Number(cursor.toFixed(3)));
      cursor += durations[i] - XFADE;
    }
    const total = Number((cursor + XFADE).toFixed(3));

    // SRT and timings file
    const srt = SCENES.map((scene, i) => [
      String(i + 1),
      srtTime(starts[i] + LEAD) + ' --> ' + srtTime(starts[i] + LEAD + clips[i].speech),
      scene.caption,
      '',
    ].join('\n')).join('\n');
    await writeFile(path.join(OUT_DIR, '7-keys-of-comprehension.srt'), srt, 'utf8');

    // Music bed
    const musicWav = path.join(tmpDir, 'music.wav');
    await writeFile(musicWav, synthesizeMusic(null, total + 1, 48000));

    // Poster JPG
    run('ffmpeg', [
      '-y', '-loglevel', 'error', '-i', posterPng,
      '-q:v', '3', path.join(OUT_DIR, '7-keys-of-comprehension-poster.jpg'),
    ]);

    // Build ffmpeg inputs
    const args = ['-y', '-loglevel', 'warning', '-stats'];
    for (const frame of frames) {
      args.push('-i', frame);
    }
    for (const clip of clips) {
      args.push('-i', clip.aiff);
    }
    args.push('-i', musicWav);

    const filters = [];
    for (let i = 0; i < SCENES.length; i += 1) {
      const framesTotal = Math.max(2, Math.ceil(durations[i] * FPS));
      const zoomIn = i % 2 === 0;
      const zoomExpr = zoomIn
        ? '1+0.045*on/' + (framesTotal - 1)
        : '1.045-0.045*on/' + (framesTotal - 1);
      filters.push(
        '[' + i + ':v]scale=3840:2160:flags=lanczos,'
        + "zoompan=z='" + zoomExpr + "':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
        + ':d=' + framesTotal + ':s=' + WIDTH + 'x' + HEIGHT + ':fps=' + FPS + ','
        + 'trim=duration=' + durations[i] + ',setpts=PTS-STARTPTS,format=yuv420p[v' + i + ']'
      );
    }
    let lastVideo = 'v0';
    for (let i = 1; i < SCENES.length; i += 1) {
      const offset = Number((starts[i]).toFixed(3));
      const label = 'vx' + i;
      filters.push('[' + lastVideo + '][v' + i + ']xfade=transition=fade:duration=' + XFADE + ':offset=' + offset + '[' + label + ']');
      lastVideo = label;
    }
    filters.push('[' + lastVideo + ']fade=t=in:st=0:d=0.5,fade=t=out:st=' + Number((total - 0.8).toFixed(3)) + ':d=0.8,format=yuv420p[vout]');

    const audioLabels = [];
    for (let i = 0; i < SCENES.length; i += 1) {
      const delayMs = Math.round((starts[i] + LEAD) * 1000);
      filters.push(
        '[' + (SCENES.length + i) + ':a]aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11,'
        + 'aformat=channel_layouts=stereo,adelay=' + delayMs + ':all=1[a' + i + ']'
      );
      audioLabels.push('[a' + i + ']');
    }
    const fadeOutStart = Math.max(0, total - 3);
    filters.push(
      '[' + (SCENES.length * 2) + ':a]aresample=48000,aformat=channel_layouts=stereo,volume=0.3,'
      + 'afade=t=in:st=0:d=1.6,afade=t=out:st=' + Number(fadeOutStart.toFixed(3)) + ':d=2.8[music]'
    );
    filters.push(
      audioLabels.join('') + '[music]amix=inputs=' + (SCENES.length + 1) + ':duration=longest:normalize=0,'
      + 'atrim=0:' + total + ',afade=t=out:st=' + Number((total - 1.2).toFixed(3)) + ':d=1.2[aout]'
    );

    const output = path.join(OUT_DIR, '7-keys-of-comprehension.mp4');
    args.push(
      '-filter_complex', filters.join(';'),
      '-map', '[vout]', '-map', '[aout]',
      '-t', String(total),
      '-r', String(FPS),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-movflags', '+faststart',
      output
    );
    console.log('Rendering', total.toFixed(1) + 's video...');
    run('ffmpeg', args, { stdio: ['ignore', 'inherit', 'inherit'] });
    console.log('Wrote', output);
  } finally {
    if (!KEEP_TMP) await rm(tmpDir, { recursive: true, force: true });
    else console.log('Kept temp files in', tmpDir);
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
