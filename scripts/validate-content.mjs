#!/usr/bin/env node
/*
 * Validate the bundled Reading Buddy content before shipping.
 * Run: node scripts/validate-content.mjs
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LEVELS = {
  easy: { label: 'Easy', min: 80, max: 155 },
  growing: { label: 'Just right', min: 140, max: 270 },
  stretch: { label: 'Stretch', min: 230, max: 390 },
};

const problems = [];
let checks = 0;

function check(condition, message) {
  checks += 1;
  if (!condition) problems.push(message);
}

function countWords(text) {
  const matches = String(text || '').match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)?/g);
  return matches ? matches.length : 0;
}

function clean(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasMiddleDot(value) {
  return typeof value === 'string' && value.includes('·');
}

function checkQuestion(question, label) {
  if (!question || typeof question !== 'object') {
    check(false, label + ': question is missing');
    return;
  }
  check(clean(question.prompt) && question.prompt.length >= 8 && question.prompt.length <= 160,
    label + ': prompt must be 8–160 characters');
  check(Array.isArray(question.options) && question.options.length === 3,
    label + ': needs exactly 3 options');
  if (Array.isArray(question.options)) {
    const lowered = question.options.map((option) => String(option).trim().toLowerCase());
    check(question.options.every((option) => clean(option) && option.length <= 110),
      label + ': every option must be 1–110 characters');
    check(new Set(lowered).size === 3, label + ': options must be distinct');
  }
  check(Number.isInteger(question.answer) && question.answer >= 0 && question.answer <= 2,
    label + ': answer must be 0, 1, or 2');
  check(clean(question.hint) && question.hint.length <= 240,
    label + ': hint must be 1–240 characters');
  check(!hasMiddleDot(question.prompt) && !hasMiddleDot(question.hint)
    && !(Array.isArray(question.options) && question.options.some(hasMiddleDot)),
  label + ': avoid middle-dot separators');
}

async function main() {
  const storiesRaw = JSON.parse(await readFile(path.join(root, 'content/stories.json'), 'utf8'));
  const notesRaw = JSON.parse(await readFile(path.join(root, 'content/book-notes.json'), 'utf8'));

  check(storiesRaw.version === 1, 'stories.json: version must be 1');
  check(Array.isArray(storiesRaw.levels) && storiesRaw.levels.length === 3,
    'stories.json: expected three reading levels');
  const levelIds = new Set((storiesRaw.levels || []).map((level) => level.id));
  Object.keys(LEVELS).forEach((id) => check(levelIds.has(id), 'stories.json: missing level ' + id));
  check(Array.isArray(storiesRaw.stories) && storiesRaw.stories.length >= 9,
    'stories.json: expected at least 9 seeded stories');

  const storyIds = new Set();
  const storyTitles = new Set();
  const perLevel = { easy: 0, growing: 0, stretch: 0 };

  (storiesRaw.stories || []).forEach((story, index) => {
    const label = 'story[' + index + '] ' + (story && story.title ? story.title : '(untitled)');
    check(story && typeof story === 'object', label + ': must be an object');
    if (!story) return;
    check(clean(story.id) && !storyIds.has(story.id), label + ': id must be unique');
    storyIds.add(story.id);
    check(clean(story.title) && story.title.length <= 70, label + ': title must be 1–70 characters');
    check(!storyTitles.has(String(story.title).toLowerCase()), label + ': title must be unique');
    storyTitles.add(String(story.title).toLowerCase());
    check(Object.prototype.hasOwnProperty.call(LEVELS, story.level), label + ': unknown level');

    const level = LEVELS[story.level];
    if (level) {
      perLevel[story.level] += 1;
      check(story.levelLabel === level.label, label + ': levelLabel should match level ' + story.level);
      const words = countWords(story.text);
      check(clean(story.text) && story.text.length >= 120, label + ': story text is too short');
      check(words >= level.min && words <= level.max,
        label + ': ' + words + ' words is outside ' + level.label + ' range ' + level.min + '–' + level.max);
      check(story.wordCount === words, label + ': wordCount ' + story.wordCount + ' does not match text (' + words + ')');
      check(Number.isInteger(story.minutes) && story.minutes >= 1 && story.minutes <= 20,
        label + ': minutes must be 1–20');
    }

    check(Array.isArray(story.questions) && story.questions.length === 3,
      label + ': needs exactly 3 questions');
    (story.questions || []).forEach((question, qIndex) => checkQuestion(question, label + ' Q' + (qIndex + 1)));
    check(new Set((story.questions || []).map((q) => String(q.prompt).toLowerCase())).size === 3,
      label + ': question prompts must be distinct');
    check(clean(story.sourceNote) && !hasMiddleDot(story.sourceNote), label + ': sourceNote is required');

    ['title', 'text', 'sourceNote'].forEach((field) => {
      check(!hasMiddleDot(story[field]), label + ': ' + field + ' should not use middle-dot separators');
    });
  });

  Object.keys(LEVELS).forEach((level) => {
    check(perLevel[level] >= 3, 'stories.json: expected at least 3 stories at ' + level + ', found ' + perLevel[level]);
  });

  check(notesRaw.version === 1, 'book-notes.json: version must be 1');
  check(Array.isArray(notesRaw.notes) && notesRaw.notes.length >= 1,
    'book-notes.json: expected at least one seeded book');

  const noteIds = new Set();
  (notesRaw.notes || []).forEach((note, index) => {
    const label = 'book-note[' + index + '] ' + (note && note.title ? note.title : '(untitled)');
    check(note && typeof note === 'object', label + ': must be an object');
    if (!note) return;
    check(clean(note.id) && !noteIds.has(note.id), label + ': id must be unique');
    noteIds.add(note.id);
    check(clean(note.title), label + ': title is required');
    check(clean(note.author), label + ': author is required');
    check(clean(note.edition), label + ': edition note is required');
    check(Array.isArray(note.aliases) && note.aliases.some((alias) => String(alias).toLowerCase() === String(note.title).toLowerCase()),
      label + ': aliases should include the title');
    check(Array.isArray(note.sections) && note.sections.length >= 1, label + ': needs at least one page section');
    check(!hasMiddleDot(note.edition) && !hasMiddleDot(note.title), label + ': avoid middle-dot separators');

    let previousTo = 0;
    const sectionRanges = new Set();
    (note.sections || []).forEach((section, sIndex) => {
      const secLabel = label + ' section[' + sIndex + ']';
      check(section && typeof section === 'object', secLabel + ': must be an object');
      if (!section) return;
      check(Number.isInteger(section.from) && section.from >= 1 && section.from <= 9999,
        secLabel + ': from must be a positive page number');
      check(Number.isInteger(section.to) && section.to >= section.from && section.to <= 9999,
        secLabel + ': to must be at or after from');
      check(section.from >= previousTo, secLabel + ': sections must be in order and not overlap');
      previousTo = section.to;
      const rangeKey = section.from + '-' + section.to;
      check(!sectionRanges.has(rangeKey), secLabel + ': duplicate page range');
      sectionRanges.add(rangeKey);
      check(clean(section.label), secLabel + ': label is required');
      check(clean(section.sourceNote) && !hasMiddleDot(section.sourceNote), secLabel + ': sourceNote is required');
      check(Array.isArray(section.questions) && section.questions.length === 3,
        secLabel + ': needs exactly 3 questions');
      (section.questions || []).forEach((question, qIndex) => checkQuestion(question, secLabel + ' Q' + (qIndex + 1)));
      check(new Set((section.questions || []).map((q) => String(q.prompt).toLowerCase())).size === 3,
        secLabel + ': question prompts must be distinct');
    });
  });

  if (problems.length) {
    console.error('Content validation failed (' + problems.length + ' of ' + checks + ' checks):');
    problems.forEach((problem) => console.error('  - ' + problem));
    process.exit(1);
  }
  console.log('Content OK: ' + checks + ' checks passed. ' +
    (storiesRaw.stories || []).length + ' stories, ' +
    (notesRaw.notes || []).length + ' book note set(s).');
}

main().catch((error) => {
  console.error('Content validation crashed:', error.message);
  process.exit(1);
});
