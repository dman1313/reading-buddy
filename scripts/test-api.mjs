#!/usr/bin/env node
/*
 * Offline contract tests for backend/worker.js. No API keys or internet needed.
 * Run: node scripts/test-api.mjs
 */
import assert from 'node:assert/strict';
import { handleRequest } from '../backend/worker.js';

const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response('', { status: 404 });

let passed = 0;

function jsonRequest(method, path, body, headers = {}) {
  const init = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  return new Request('https://reading-buddy.test' + path, init);
}

async function read(response) {
  const text = await response.text();
  try {
    return { status: response.status, headers: response.headers, json: JSON.parse(text) };
  } catch (_error) {
    return { status: response.status, headers: response.headers, text };
  }
}

async function test(name, fn) {
  await fn();
  passed += 1;
  console.log('  ok ' + name);
}

// Each token matches [A-Za-z0-9]+, so countWords is exact.
const storyText = Array.from({ length: 100 }, (_, i) => 'word' + (i % 10)).join(' ') + '.';

function storyJson(overrides = {}) {
  return JSON.stringify(Object.assign({
    title: 'The Brave Kite',
    text: storyText,
    questions: [
      { prompt: 'What did the child fly?', options: ['A red kite', 'A blue boat', 'A green car'], answer: 0, hint: 'The child ran with a red kite.' },
      { prompt: 'Where did the kite fly?', options: ['Over the sea', 'Over the park', 'Under the bed'], answer: 1, hint: 'The wind carried it above the park.' },
      { prompt: 'Who helped the child?', options: ['A teacher', 'A robot', 'A friend'], answer: 2, hint: 'A friend held the string.' },
    ],
  }, overrides));
}

function questionsJson(overrides = {}) {
  return JSON.stringify(Object.assign({
    found: true,
    confidence: 'high',
    sourceNote: 'Checked a chapter summary for pages 1 to 3.',
    pageEvidence: 'The summary names pages 1 to 3 and the events on them.',
    questions: [
      { prompt: 'What did the fox find?', options: ['A key', 'A red scarf', 'A map'], answer: 1, hint: 'The fox found something warm.', evidence: 'The fox found a red scarf.' },
      { prompt: 'Where did the fox go next?', options: ['To the river', 'To the moon', 'To the market'], answer: 0, hint: 'The fox walked to the water.', evidence: 'The fox went to the river.' },
      { prompt: 'Who did the fox meet?', options: ['A badger', 'A king', 'An owl'], answer: 2, hint: 'A wise bird helped the fox.', evidence: 'The fox met an owl.' },
    ],
  }, overrides));
}

const longSnippet = 'A detailed page-by-page summary. ' + 'The fox found a red scarf and walked to the river. '.repeat(8);
const fakeSearch = async () => [
  { title: 'Book chapter summary', url: 'https://example.com/summary', snippet: longSnippet },
];

async function main() {
  console.log('Reading Buddy API tests');

  await test('health reports the service and defaults', async () => {
    const response = await handleRequest(new Request('https://reading-buddy.test/api/health'), {});
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.ok, true);
    assert.equal(out.json.service, 'reading-buddy-api');
    assert.equal(out.json.aiConfigured, false);
    assert.equal(out.json.search, 'keyless');
  });

  await test('health reports injected AI and search', async () => {
    const response = await handleRequest(new Request('https://reading-buddy.test/api/health'), {
      LLM_FN: () => '{}',
      SEARCH_FN: async () => [],
    });
    const out = await read(response);
    assert.equal(out.json.aiConfigured, true);
    assert.equal(out.json.search, 'local');
  });

  await test('OPTIONS returns CORS preflight headers', async () => {
    const response = await handleRequest(new Request('https://reading-buddy.test/api/story', { method: 'OPTIONS' }), {});
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    assert.match(response.headers.get('access-control-allow-methods'), /POST/);
  });

  await test('POST /api/story creates a valid story with shuffled answer index', async () => {
    const env = { LLM_FN: async () => storyJson() };
    const response = await handleRequest(jsonRequest('POST', '/api/story', { level: 'easy', topic: 'animals' }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.ok, true);
    assert.equal(out.json.found, true);
    const data = out.json.data;
    assert.equal(data.title, 'The Brave Kite');
    assert.equal(data.level, 'easy');
    assert.equal(data.levelLabel, 'Easy');
    assert.equal(data.topic, 'animals');
    assert.equal(data.wordCount, 100);
    assert.equal(data.questions.length, 3);
    const correctFirst = data.questions[0].options[data.questions[0].answer];
    assert.equal(correctFirst, 'A red kite');
    const correctThird = data.questions[2].options[data.questions[2].answer];
    assert.equal(correctThird, 'A friend');
    assert.equal(data.source, 'ai');
  });

  await test('POST /api/story rejects an unknown level', async () => {
    const response = await handleRequest(jsonRequest('POST', '/api/story', { level: 'giant', topic: 'space' }), {
      LLM_FN: async () => storyJson(),
    });
    const out = await read(response);
    assert.equal(out.status, 400);
    assert.equal(out.json.ok, false);
    assert.equal(out.json.error.code, 'bad-level');
  });

  await test('POST /api/story rejects wrong word counts, retries, then fails cleanly', async () => {
    let calls = 0;
    const env = {
      LLM_FN: async () => {
        calls += 1;
        return storyJson({ text: 'Too short.' });
      },
    };
    const response = await handleRequest(jsonRequest('POST', '/api/story', { level: 'easy', topic: 'space' }), env);
    const out = await read(response);
    assert.equal(calls, 2);
    assert.equal(out.status, 502);
    assert.equal(out.json.error.code, 'story-failed');
  });

  await test('POST /api/story rejects malformed JSON from the model with a clean error', async () => {
    const response = await handleRequest(jsonRequest('POST', '/api/story', { level: 'easy', topic: 'space' }), {
      LLM_FN: async () => 'not json at all',
    });
    const out = await read(response);
    assert.equal(out.status, 502);
    assert.equal(out.json.ok, false);
  });

  await test('POST /api/questions returns verified questions with sources', async () => {
    let seenPrompt = '';
    const env = {
      SEARCH_FN: fakeSearch,
      LLM_FN: async ({ messages }) => {
        seenPrompt = messages[1].content;
        return questionsJson();
      },
    };
    const response = await handleRequest(jsonRequest('POST', '/api/questions', {
      title: 'The Fox and the Scarf', author: 'A. Writer', pageFrom: 1, pageTo: 3,
    }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.ok, true);
    assert.equal(out.json.found, true);
    const data = out.json.data;
    assert.equal(data.title, 'The Fox and the Scarf');
    assert.equal(data.pageFrom, 1);
    assert.equal(data.pageTo, 3);
    assert.equal(data.questions.length, 3);
    const first = data.questions[0];
    assert.equal(first.options[first.answer], 'A red scarf');
    assert.equal('evidence' in first, false);
    assert.match(data.sourceNote, /chapter summary/i);
    assert.equal(data.source, 'web');
    assert.ok(data.sources.some((source) => source.url === 'https://example.com/summary'));
    assert.match(seenPrompt, /PAGES READ: 1 to 3/);
    assert.match(seenPrompt, /The Fox and the Scarf/);
  });

  await test('POST /api/questions returns found:false when the model cannot verify pages', async () => {
    const env = {
      SEARCH_FN: fakeSearch,
      LLM_FN: async () => JSON.stringify({
        found: false,
        sourceNote: 'The summaries do not map to those exact pages.',
        questions: [],
      }),
    };
    const response = await handleRequest(jsonRequest('POST', '/api/questions', {
      title: 'A Book', pageFrom: 10, pageTo: 12,
    }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.ok, true);
    assert.equal(out.json.found, false);
    assert.equal(out.json.reason, 'not-verified');
    assert.match(out.json.message, /do not map/);
  });

  await test('POST /api/questions treats low confidence as found:false', async () => {
    const env = {
      SEARCH_FN: fakeSearch,
      LLM_FN: async () => questionsJson({ confidence: 'low', sourceNote: 'Not sure about this edition.' }),
    };
    const response = await handleRequest(jsonRequest('POST', '/api/questions', {
      title: 'A Book', pageFrom: 10, pageTo: 12,
    }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.found, false);
    assert.equal(out.json.reason, 'not-verified');
    assert.match(out.json.message, /Not sure/);
  });

  await test('POST /api/questions reports no-research when search is empty', async () => {
    const env = {
      SEARCH_FN: async () => [],
      LLM_FN: async () => { throw new Error('should not be called'); },
    };
    const response = await handleRequest(jsonRequest('POST', '/api/questions', {
      title: 'A Book', pageFrom: 10, pageTo: 12,
    }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.found, false);
    assert.equal(out.json.reason, 'no-research');
  });

  await test('POST /api/questions validates page ranges and titles', async () => {
    const env = { SEARCH_FN: fakeSearch, LLM_FN: async () => questionsJson() };
    let response = await handleRequest(jsonRequest('POST', '/api/questions', { title: '', pageFrom: 1, pageTo: 2 }), env);
    let out = await read(response);
    assert.equal(out.status, 400);
    assert.equal(out.json.error.code, 'bad-title');

    response = await handleRequest(jsonRequest('POST', '/api/questions', { title: 'Book', pageFrom: 5, pageTo: 2 }), env);
    out = await read(response);
    assert.equal(out.status, 400);
    assert.equal(out.json.error.code, 'bad-range');

    response = await handleRequest(jsonRequest('POST', '/api/questions', { title: 'Book', pageFrom: 1, pageTo: 250 }), env);
    out = await read(response);
    assert.equal(out.status, 400);
    assert.equal(out.json.error.code, 'range-too-wide');

    response = await handleRequest(jsonRequest('POST', '/api/questions', { title: 'Book', pageFrom: 'x', pageTo: 2 }), env);
    out = await read(response);
    assert.equal(out.status, 400);
    assert.equal(out.json.error.code, 'bad-pages');
  });

  await test('POST /api/keys-questions returns seven fresh prompts for the child', async () => {
    let seenPrompt = '';
    const env = {
      LLM_FN: async ({ messages }) => {
        seenPrompt = messages[1].content;
        return JSON.stringify({
          questions: [
            { key: 'fixup', prompt: 'What helped you fix a tricky part?' },
            { key: 'images', prompt: 'What picture stayed in your mind?' },
            { key: 'background', prompt: 'What did this story remind you of?' },
            { key: 'questions', prompt: 'What did you wonder about while reading?' },
            { key: 'inferences', prompt: 'What clue helped you figure something out?' },
            { key: 'importance', prompt: 'What was the most important part?' },
            { key: 'synthesis', prompt: 'What big idea did you take away?' },
          ],
        });
      },
    };
    const response = await handleRequest(jsonRequest('POST', '/api/keys-questions', {
      level: 'easy',
      bookTitle: 'The Twits',
      author: 'Roald Dahl',
      kind: 'book',
      lens: 'teach',
      exclude: ['What picture did you make in your mind while you read?'],
    }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.ok, true);
    assert.equal(out.json.found, true);
    const questions = out.json.data.questions;
    assert.equal(questions.length, 7);
    assert.deepEqual(questions.map((item) => item.key), [
      'images', 'background', 'questions', 'inferences', 'importance', 'synthesis', 'fixup',
    ]);
    assert.ok(questions.every((item) => item.lens === 'teach'));
    assert.match(seenPrompt, /The Twits/);
    assert.match(seenPrompt, /Roald Dahl/);
    assert.match(seenPrompt, /Easy/);
    assert.match(seenPrompt, /Teach someone/);
    assert.match(seenPrompt, /QUESTIONS ALREADY ASKED/);
  });

  await test('POST /api/keys-questions rotates lenses and defaults to inside the book', async () => {
    let seenPrompt = '';
    const env = {
      LLM_FN: async ({ messages }) => {
        seenPrompt = messages[1].content;
        return JSON.stringify({
          questions: [
            { key: 'images', prompt: 'What picture did you make while reading?' },
            { key: 'background', prompt: 'What did the story remind you of?' },
            { key: 'questions', prompt: 'What did you wonder about?' },
            { key: 'inferences', prompt: 'What clue helped you figure it out?' },
            { key: 'importance', prompt: 'What mattered most in what you read?' },
            { key: 'synthesis', prompt: 'What is the big idea of your book?' },
            { key: 'fixup', prompt: 'What did you try when reading felt tricky?' },
          ],
        });
      },
    };
    const response = await handleRequest(jsonRequest('POST', '/api/keys-questions', {
      level: 'growing', bookTitle: 'A Book', lens: 'outside',
    }), env);
    const out = await read(response);
    assert.equal(out.status, 200);
    assert.equal(out.json.found, true);
    assert.ok(out.json.data.questions.every((item) => item.lens === 'outside'));
    assert.match(seenPrompt, /Outside the book/);

    const fallback = await handleRequest(jsonRequest('POST', '/api/keys-questions', {
      level: 'growing', lens: 'guess-plot',
    }), env);
    const fallbackOut = await read(fallback);
    assert.equal(fallbackOut.json.found, true);
    assert.ok(fallbackOut.json.data.questions.every((item) => item.lens === 'inside'));
    assert.match(seenPrompt, /Inside the book/);
  });

  await test('POST /api/keys-questions retries bad output and falls back calmly', async () => {
    let calls = 0;
    const env = {
      LLM_FN: async () => {
        calls += 1;
        return JSON.stringify({ questions: [{ key: 'images', prompt: 'Only one?' }] });
      },
    };
    const response = await handleRequest(jsonRequest('POST', '/api/keys-questions', {
      level: 'growing', bookTitle: 'A Book',
    }), env);
    const out = await read(response);
    assert.equal(calls, 2);
    assert.equal(out.status, 200);
    assert.equal(out.json.ok, true);
    assert.equal(out.json.found, false);
    assert.equal(out.json.reason, 'unavailable');
  });

  await test('non-JSON and unknown API paths return JSON errors', async () => {
    let response = await handleRequest(new Request('https://reading-buddy.test/api/story', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'hello',
    }), { LLM_FN: async () => storyJson() });
    let out = await read(response);
    assert.equal(out.status, 415);
    assert.equal(out.json.error.code, 'unsupported-media-type');

    response = await handleRequest(new Request('https://reading-buddy.test/api/nope'), {});
    out = await read(response);
    assert.equal(out.status, 404);
    assert.equal(out.json.ok, false);
    assert.equal(out.json.error.code, 'not-found');
  });

  globalThis.fetch = realFetch;
  console.log('API tests OK: ' + passed + ' passed.');
}

main().catch((error) => {
  globalThis.fetch = realFetch;
  console.error(error);
  process.exit(1);
});
