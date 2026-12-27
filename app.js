(() => {
  'use strict';

  document.documentElement.classList.add('js');

  const STORAGE_KEY = 'readingBuddy.v1';
  const DRAFT_KEY = 'readingBuddy.draft.v1';
  const ASK_TALK_KEY_PREFIX = 'readingBuddy.askTalk.v1.';
  const SCREENS = ['home', 'library', 'passage', 'quiz', 'lookup', 'ask', 'book', 'tell', 'done'];
  const STORY_CREDIT = 5;
  const QUIZ_QUESTION_COUNT = 3;
  const LEVEL_WORD_RANGES = { easy: [80, 155], growing: [140, 270], stretch: [230, 390] };
  const CERTIFICATE_MINUTES = 60;
  const REREAD_MAX_CORRECT = 1;
  const KEY_ICONS = {
    images: 'i-key-images',
    background: 'i-key-background',
    questions: 'i-key-questions',
    inferences: 'i-key-inferences',
    importance: 'i-key-importance',
    synthesis: 'i-key-synthesis',
    fixup: 'i-key-fixup',
  };
  const KEY_TRACK_LABELS = {
    images: 'Mental images',
    background: 'Background knowledge',
    questions: 'Ask questions',
    inferences: 'Make inferences',
    importance: 'Important ideas',
    synthesis: 'Synthesize',
    fixup: 'Fix-up strategies',
  };
  const STORY_ART_BY_ID = {
    'milo-and-the-feather': 'art-story-milo',
    'teamwork-blooms': 'art-story-blooms',
    'bennys-shoe-dance': 'art-story-shoe',
    'missing-marble': 'art-story-marble',
    'pips-river-rescue': 'art-story-puffin',
    'map-under-the-pine-leaf': 'art-story-map',
    'nia-and-the-singing-planet': 'art-story-planet',
    'maple-street-bridge': 'art-story-bridge',
    'tuesday-chalk-mystery': 'art-story-chalk',
  };
  const STORY_ART_BY_TOPIC = {
    space: 'art-story-planet',
    mystery: 'art-story-marble',
    adventure: 'art-story-map',
    friendship: 'art-story-bridge',
    silly: 'art-story-shoe',
    animals: 'art-story-milo',
  };

  // The 7 Keys to Comprehension from Susan Zimmermann and Chryse Hutchins (2003).
  // Each key has a bank of generic prompts across three lenses: inside the book,
  // outside the book, and teaching someone. The bank works offline; the backend
  // supplies fresh prompts for the current lens, key and reading level.
  const TALK_LENSES = {
    inside: { id: 'inside', label: 'Inside the book' },
    outside: { id: 'outside', label: 'Outside the book' },
    teach: { id: 'teach', label: 'Teach someone' },
  };
  const TALK_LENS_ORDER = ['inside', 'outside', 'teach'];
  const COMPREHENSION_KEYS = [
    {
      id: 'images',
      name: 'Create mental images',
      prompts: [
        { lens: 'inside', text: 'What picture did you make in your mind while you read?' },
        { lens: 'outside', text: 'What did the picture in your head remind you of from your own life?' },
        { lens: 'teach', text: 'How would you teach a friend to make a movie in their mind while they read?' },
        { lens: 'inside', text: 'Which words helped you see a clear picture in your head?' },
        { lens: 'outside', text: 'If you drew one scene from today’s reading, what would be in the picture?' },
        { lens: 'teach', text: 'What could you tell someone to help them picture a scene from their book?' },
      ],
    },
    {
      id: 'background',
      name: 'Use background knowledge',
      prompts: [
        { lens: 'inside', text: 'What did you already know that helped you understand part of the book?' },
        { lens: 'outside', text: 'What did this remind you of in your own life or in another book?' },
        { lens: 'teach', text: 'How would you teach someone to think about what they already know before reading?' },
        { lens: 'inside', text: 'Which part of the book was easier because you knew something about it already?' },
        { lens: 'outside', text: 'What did you already know about this topic that the book did not say?' },
        { lens: 'teach', text: 'What could you tell a friend to help them connect a book to their own life?' },
      ],
    },
    {
      id: 'questions',
      name: 'Ask questions',
      prompts: [
        { lens: 'inside', text: 'What did you wonder about while you were reading?' },
        { lens: 'outside', text: 'What would you like to find out about in the world after reading this?' },
        { lens: 'teach', text: 'How would you teach a friend to ask questions while they read?' },
        { lens: 'inside', text: 'What question would you ask the author or a character?' },
        { lens: 'outside', text: 'What question could you ask someone who knows more about this topic?' },
        { lens: 'teach', text: 'What could you say to show someone how wondering helps them understand a book?' },
      ],
    },
    {
      id: 'inferences',
      name: 'Make inferences',
      prompts: [
        { lens: 'inside', text: 'What did you figure out that the book did not say out loud?' },
        { lens: 'outside', text: 'What do you think might happen next? Why do you think that?' },
        { lens: 'teach', text: 'How would you teach a friend to use clues like a detective?' },
        { lens: 'inside', text: 'How do you think a character felt? What clues in the words or pictures showed you?' },
        { lens: 'outside', text: 'What might have happened before this part of the story? What clues make you think so?' },
        { lens: 'teach', text: 'What could you tell someone to help them guess how a character feels?' },
      ],
    },
    {
      id: 'importance',
      name: 'Determine the most important ideas',
      prompts: [
        { lens: 'inside', text: 'What was the most important part of what you read? Why?' },
        { lens: 'outside', text: 'What important idea from the book could you use in your own life?' },
        { lens: 'teach', text: 'How would you teach a friend to find the most important part of a book?' },
        { lens: 'inside', text: 'Which details mattered most to the story, and which were just extra?' },
        { lens: 'outside', text: 'What is the main thing the author wanted you to remember?' },
        { lens: 'teach', text: 'What could you tell someone who says everything in a book matters just the same?' },
      ],
    },
    {
      id: 'synthesis',
      name: 'Synthesize information',
      prompts: [
        { lens: 'inside', text: 'What is the big idea of what you read today?' },
        { lens: 'outside', text: 'How does this book fit with something else you have read or learned?' },
        { lens: 'teach', text: 'How would you teach a friend to explain a whole book in one or two sentences?' },
        { lens: 'inside', text: 'How did your thinking change from the beginning to the end?' },
        { lens: 'outside', text: 'What is the whole book mostly about in your own words?' },
        { lens: 'teach', text: 'What could you tell someone to help them put all the parts of a story together?' },
      ],
    },
    {
      id: 'fixup',
      name: 'Use fix-up strategies',
      prompts: [
        { lens: 'inside', text: 'What did you do when something was tricky or confusing?' },
        { lens: 'outside', text: 'What fix-up trick works for you in other books or at school?' },
        { lens: 'teach', text: 'How would you teach a friend what to do when they get stuck in a book?' },
        { lens: 'inside', text: 'Which word or part was hard? What did you try to fix it?' },
        { lens: 'outside', text: 'What could you do differently next time a book gets confusing?' },
        { lens: 'teach', text: 'What could you tell someone to help them fix a mix-up while they read?' },
      ],
    },
  ];

  let currentUser = null;
  let accountTotals = null;
  let accountLog = [];
  let accountLogLoaded = false;
  let accountLogError = '';
  let pendingCertificate = null;
  let lastDoneSession = null;
  let askTalk = null;
  let talkKeyIndex = 0;
  let talkBankRound = 0;
  let talkBatch = 0;
  let talkQuestions = null;
  let talkRequestKey = '';
  let talkFetchToken = 0;
  let renderedTalkSessionId = null;
  let talkRecognition = null;
  let talkListening = false;
  let renderedTalk = null;
  let talkSaveTimer = null;
  let talkSyncQueue = Promise.resolve(true);
  let talkLastSynced = '';
  let sessionSaveQueue = Promise.resolve();

  const runtimeConfig = window.READING_BUDDY_CONFIG && typeof window.READING_BUDDY_CONFIG === 'object'
    ? window.READING_BUDDY_CONFIG
    : {};
  const API_BASE = String(runtimeConfig.apiBase || '').replace(/\/+$/, '');

  const $ = (id) => document.getElementById(id);

  const el = {
    steps: $('steps'),
    stepNames: [$('step-1-name'), $('step-2-name'), $('step-3-name')],
    screens: {
      home: $('screen-home'),
      library: $('screen-library'),
      passage: $('screen-passage'),
      quiz: $('screen-quiz'),
      lookup: $('screen-lookup'),
      ask: $('screen-ask'),
      book: $('screen-book'),
      tell: $('screen-tell'),
      done: $('screen-done'),
    },
    brandHome: $('brand-home'),
    pointsChipText: $('points-chip-text'),
    topLog: $('top-log'),
    topProfile: $('top-profile'),
    topProfileLabel: $('top-profile-label'),
    statPoints: $('stat-points'),
    statMinutes: $('stat-minutes'),
    statStreak: $('stat-streak'),
    statBooks: $('stat-books'),
    homeProgressNote: $('home-progress-note'),
    storageNote: $('storage-note'),
    startReading: $('start-reading'),
    ownBook: $('own-book'),
    homeLog: $('home-log'),

    libraryHome: $('library-home'),
    levelFilters: $('level-filters'),
    libraryStatus: $('library-status'),
    libraryRetry: $('library-retry'),
    storyList: $('story-list'),
    newStoryForm: $('new-story-form'),
    newStoryLevel: $('new-story-level'),
    newStoryTopic: $('new-story-topic'),
    newStoryStatus: $('new-story-status'),
    newStorySubmit: $('new-story-submit'),

    passageTitle: $('passage-title'),
    passageMeta: $('passage-meta'),
    passageRead: $('passage-read'),
    passageReadLabel: $('passage-read-label'),
    passageArt: $('passage-art'),
    passageText: $('passage-text'),
    passageNote: $('passage-note'),
    passageBack: $('passage-back'),
    passageReady: $('passage-ready'),

    quizTitle: $('quiz-title'),
    quizMeta: $('quiz-meta'),
    quizDots: $('quiz-dots'),
    quizSource: $('quiz-source'),
    quizPrompt: $('quiz-prompt'),
    quizOptions: $('quiz-options'),
    quizFeedback: $('quiz-feedback'),
    quizFeedbackTitle: $('quiz-feedback-title'),
    quizFeedbackText: $('quiz-feedback-text'),
    quizExit: $('quiz-exit'),
    quizNext: $('quiz-next'),
    quizNextLabel: $('quiz-next-label'),
    quizMic: $('quiz-mic'),
    quizMicLabel: $('quiz-mic-label'),
    quizVoiceStatus: $('quiz-voice-status'),

    lookupLoading: $('lookup-loading'),
    lookupTitle: $('lookup-title'),
    lookupBook: $('lookup-book'),
    lookupStatus: $('lookup-status'),
    lookupResult: $('lookup-result'),
    lookupFallbackTitle: $('lookup-fallback-title'),
    lookupResultBook: $('lookup-result-book'),
    lookupMessage: $('lookup-message'),
    lookupEdition: $('lookup-edition'),
    lookupRanges: $('lookup-ranges'),
    lookupAsk: $('lookup-ask'),
    lookupRetry: $('lookup-retry'),
    lookupLibrary: $('lookup-library'),
    lookupBack: $('lookup-back'),

    askBook: $('ask-book'),
    askPages: $('ask-pages'),
    askTalkSlot: $('ask-talk-slot'),
    askBack: $('ask-back'),
    askNext: $('ask-next'),

    bookForm: $('book-form'),
    bookName: $('book-name'),
    bookNameHelp: $('book-name-help'),
    bookAuthor: $('book-author'),
    pageFrom: $('page-from'),
    pageTo: $('page-to'),
    pagesHelp: $('pages-help'),
    slipTitle: $('slip-title'),
    slipAuthor: $('slip-author'),
    slipPages: $('slip-pages'),
    slipCount: $('slip-count'),
    slipStamp: $('slip-stamp'),
    bookBack: $('book-back'),
    bookRetell: $('book-retell'),

    tellBook: $('tell-book'),
    tellPages: $('tell-pages'),
    micStation: $('mic-btn') ? $('mic-btn').closest('.mic-station') : null,
    micBtn: $('mic-btn'),
    micStatus: $('mic-status'),
    micHelp: $('mic-help'),
    storyStarters: $('story-starters'),
    storyInput: $('story-text'),
    wordCount: $('word-count'),
    storyHelp: $('story-help'),
    storyError: $('story-error'),
    readBack: $('read-back'),
    readBackLabel: $('read-back-label'),
    clearStory: $('clear-story'),
    tellBack: $('tell-back'),
    finishReading: $('finish-reading'),

    doneScore: $('done-score'),
    doneBreakdown: $('done-breakdown'),
    doneTitle: $('done-title'),
    doneBookTitle: $('done-book-title'),
    donePages: $('done-pages'),
    doneFeedback: $('done-feedback'),
    donePoints: $('done-points'),
    pPagesLabel: $('p-pages-label'),
    pPages: $('p-pages'),
    pScoreLabel: $('p-score-label'),
    pScore: $('p-score'),
    pBonusRow: $('p-bonus-row'),
    pBonusLabel: $('p-bonus-label'),
    pBonus: $('p-bonus'),
    donePointsAll: $('done-points-all'),
    doneDetails: $('done-details'),
    doneDetailsSummary: $('done-details-summary'),
    doneDetailsBody: $('done-details-body'),
    doneHear: $('hear-again'),
    readAnother: $('read-another'),
    readAnotherLabel: $('read-another-label'),
    doneHome: $('done-home'),

    rereadPanel: $('reread-panel'),
    rereadText: $('reread-text'),
    readAgainBtn: $('read-again-btn'),
    minutesPanel: $('minutes-panel'),
    minutesRead: $('minutes-read'),
    minutesPagesRow: $('minutes-pages-row'),
    minutesPageFrom: $('minutes-page-from'),
    minutesPageTo: $('minutes-page-to'),
    saveMinutes: $('save-minutes'),
    minutesStatus: $('minutes-status'),
    talkPanel: $('talk-panel'),
    doneTalkSlot: $('done-talk-slot'),
    talkKeyLabel: $('talk-key-label'),
    talkLens: $('talk-lens'),
    talkKeys: $('talk-keys'),
    talkPrompt: $('talk-prompt'),
    talkAnswer: $('talk-answer'),
    talkMic: $('talk-mic'),
    talkMicLabel: $('talk-mic-label'),
    talkNext: $('talk-next'),
    talkSave: $('talk-save'),
    talkStatus: $('talk-status'),
    certificateBanner: $('certificate-banner'),
    certificateBannerText: $('certificate-banner-text'),
    openCertificate: $('open-certificate'),

    profileDialog: $('profile-dialog'),
    profileClose: $('profile-close'),
    profileSummary: $('profile-summary'),
    profileSignedIn: $('profile-signed-in'),
    profileSignedOut: $('profile-signed-out'),
    profileName: $('profile-name'),
    profileUsername: $('profile-username'),
    profileMinutes: $('profile-minutes'),
    profilePoints: $('profile-points'),
    profileSessions: $('profile-sessions'),
    profileGoalLabel: $('profile-goal-label'),
    profileGoalBar: $('profile-goal-bar'),
    profileOpenCertificate: $('profile-open-certificate'),
    profileLogout: $('profile-logout'),
    profileStatus: $('profile-status'),
    authTabLogin: $('auth-tab-login'),
    authTabSignup: $('auth-tab-signup'),
    authLogin: $('auth-login'),
    authSignup: $('auth-signup'),
    loginUsername: $('login-username'),
    loginPin: $('login-pin'),
    authLoginError: $('auth-login-error'),
    signupName: $('signup-name'),
    signupUsername: $('signup-username'),
    signupPin: $('signup-pin'),
    authSignupError: $('auth-signup-error'),

    watchKeys: $('watch-keys'),
    videoDialog: $('video-dialog'),
    keysVideo: $('keys-video'),
    videoCloseTop: $('video-close-top'),
    videoCloseFoot: $('video-close-foot'),
    videoNote: $('video-note'),

    certificateDialog: $('certificate-dialog'),
    certificateClose: $('certificate-close'),
    certificateCloseFoot: $('certificate-close-foot'),
    certificatePrint: $('certificate-print'),
    certificateName: $('certificate-name'),
    certificateMessage: $('certificate-message'),
    certificateDetail: $('certificate-detail'),
    certificateDate: $('certificate-date'),
    readAnother: $('read-another'),
    readAnotherLabel: $('read-another-label'),
    doneHome: $('done-home'),
    hearAgain: $('hear-again'),
    confetti: $('confetti'),

    logDialog: $('log-dialog'),
    logTitle: $('log-title'),
    logSummary: $('log-summary'),
    logBody: $('log-body'),
    logCloseTop: $('log-close-top'),
    logCloseFoot: $('log-close-foot'),
    exportLog: $('export-log'),
    clearLog: $('clear-log'),
    confirmDialog: $('confirm-dialog'),
    confirmCancel: $('confirm-cancel'),
    confirmClear: $('confirm-clear'),

    appStatus: $('app-status'),
  };

  let sessions = [];
  let draft = emptyDraft();
  let lastResult = null;
  let currentScreen = 'home';
  let canPersist = true;

  const content = {
    status: 'loading',
    levels: [],
    stories: [],
    notes: [],
    error: '',
  };
  let libraryFilter = 'all';
  let generatingStory = false;
  let activePassage = null;
  let activeQuiz = null;
  let quizIndex = 0;
  let quizAnswers = [null, null, null];
  let lookupContext = null;
  let lookupToken = 0;
  let lookupBusy = false;
  let lookupMessageTimer = null;
  let lookupProgressTimer = null;

  function emptyDraft() {
    return { book: '', author: '', pageFrom: '', pageTo: '', story: '' };
  }

  /* ------------------------------------------------------------------ */
  /*  Storage                                                            */
  /* ------------------------------------------------------------------ */

  function testStorage() {
    try {
      const key = '__reading_buddy_test__';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return true;
    } catch (_error) {
      return false;
    }
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'read-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function cleanText(value, max) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function sanitizeQuizQuestion(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const prompt = cleanText(raw.prompt, 160);
    if (prompt.length < 4) return null;
    const rawOptions = Array.isArray(raw.options) ? raw.options : [];
    if (rawOptions.length !== 3) return null;
    const options = [];
    const seen = new Set();
    for (const option of rawOptions) {
      const text = cleanText(option, 110);
      const key = text.toLowerCase();
      if (!text || seen.has(key)) return null;
      seen.add(key);
      options.push(text);
    }
    const answer = Number(raw.answer);
    if (!Number.isInteger(answer) || answer < 0 || answer > 2) return null;
    let chosen = null;
    if (raw.chosen !== null && raw.chosen !== undefined) {
      const picked = Number(raw.chosen);
      if (Number.isInteger(picked) && picked >= 0 && picked <= 2) chosen = picked;
    }
    return {
      prompt,
      options,
      answer,
      chosen,
      correct: chosen !== null && chosen === answer,
      hint: cleanText(raw.hint, 240) || 'Look back at what happened in the story.',
    };
  }

  function sanitizeSources(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const url = String(item.url || '').trim();
      if (!/^https?:\/\//i.test(url)) return;
      const title = cleanText(item.title, 120) || url;
      if (out.some((existing) => existing.url === url)) return;
      out.push({ title, url });
    });
    return out.slice(0, 4);
  }

  function talkLensForRound(round) {
    const n = Number(round) || 0;
    return TALK_LENS_ORDER[((n % TALK_LENS_ORDER.length) + TALK_LENS_ORDER.length) % TALK_LENS_ORDER.length];
  }

  function normaliseTalkLens(value, fallback) {
    const id = cleanText(value, 20).toLowerCase();
    if (TALK_LENSES[id]) return id;
    return TALK_LENSES[fallback] ? fallback : 'inside';
  }

  function talkLensLabel(value) {
    const lens = TALK_LENSES[normaliseTalkLens(value)];
    return lens ? lens.label : TALK_LENSES.inside.label;
  }

  function sanitizeTalk(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const key = cleanText(item.key, 40);
      const answer = cleanText(item.answer, 600);
      if (!key || !answer) return;
      const known = COMPREHENSION_KEYS.find((entry) => entry.id === key);
      const fallbackPrompt = known && known.prompts[0] ? known.prompts[0].text : '';
      out.push({
        key,
        name: cleanText(item.name, 80) || (known ? known.name : ''),
        lens: normaliseTalkLens(item.lens),
        prompt: cleanText(item.prompt, 240) || fallbackPrompt,
        answer,
      });
    });
    return out.slice(-14);
  }

  function sanitizeSession(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const created = new Date(raw.createdAt);
    const createdAt = Number.isNaN(created.getTime()) ? new Date().toISOString() : created.toISOString();
    const id = typeof raw.id === 'string' && raw.id ? raw.id : makeId();
    const minutes = clampInt(raw.minutes, 0, 600, 0);
    const talk = sanitizeTalk(raw.talk);

    if (raw.kind === 'story' || raw.kind === 'book') {
      const book = cleanText(raw.book != null ? raw.book : raw.title, 90);
      if (!book) return null;
      const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
      if (rawQuestions.length !== QUIZ_QUESTION_COUNT) return null;
      const questions = rawQuestions.map(sanitizeQuizQuestion);
      if (questions.some((question) => !question || question.chosen === null)) return null;

      const correct = questions.filter((question) => question.correct).length;
      const score = quizScore(correct);
      const bonus = correct === QUIZ_QUESTION_COUNT ? 5 : 0;
      const base = {
        id,
        createdAt,
        kind: raw.kind,
        book,
        questions,
        correct,
        score,
        breakdown: { answers: correct * 3, finishing: 1 },
        bonus,
        feedback: cleanText(raw.feedback, 240) || quizFeedback(correct),
        sourceNote: cleanText(raw.sourceNote, 320),
        sources: sanitizeSources(raw.sources),
        minutes,
        talk,
      };

      if (raw.kind === 'story') {
        const level = Object.prototype.hasOwnProperty.call(LEVEL_WORD_RANGES, raw.level) ? raw.level : 'growing';
        const credit = STORY_CREDIT;
        const points = 10 + credit + score * 5 + bonus;
        return Object.assign(base, {
          level,
          levelLabel: cleanText(raw.levelLabel, 30) || levelLabel(level),
          topic: cleanText(raw.topic, 30) || 'surprise',
          wordCount: clampInt(raw.wordCount, 1, 5000, 100),
          pages: 0,
          credit,
          points,
        });
      }

      const pageFrom = clampInt(raw.pageFrom, 1, 9999, 1);
      const pageTo = clampInt(raw.pageTo, pageFrom, 9999, pageFrom);
      const pages = pageTo - pageFrom + 1;
      const points = 10 + pages + score * 5 + bonus;
      return Object.assign(base, {
        author: cleanText(raw.author, 60),
        pageFrom,
        pageTo,
        pages,
        credit: pages,
        points,
      });
    }

    const book = cleanText(raw.book, 90);
    const transcript = cleanText(raw.transcript, 4000);
    if (!book || !transcript) return null;

    const pageFrom = clampInt(raw.pageFrom, 1, 9999, 1);
    const pageTo = clampInt(raw.pageTo, pageFrom, 9999, pageFrom);
    const pages = clampInt(raw.pages, 1, 9999, pageTo - pageFrom + 1);
    const words = clampInt(raw.words, 1, 5000, countWords(transcript));
    const score = clampInt(raw.score, 1, 10, 1);
    const points = clampInt(raw.points, 0, 10000000, 10 + pages + score * 5);
    const b = raw.breakdown && typeof raw.breakdown === 'object' ? raw.breakdown : {};

    return {
      id,
      createdAt,
      kind: 'retell',
      book,
      pageFrom,
      pageTo,
      pages,
      transcript,
      words,
      score,
      breakdown: {
        telling: clampInt(b.telling, 0, 4, 1),
        clues: clampInt(b.clues, 0, 4, 0),
        finishing: clampInt(b.finishing, 0, 2, 1),
      },
      clueHits: clampInt(raw.clueHits, 0, 6, 0),
      bonus: clampInt(raw.bonus, 0, 5, 0),
      points,
      feedback: cleanText(raw.feedback, 240),
      minutes,
      talk,
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        sessions = [];
        return;
      }
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.sessions) ? parsed.sessions : [];
      sessions = list.map(sanitizeSession).filter(Boolean);
    } catch (_error) {
      sessions = [];
    }
  }

  function persistState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, sessions }));
      canPersist = true;
    } catch (_error) {
      canPersist = false;
    }
    if (el.storageNote) el.storageNote.hidden = canPersist;
  }

  function loadDraft() {
    if (!el.storyInput) return;
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      draft = {
        book: typeof parsed.book === 'string' ? parsed.book.slice(0, 90) : '',
        author: typeof parsed.author === 'string' ? parsed.author.slice(0, 60) : '',
        pageFrom: typeof parsed.pageFrom === 'string' ? parsed.pageFrom.replace(/\D/g, '').slice(0, 4) : '',
        pageTo: typeof parsed.pageTo === 'string' ? parsed.pageTo.replace(/\D/g, '').slice(0, 4) : '',
        story: typeof parsed.story === 'string' ? parsed.story.slice(0, 4000) : '',
      };
    } catch (_error) {
      draft = emptyDraft();
    }
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (_error) {
      /* A missing draft is never worth interrupting a story for. */
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Words, clues, score, and points                                    */
  /* ------------------------------------------------------------------ */

  const CAP_STOP = new Set([
    'the', 'a', 'an', 'he', 'she', 'it', 'they', 'we', 'i', 'but', 'so', 'then', 'next', 'after', 'before',
    'when', 'while', 'once', 'one', 'first', 'finally', 'suddenly', 'later', 'soon', 'now', 'and', 'because',
    'however', 'although', 'inside', 'outside', 'at', 'in', 'on', 'during', 'meanwhile', 'eventually', 'lastly',
    'his', 'her', 'their', 'our', 'my', 'this', 'that', 'there', 'every', 'some', 'all', 'no', 'not', 'yes',
    'ok', 'okay', 'well', 'today', 'yesterday', 'tomorrow', 'monday', 'tuesday', 'wednesday', 'thursday',
    'friday', 'saturday', 'sunday', 'mum', 'mom', 'dad', 'mother', 'father',
  ]);

  const CLUE_GROUPS = [
    {
      key: 'who',
      label: 'who was there',
      words: [
        'i', 'me', 'my', 'mine', 'we', 'us', 'our', 'he', 'him', 'his', 'she', 'her', 'hers', 'they', 'them',
        'their', 'you', 'your', 'boy', 'boys', 'girl', 'girls', 'man', 'men', 'woman', 'women', 'child',
        'children', 'kid', 'kids', 'baby', 'mum', 'mom', 'mummy', 'mommy', 'dad', 'daddy', 'father', 'mother',
        'parent', 'parents', 'family', 'friend', 'friends', 'teacher', 'brother', 'sister', 'grandma', 'grandpa',
        'grandmother', 'grandfather', 'aunt', 'uncle', 'cousin', 'dog', 'dogs', 'puppy', 'cat', 'cats', 'kitten',
        'fox', 'rabbit', 'bunny', 'bear', 'bird', 'owl', 'mouse', 'rat', 'lion', 'tiger', 'elephant', 'monkey',
        'wolf', 'pig', 'sheep', 'horse', 'dragon', 'monster', 'giant', 'witch', 'wizard', 'fairy', 'princess',
        'prince', 'king', 'queen', 'pirate', 'robot', 'alien', 'animal', 'animals', 'creature', 'people',
        'person', 'everyone', 'someone', 'nobody', 'named', 'called',
      ],
    },
    {
      key: 'where',
      label: 'where it happened',
      words: [
        'in', 'inside', 'outside', 'at', 'on', 'under', 'over', 'near', 'by', 'into', 'onto', 'through', 'across',
        'around', 'forest', 'woods', 'wood', 'house', 'home', 'school', 'classroom', 'park', 'playground',
        'garden', 'yard', 'castle', 'palace', 'cave', 'cabin', 'hut', 'island', 'sea', 'ocean', 'beach', 'river',
        'lake', 'pond', 'mountain', 'hill', 'town', 'city', 'village', 'street', 'road', 'room', 'bedroom',
        'kitchen', 'library', 'shop', 'store', 'market', 'ship', 'boat', 'train', 'plane', 'bus', 'car', 'tree',
        'jungle', 'desert', 'space', 'planet', 'moon', 'world', 'land', 'farm', 'zoo', 'circus', 'camp', 'tent',
        'bridge', 'tower', 'valley', 'sky', 'night', 'morning', 'evening', 'bed', 'table', 'door', 'window',
      ],
    },
    {
      key: 'what',
      label: 'what happened',
      words: [
        'went', 'go', 'goes', 'going', 'said', 'says', 'say', 'shouted', 'asked', 'told', 'answered', 'found',
        'find', 'finds', 'saw', 'see', 'sees', 'looked', 'look', 'ran', 'run', 'runs', 'walked', 'walk',
        'jumped', 'jump', 'flew', 'fly', 'swam', 'swim', 'climbed', 'climb', 'opened', 'open', 'closed', 'close',
        'helped', 'help', 'tried', 'try', 'made', 'make', 'took', 'take', 'gave', 'give', 'got', 'get', 'put',
        'picked', 'caught', 'catch', 'ate', 'eat', 'drank', 'drink', 'read', 'wrote', 'drew', 'built', 'broke',
        'fixed', 'solved', 'escaped', 'rescued', 'saved', 'lost', 'hid', 'hide', 'fell', 'fall', 'met', 'meet',
        'left', 'leave', 'came', 'come', 'arrived', 'started', 'stopped', 'turned', 'played', 'play', 'laughed',
        'cried', 'smiled', 'whispered', 'wanted', 'want', 'needed', 'need', 'decided', 'discovered', 'learned',
        'learnt', 'searched', 'waited', 'watched', 'heard', 'listened', 'called', 'pushed', 'pulled', 'carried',
        'dropped', 'threw', 'kicked', 'held', 'kept', 'stood', 'sat', 'slept', 'woke', 'rode', 'drove', 'sailed',
        'fought', 'won', 'led', 'followed', 'chased', 'hugged', 'shared', 'planted', 'cooked', 'cleaned',
        'finished', 'began', 'begun', 'named',
      ],
      pastTense: true,
    },
    {
      key: 'how',
      label: 'how someone felt',
      words: [
        'happy', 'sad', 'angry', 'cross', 'scared', 'afraid', 'frightened', 'excited', 'worried', 'surprised',
        'amazed', 'glad', 'proud', 'brave', 'kind', 'mean', 'lonely', 'nervous', 'upset', 'pleased', 'confused',
        'shy', 'tired', 'bored', 'calm', 'safe', 'sorry', 'grateful', 'thankful', 'hopeful', 'curious', 'laughed',
        'cried', 'smiled', 'loved', 'love', 'liked', 'like', 'hated', 'hate', 'enjoyed', 'enjoy', 'felt', 'feels',
        'feel', 'feeling', 'thought', 'think', 'thinks', 'wondered', 'wonder', 'wished', 'wish', 'hoped', 'hope',
        'realised', 'realized', 'knew', 'know', 'idea', 'dream', 'dreamed', 'dreamt', 'missed', 'wanted', 'want',
      ],
    },
    {
      key: 'turn',
      label: 'what happened next',
      words: [
        'but', 'suddenly', 'however', 'because', 'so', 'then', 'finally', 'until', 'when', 'after', 'before',
        'luckily', 'unfortunately', 'instead', 'although', 'while', 'if', 'decided', 'tried', 'helped', 'solved',
        'escaped', 'rescued', 'found', 'lost', 'caught', 'fixed', 'saved', 'won', 'began', 'started', 'stopped',
        'discovered', 'realised', 'realized', 'learned', 'learnt', 'met', 'arrived', 'returned', 'gave', 'took',
        'opened', 'closed', 'ran', 'flew', 'fell', 'jumped', 'shouted', 'whispered', 'went', 'came', 'became',
      ],
      phrases: ['but then', 'so then', 'after that', 'one day', 'the next day', 'all of a sudden', 'once upon a time'],
    },
    {
      key: 'end',
      label: 'how it ended',
      words: [
        'finally', 'lastly', 'end', 'ended', 'ending', 'finished', 'home', 'together', 'forever', 'happy',
        'happily', 'friends', 'best', 'favourite', 'favorite', 'loved', 'liked', 'recommend', 'hope', 'wished',
        'next', 'again', 'peaceful', 'safe', 'proud', 'lesson', 'moral', 'learnt', 'learned', 'realised',
        'realized',
      ],
      phrases: ['the end', 'in the end', 'at last', 'next time', 'once again', 'happily ever after', 'they lived', 'back home', 'from then on', "can't wait", 'cant wait'],
      tailOnly: true,
    },
  ];

  function countWords(text) {
    const matches = String(text || '').match(/[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)?/g);
    return matches ? matches.length : 0;
  }

  function tokensOf(text) {
    const matches = String(text || '').toLowerCase().replace(/[’]/g, "'").match(/[a-z0-9]+(?:'[a-z0-9]+)?/g);
    return matches || [];
  }

  function detectClues(text) {
    const tokens = tokensOf(text);
    const normalized = ' ' + tokens.join(' ') + ' ';
    const tailStart = Math.max(0, tokens.length - Math.max(8, Math.ceil(tokens.length * 0.3)));
    const tail = ' ' + tokens.slice(tailStart).join(' ') + ' ';
    const rawTokens = String(text || '').match(/[A-Za-z][A-Za-z'’]*/g) || [];
    const properNames = rawTokens.slice(1).filter((word) => /^[A-Z][a-z]{2,}/.test(word) && !CAP_STOP.has(word.toLowerCase()));
    const results = [];

    CLUE_GROUPS.forEach((group) => {
      const haystack = group.tailOnly ? tail : normalized;
      let hit = group.words.some((word) => haystack.includes(' ' + word + ' '));
      if (!hit && group.phrases) {
        const phraseText = group.tailOnly ? tail : normalized;
        hit = group.phrases.some((phrase) => phraseText.includes(' ' + phrase + ' '));
      }
      if (!hit && group.pastTense) hit = tokens.some((word) => /^[a-z]{3,}ed$/.test(word));
      if (!hit && group.key === 'who' && properNames.length > 0) hit = true;
      results.push({ key: group.key, label: group.label, hit });
    });

    const missed = results.filter((item) => !item.hit).map((item) => item.label);
    return { groups: results, hits: results.length - missed.length, missed, properNames };
  }

  function joinIdeas(items) {
    if (items.length <= 1) return items[0] || '';
    if (items.length === 2) return items[0] + ' and ' + items[1];
    return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
  }

  function buildFeedback(score, words, clues) {
    if (score >= 9) return 'Brilliant! You remembered so much of the story. Keep going!';
    if (words < 12) return 'You made a great start. Next time, tell who was there and what happened.';
    if (clues.missed.length === 0) return 'Great storytelling! Add a little more detail next time to reach the top score.';
    if (clues.missed.length >= 3) return 'Great start! Tell a little more about ' + joinIdeas(clues.missed.slice(0, 2)) + '.';
    return 'Great storytelling! Next time, add ' + clues.missed[0] + '.';
  }

  function levelLabel(level) {
    if (level === 'easy') return 'Easy';
    if (level === 'stretch') return 'Stretch';
    return 'Just right';
  }

  function quizScore(correct) {
    return clampInt(correct, 0, QUIZ_QUESTION_COUNT, 0) * 3 + 1;
  }

  function quizFeedback(correct) {
    if (correct >= 3) return 'Perfect! You remembered every detail. Brilliant reading!';
    if (correct === 2) return 'Great reading! You caught most of the details. One more read will make it perfect.';
    if (correct === 1) return 'Nice try! You caught one detail. Read it once more and see how many you catch next time.';
    return 'Good effort! Read it once more and see how many details you catch next time.';
  }

  function evaluateReading(input) {
    const transcript = cleanText(input.text, 4000);
    const words = countWords(transcript);
    const clues = detectClues(transcript);
    const pageFrom = clampInt(input.pageFrom, 1, 9999, 1);
    const pageTo = clampInt(input.pageTo, pageFrom, 9999, pageFrom);
    const pages = pageTo - pageFrom + 1;

    let telling = 0;
    if (words > 0) {
      if (words >= 45) telling = 4;
      else if (words >= 25) telling = 3;
      else if (words >= 12) telling = 2;
      else telling = 1;
    }

    let clueScore = 0;
    if (words >= 1 && clues.hits >= 1) clueScore = 1;
    if (words >= 8 && clues.hits >= 3) clueScore = 2;
    if (words >= 18 && clues.hits >= 5) clueScore = 3;
    if (words >= 28 && clues.hits === 6) clueScore = 4;

    const finishing = pages >= 8 ? 2 : 1;
    const score = telling + clueScore + finishing;
    const bonus = clues.hits >= 5 ? 5 : 0;
    const points = 10 + pages + score * 5 + bonus;
    const feedback = buildFeedback(score, words, clues);

    return {
      book: cleanText(input.book, 90) || 'My book',
      pageFrom,
      pageTo,
      pages,
      transcript,
      words,
      score,
      breakdown: { telling, clues: clueScore, finishing },
      clueHits: clues.hits,
      bonus,
      points,
      feedback,
    };
  }

  function pagesLabel(pageFrom, pageTo) {
    const from = clampInt(pageFrom, 1, 9999, 1);
    const to = clampInt(pageTo, from, 9999, from);
    return from === to ? 'Page ' + from : 'Pages ' + from + ' to ' + to;
  }

  /* ------------------------------------------------------------------ */
  /*  Numbers, dates, streak                                             */
  /* ------------------------------------------------------------------ */

  const numberFormat = new Intl.NumberFormat('en-US');
  const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function formatNumber(value) {
    return numberFormat.format(Number(value) || 0);
  }

  function pointsText(value) {
    return formatNumber(value) + ' ' + (Number(value) === 1 ? 'point' : 'points');
  }

  function localDateKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function computeStreak(list) {
    const days = new Set();
    list.forEach((session) => {
      const date = new Date(session.createdAt);
      if (!Number.isNaN(date.getTime())) days.add(localDateKey(date));
    });
    if (!days.size) return 0;

    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    if (!days.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);

    let streak = 0;
    while (days.has(localDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function totals() {
    return {
      points: sessions.reduce((sum, session) => sum + (Number(session.points) || 0), 0),
      books: sessions.length,
      streak: computeStreak(sessions),
      minutes: sessions.reduce((sum, session) => sum + (Number(session.minutes) || 0), 0),
    };
  }

  function updateStats() {
    const all = totals();
    const points = (accountTotals && accountTotals.totalPoints) != null ? accountTotals.totalPoints : all.points;
    const books = (accountTotals && accountTotals.sessionsCount) != null ? accountTotals.sessionsCount : all.books;
    const minutes = (accountTotals && accountTotals.totalMinutes) != null ? accountTotals.totalMinutes : all.minutes;
    if (el.pointsChipText) el.pointsChipText.textContent = pointsText(points);
    if (el.statPoints) el.statPoints.textContent = formatNumber(points);
    if (el.statMinutes) el.statMinutes.textContent = formatNumber(minutes);
    if (el.statBooks) el.statBooks.textContent = formatNumber(books);
  }

  function formatDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return dateFormat.format(date);
  }

  /* ------------------------------------------------------------------ */
  /*  Speech recognition: dictation                                      */
  /* ------------------------------------------------------------------ */

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognitionSupported = typeof SpeechRecognition === 'function';

  let recognition = null;
  let micState = 'idle'; // idle | starting | listening
  let micErrorText = '';
  let baseText = '';
  let sessionFinal = '';
  let interimText = '';
  let restartTimer = null;
  let restarting = false;
  let hasListenedOnce = false;
  let settingText = false;

  function getRecognitionLang() {
    const lang = String(navigator.language || 'en-US');
    if (/^en[-_]GB/i.test(lang)) return 'en-GB';
    if (/^en[-_]AU/i.test(lang)) return 'en-AU';
    if (/^en[-_]CA/i.test(lang)) return 'en-CA';
    if (/^en[-_]IN/i.test(lang)) return 'en-IN';
    return 'en-US';
  }

  function combineStoryParts() {
    return [baseText, sessionFinal, interimText]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function setStoryText(value) {
    settingText = true;
    el.storyInput.value = value;
    settingText = false;
    draft.story = value;
    saveDraft();
    syncStoryUI();
  }

  function insertStoryStarter(starter) {
    if (!el.storyInput) return;
    const piece = String(starter || '');
    if (!piece) return;
    if (micState !== 'idle') abortListeningForManualEdit();
    stopSpeaking();
    const current = el.storyInput.value;
    let next;
    if (!current.trim()) {
      next = piece;
    } else {
      const trimmed = current.replace(/\s+$/, '');
      next = trimmed + (trimmed.endsWith('\n') ? '' : ' ') + piece;
    }
    next = next.slice(0, 4000);
    baseText = next;
    clearStoryError();
    setStoryText(next);
    el.storyInput.focus();
    const end = el.storyInput.value.length;
    try { el.storyInput.setSelectionRange(end, end); } catch (_error) { /* not all inputs support selection */ }
    renderMicUI();
  }

  function commitSpeechSession() {
    const combined = combineStoryParts();
    baseText = combined;
    sessionFinal = '';
    interimText = '';
    if (el.storyInput.value !== combined) setStoryText(combined);
  }

  function clearRestartTimer() {
    if (restartTimer !== null) {
      window.clearTimeout(restartTimer);
      restartTimer = null;
    }
  }

  function abortRecognitionSilently() {
    clearRestartTimer();
    const active = recognition;
    micState = 'idle';
    restarting = false;
    sessionFinal = '';
    interimText = '';
    if (active) {
      try { active.abort(); } catch (_error) { /* already stopped */ }
    }
    renderMicUI();
  }

  function ensureRecognition() {
    if (!recognitionSupported || recognition) return recognition;
    try {
      recognition = new SpeechRecognition();
    } catch (_error) {
      return null;
    }
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = getRecognitionLang();

    recognition.onstart = () => {
      if (micState === 'idle') return;
      restarting = false;
      hasListenedOnce = true;
      if (micState !== 'listening') {
        micState = 'listening';
        renderMicUI();
      }
    };

    recognition.onresult = (event) => {
      if (micState === 'idle') return;
      restarting = false;
      let finalPart = '';
      let interimPart = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const piece = result && result[0] ? result[0].transcript : '';
        if (result && result.isFinal) finalPart += ' ' + piece;
        else interimPart += ' ' + piece;
      }
      sessionFinal = finalPart.replace(/\s+/g, ' ').trim();
      interimText = interimPart.replace(/\s+/g, ' ').trim();
      clearStoryError();
      setStoryText(combineStoryParts());
      if (micState !== 'listening') {
        micState = 'listening';
        renderMicUI();
      }
    };

    recognition.onerror = (event) => {
      if (micState === 'idle') return;
      const code = (event && event.error) || '';
      if (code === 'no-speech' || code === 'aborted') return;

      const wasRestart = restarting && hasListenedOnce;
      micState = 'idle';
      restarting = false;
      clearRestartTimer();
      commitSpeechSession();

      if (code === 'not-allowed' || code === 'service-not-allowed') {
        micErrorText = wasRestart
          ? 'Buddy stopped while you paused. Tap the mic to keep going, or type your story.'
          : 'Buddy needs permission to use the microphone. Tap the mic again and choose Allow, or type your story in the box.';
      } else if (code === 'audio-capture') {
        micErrorText = 'Buddy cannot find the microphone. Check that no other app is using it, or type your story.';
      } else if (code === 'network') {
        micErrorText = 'Buddy lost the connection that turns speech into words. Tap the mic to try again, or type your story.';
      } else if (code === 'language-not-supported') {
        micErrorText = 'Buddy does not have this language for listening. Type your story in the box, or check the keyboard language.';
      } else {
        micErrorText = 'Buddy could not hear that. Tap the mic to try again, or type your story.';
      }
      renderMicUI();
    };

    recognition.onend = () => {
      restarting = false;
      if (micState === 'idle') return;
      commitSpeechSession();
      clearRestartTimer();
      restartTimer = window.setTimeout(() => {
        restartTimer = null;
        if (micState === 'idle' || !recognition) return;
        restarting = true;
        try {
          recognition.lang = getRecognitionLang();
          recognition.start();
        } catch (_error) {
          restarting = false;
          micState = 'idle';
          commitSpeechSession();
          micErrorText = 'Buddy stopped while you paused. Tap the mic to keep going, or type your story.';
          renderMicUI();
        }
      }, 260);
    };

    return recognition;
  }

  function startListening() {
    if (!recognitionSupported) return;
    clearStoryError();
    stopSpeaking();
    stopReadBackUI();
    micErrorText = '';
    clearRestartTimer();

    const api = ensureRecognition();
    if (!api) {
      micErrorText = 'Buddy cannot use the microphone here. Type your story in the box.';
      renderMicUI();
      return;
    }

    baseText = el.storyInput.value;
    sessionFinal = '';
    interimText = '';
    restarting = false;
    micState = 'starting';
    renderMicUI();

    try {
      api.lang = getRecognitionLang();
      api.start();
    } catch (_error) {
      micState = 'idle';
      micErrorText = 'Buddy could not start listening. Tap the mic to try again, or type your story.';
      renderMicUI();
    }
  }

  function stopListening() {
    clearRestartTimer();
    const wasActive = micState !== 'idle';
    micState = 'idle';
    restarting = false;
    if (wasActive) commitSpeechSession();
    const api = recognition;
    if (api) {
      try { api.abort(); } catch (_error) { /* already stopped */ }
    }
    sessionFinal = '';
    interimText = '';
    renderMicUI();
  }

  function renderMicUI() {
    if (!el.micBtn || !el.micStatus || !el.micHelp) return;
    const active = micState !== 'idle';
    el.micBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    el.micBtn.setAttribute('aria-label', active ? 'Stop talking' : 'Start talking');
    el.micBtn.disabled = !recognitionSupported;
    if (el.micStation) el.micStation.dataset.listening = micState === 'listening' ? 'true' : 'false';

    el.micHelp.classList.remove('is-error');
    if (!recognitionSupported) {
      el.micStatus.textContent = 'Talking is not available here';
      el.micHelp.textContent = 'Type your story in the box. On an iPad, you can also tap the mic on the keyboard.';
      el.micHelp.classList.add('is-error');
    } else if (active) {
      el.micStatus.textContent = micState === 'starting' ? 'Getting ready to listen...' : 'Listening. Tap stop when you are done.';
      el.micHelp.textContent = 'Keep going. Buddy is writing down your words.';
    } else if (micErrorText) {
      el.micStatus.textContent = 'Buddy cannot hear right now';
      el.micHelp.textContent = micErrorText;
      el.micHelp.classList.add('is-error');
    } else {
      el.micStatus.textContent = 'Tap the mic and talk';
      el.micHelp.textContent = 'Buddy writes down your words. Take your time.';
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Speech synthesis: Buddy's voice                                    */
  /* ------------------------------------------------------------------ */

  const synth = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null;
  let voices = [];
  let activeUtterance = null;
  let speakingMode = null; // 'story' | 'celebration'

  function loadVoices() {
    if (!synth) return;
    try {
      voices = synth.getVoices() || [];
    } catch (_error) {
      voices = [];
    }
  }

  function pickVoice() {
    if (!synth) return null;
    if (!voices.length) loadVoices();
    const english = voices.filter((voice) => /^en([-_]|$)/i.test(voice.lang || ''));
    if (!english.length) return null;
    const preferred = [
      /Samantha/i, /Karen/i, /Moira/i, /Daniel/i, /Google UK English Female/i, /Google US English/i,
      /Aria/i, /Jenny/i, /Microsoft (Zira|Aria|Jenny|Libby|Sonia)/i,
    ];
    for (let i = 0; i < preferred.length; i += 1) {
      const match = english.find((voice) => preferred[i].test(voice.name || ''));
      if (match) return match;
    }
    return english.find((voice) => /^en[-_]GB/i.test(voice.lang)) || english.find((voice) => /^en[-_]US/i.test(voice.lang)) || english[0];
  }

  function speakText(text, options) {
    const settings = options || {};
    if (!synth) {
      if (settings.onend) settings.onend();
      return false;
    }
    const wasBusy = synth.speaking || synth.pending;
    if (wasBusy) synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = settings.rate || 0.94;
    utterance.pitch = settings.pitch || 1.04;
    utterance.volume = 1;

    utterance.onend = () => {
      if (activeUtterance === utterance) activeUtterance = null;
      if (settings.onend) settings.onend();
    };
    utterance.onerror = () => {
      if (activeUtterance === utterance) activeUtterance = null;
      if (settings.onend) settings.onend();
    };

    activeUtterance = utterance;
    const begin = () => {
      try {
        synth.speak(utterance);
      } catch (_error) {
        activeUtterance = null;
        if (settings.onend) settings.onend();
      }
    };

    if (wasBusy) window.setTimeout(begin, 60);
    else begin();
    return true;
  }

  function stopSpeaking() {
    const wasSpeaking = speakingMode !== null || activeUtterance !== null;
    speakingMode = null;
    activeUtterance = null;
    if (synth) {
      try {
        if (synth.speaking || synth.pending) synth.cancel();
      } catch (_error) { /* nothing to cancel */ }
    }
    if (wasSpeaking) {
      setReadBackUI(false);
      setPassageReadUI(false);
    }
  }

  function setReadBackUI(isSpeaking) {
    if (!el.readBack || !el.readBackLabel) return;
    el.readBackLabel.textContent = isSpeaking ? 'Stop reading' : 'Read it back';
    el.readBack.dataset.speaking = isSpeaking ? 'true' : 'false';
  }

  function stopReadBackUI() {
    setReadBackUI(false);
  }

  function setPassageReadUI(isSpeaking) {
    if (!el.passageRead || !el.passageReadLabel) return;
    el.passageReadLabel.textContent = isSpeaking ? 'Stop reading' : 'Read to me';
    el.passageRead.setAttribute('aria-pressed', isSpeaking ? 'true' : 'false');
  }

  function togglePassageRead() {
    if (!activePassage) return;
    if (speakingMode === 'passage') {
      stopSpeaking();
      return;
    }
    stopListening();
    stopSpeaking();
    speakingMode = 'passage';
    setPassageReadUI(true);
    const started = speakText(activePassage.story.text, {
      rate: 0.9,
      pitch: 1.02,
      onend: () => {
        if (speakingMode === 'passage') {
          speakingMode = null;
          setPassageReadUI(false);
        }
      },
    });
    if (!started) {
      speakingMode = null;
      setPassageReadUI(false);
    }
  }

  function toggleReadBack() {
    if (speakingMode === 'story') {
      stopSpeaking();
      return;
    }
    const text = el.storyInput.value.trim();
    if (!text) return;
    stopListening();
    stopSpeaking();
    speakingMode = 'story';
    setReadBackUI(true);
    const started = speakText(text, {
      rate: 0.94,
      pitch: 1.04,
      onend: () => {
        if (speakingMode === 'story') {
          speakingMode = null;
          setReadBackUI(false);
        }
      },
    });
    if (!started) {
      speakingMode = null;
      setReadBackUI(false);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Story UI                                                           */
  /* ------------------------------------------------------------------ */

  function clearStoryError() {
    if (!el.storyError) return;
    el.storyError.hidden = true;
    el.storyError.textContent = '';
    if (el.storyHelp) el.storyHelp.hidden = false;
    el.storyInput.removeAttribute('aria-invalid');
  }

  function showStoryError(message) {
    el.storyError.textContent = message;
    el.storyError.hidden = false;
    if (el.storyHelp) el.storyHelp.hidden = true;
    el.storyInput.setAttribute('aria-invalid', 'true');
  }

  function syncStoryUI() {
    if (!el.storyInput) return;
    const words = countWords(el.storyInput.value);
    el.wordCount.textContent = words === 1 ? '1 word' : words + ' words';
    el.readBack.disabled = words === 0 || !synth;
    el.readBack.hidden = !synth;
    el.clearStory.disabled = words === 0;
    if (words === 0 && speakingMode === 'story') stopSpeaking();
    if (words === 0) setReadBackUI(false);
  }

  function abortListeningForManualEdit() {
    clearRestartTimer();
    micState = 'idle';
    restarting = false;
    sessionFinal = '';
    interimText = '';
    if (recognition) {
      try { recognition.abort(); } catch (_error) { /* already stopped */ }
    }
    renderMicUI();
  }

  /* ------------------------------------------------------------------ */
  /*  Book form                                                          */
  /* ------------------------------------------------------------------ */

  const HELP_NAME = 'The name on the cover is perfect.';
  const HELP_PAGES = 'Use the page numbers in your book.';

  function parsePage(value) {
    const text = String(value == null ? '' : value).trim();
    if (!/^\d+$/.test(text)) return null;
    const number = Number(text);
    if (!Number.isFinite(number) || number < 1 || number > 9999) return null;
    return number;
  }

  function setHelpError(node, message) {
    if (!node) return;
    node.textContent = message;
    node.classList.add('is-error');
  }

  function resetHelp(node, message) {
    if (!node) return;
    node.textContent = message;
    node.classList.remove('is-error');
  }

  function clearBookErrors() {
    el.bookName.removeAttribute('aria-invalid');
    el.pageFrom.removeAttribute('aria-invalid');
    el.pageTo.removeAttribute('aria-invalid');
    resetHelp(el.bookNameHelp, HELP_NAME);
    resetHelp(el.pagesHelp, HELP_PAGES);
  }

  function clearNameError() {
    el.bookName.removeAttribute('aria-invalid');
    resetHelp(el.bookNameHelp, HELP_NAME);
  }

  function clearPagesError() {
    el.pageFrom.removeAttribute('aria-invalid');
    el.pageTo.removeAttribute('aria-invalid');
    resetHelp(el.pagesHelp, HELP_PAGES);
  }

  function updateSlip() {
    const title = el.bookName.value.trim();
    const author = el.bookAuthor.value.replace(/\s+/g, ' ').trim();
    const from = parsePage(el.pageFrom.value);
    const to = parsePage(el.pageTo.value);
    el.slipTitle.textContent = title || 'Not named yet';
    el.slipAuthor.textContent = author || 'Not added yet';

    let pagesReady = false;
    if (from !== null && to !== null && to >= from) {
      const pages = to - from + 1;
      el.slipPages.textContent = pagesLabel(from, to);
      el.slipCount.hidden = false;
      el.slipCount.textContent = pages + (pages === 1 ? ' page read' : ' pages read');
      pagesReady = true;
    } else if (from !== null && to === null) {
      el.slipPages.textContent = 'Starts on page ' + from;
      el.slipCount.hidden = true;
    } else if (from === null && to !== null) {
      el.slipPages.textContent = 'Ends on page ' + to;
      el.slipCount.hidden = true;
    } else {
      el.slipPages.textContent = 'Not added yet';
      el.slipCount.hidden = true;
    }

    const ready = pagesReady && title.length > 0;
    el.slipStamp.textContent = ready ? 'Ready for Buddy' : 'Ready when you are';
    el.slipStamp.classList.toggle('is-ready', ready);
  }

  function prepareBookScreen(shouldFocus) {
    el.bookName.value = draft.book;
    el.bookAuthor.value = draft.author;
    el.pageFrom.value = draft.pageFrom;
    el.pageTo.value = draft.pageTo;
    clearBookErrors();
    updateSlip();
    if (shouldFocus) {
      window.setTimeout(() => {
        if (currentScreen === 'book') {
          el.bookName.focus({ preventScroll: true });
          const length = el.bookName.value.length;
          try { el.bookName.setSelectionRange(length, length); } catch (_error) { /* not all inputs support selection */ }
        }
      }, 40);
    }
  }

  function validateBook() {
    clearBookErrors();
    const book = el.bookName.value.replace(/\s+/g, ' ').trim();
    const author = cleanText(el.bookAuthor.value, 60);
    const from = parsePage(el.pageFrom.value);
    const to = parsePage(el.pageTo.value);
    let firstInvalid = null;
    let orderError = false;

    if (!book) {
      el.bookName.setAttribute('aria-invalid', 'true');
      setHelpError(el.bookNameHelp, 'Add the book title so Buddy knows what you read.');
      firstInvalid = firstInvalid || el.bookName;
    }

    if (from === null) {
      el.pageFrom.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || el.pageFrom;
    }
    if (to === null) {
      el.pageTo.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || el.pageTo;
    }
    if (from !== null && to !== null && from > to) {
      orderError = true;
      el.pageFrom.setAttribute('aria-invalid', 'true');
      el.pageTo.setAttribute('aria-invalid', 'true');
      firstInvalid = firstInvalid || el.pageTo;
    }

    if (from === null || to === null) {
      setHelpError(el.pagesHelp, 'Add the first and last page using numbers only.');
    } else if (orderError) {
      setHelpError(el.pagesHelp, 'The last page needs to be the same as or after the first page.');
    }

    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
      return null;
    }
    return { book, author, from, to };
  }

  function prepareTellScreen(shouldFocus) {
    el.tellBook.textContent = draft.book;
    el.tellPages.textContent = pagesLabel(draft.pageFrom, draft.pageTo);
    abortRecognitionSilently();
    micErrorText = '';
    micState = 'idle';
    baseText = draft.story;
    sessionFinal = '';
    interimText = '';
    settingText = true;
    el.storyInput.value = draft.story;
    settingText = false;
    clearStoryError();
    stopSpeaking();
    renderMicUI();
    syncStoryUI();
    if (shouldFocus) window.setTimeout(() => focusHeading('tell'), 0);
  }

  /* ------------------------------------------------------------------ */
  /*  Story shelf and content                                            */
  /* ------------------------------------------------------------------ */

  const LEVEL_KEYS = ['easy', 'growing', 'stretch'];

  function normaliseTitle(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function estimateMinutes(words) {
    return Math.max(1, Math.round(words / 110));
  }

  function sanitizeStory(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = cleanText(raw.title, 80);
    const text = String(raw.text == null ? '' : raw.text)
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 12000);
    if (title.length < 2 || text.length < 40) return null;
    const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
    if (rawQuestions.length !== QUIZ_QUESTION_COUNT) return null;
    const questions = rawQuestions.map(sanitizeQuizQuestion);
    if (questions.some((question) => !question)) return null;
    const prompts = new Set(questions.map((question) => question.prompt.toLowerCase()));
    if (prompts.size !== QUIZ_QUESTION_COUNT) return null;
    const level = LEVEL_KEYS.includes(raw.level) ? raw.level : 'growing';
    const wordCount = clampInt(raw.wordCount, 1, 5000, countWords(text));
    return {
      id: cleanText(raw.id, 80) || 'story-' + makeId(),
      title,
      level,
      levelLabel: cleanText(raw.levelLabel, 30) || levelLabel(level),
      topic: cleanText(raw.topic, 30) || 'surprise',
      wordCount,
      minutes: clampInt(raw.minutes, 1, 60, estimateMinutes(wordCount)),
      text,
      sourceNote: cleanText(raw.sourceNote, 240) || 'An original story written for Reading Buddy.',
      source: raw.source === 'ai' ? 'ai' : 'shelf',
      questions: questions.map((question) => ({
        prompt: question.prompt,
        options: question.options,
        answer: question.answer,
        hint: question.hint,
      })),
    };
  }

  function sanitizeBookNotes(rawNotes) {
    if (!Array.isArray(rawNotes)) return [];
    const notes = [];
    rawNotes.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const title = cleanText(raw.title, 90);
      const id = cleanText(raw.id, 60) || normaliseTitle(title).replace(/\s+/g, '-');
      if (!title || !id) return;
      const aliases = Array.isArray(raw.aliases)
        ? raw.aliases.map((alias) => cleanText(alias, 90)).filter(Boolean)
        : [];
      const sections = [];
      (Array.isArray(raw.sections) ? raw.sections : []).forEach((section) => {
        if (!section || typeof section !== 'object') return;
        const from = clampInt(section.from, 1, 9999, 0);
        const to = clampInt(section.to, from, 9999, from);
        if (!from || to < from) return;
        const rawQuestions = Array.isArray(section.questions) ? section.questions : [];
        if (rawQuestions.length !== QUIZ_QUESTION_COUNT) return;
        const questions = rawQuestions.map(sanitizeQuizQuestion);
        if (questions.some((question) => !question)) return;
        sections.push({
          from,
          to,
          label: cleanText(section.label, 160),
          sourceNote: cleanText(section.sourceNote, 260),
          questions: questions.map((question) => ({
            prompt: question.prompt,
            options: question.options,
            answer: question.answer,
            hint: question.hint,
          })),
        });
      });
      if (!sections.length) return;
      sections.sort((a, b) => a.from - b.from);
      notes.push({
        id,
        title,
        author: cleanText(raw.author, 60),
        aliases,
        edition: cleanText(raw.edition, 300),
        sections,
      });
    });
    return notes;
  }

  function fetchStaticJson(url) {
    return fetch(url).then((response) => {
      if (!response.ok) throw new Error('Could not load ' + url);
      return response.json();
    });
  }

  function loadContent(force) {
    if (contentPromise && !force) return contentPromise;
    content.status = 'loading';
    content.error = '';
    renderLibrary();
    contentPromise = Promise.all([
      fetchStaticJson('./content/stories.json'),
      fetchStaticJson('./content/book-notes.json'),
    ])
      .then(([storiesRaw, notesRaw]) => {
        const rawStories = storiesRaw && Array.isArray(storiesRaw.stories) ? storiesRaw.stories : [];
        const stories = rawStories.map(sanitizeStory).filter(Boolean);
        if (!stories.length) throw new Error('The story shelf is empty.');
        content.stories = stories;
        content.notes = sanitizeBookNotes(notesRaw && notesRaw.notes);
        content.status = 'ready';
        renderLibrary();
      })
      .catch(() => {
        content.status = 'error';
        content.error = 'Buddy could not open the story shelf. Check the internet and try again.';
        contentPromise = null;
        renderLibrary();
      });
    return contentPromise;
  }

  let contentPromise = null;

  function syncFilterButtons() {
    if (!el.levelFilters) return;
    Array.prototype.forEach.call(el.levelFilters.querySelectorAll('.filter'), (button) => {
      const active = button.dataset.level === libraryFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderLibrary() {
    if (!el.storyList || !el.libraryStatus) return;
    syncFilterButtons();
    if (content.status === 'loading') {
      el.storyList.replaceChildren();
      el.libraryStatus.textContent = 'Loading stories…';
      el.libraryStatus.classList.remove('is-error');
      el.libraryRetry.hidden = true;
      return;
    }
    if (content.status === 'error') {
      el.storyList.replaceChildren();
      el.libraryStatus.textContent = content.error || 'Buddy could not open the story shelf.';
      el.libraryStatus.classList.add('is-error');
      el.libraryRetry.hidden = false;
      return;
    }

    const stories = libraryFilter === 'all'
      ? content.stories
      : content.stories.filter((story) => story.level === libraryFilter);
    el.libraryStatus.classList.remove('is-error');
    el.libraryRetry.hidden = true;
    el.libraryStatus.textContent = stories.length === 0
      ? 'No stories at this level yet. Try asking Buddy for a new one.'
      : stories.length === 1
        ? '1 story ready to read.'
        : stories.length + ' stories ready to read.';

    el.storyList.replaceChildren();
    stories.forEach((story) => {
      const item = makeNode('li', 'story-list__item');
      const button = makeNode('button', 'story-card');
      button.type = 'button';
      button.dataset.storyId = story.id;
      button.setAttribute('aria-label', 'Read ' + story.title + ', ' + story.levelLabel + ' level');

      const art = makeNode('span', 'story-card__art');
      art.setAttribute('aria-hidden', 'true');
      art.appendChild(makeStoryArt(story));
      button.appendChild(art);

      const top = makeNode('span', 'story-card__top');
      const badge = makeNode('span', 'level-badge level-badge--' + story.level, story.levelLabel);
      top.appendChild(badge);
      if (story.source === 'ai') top.appendChild(makeNode('span', 'story-card__new', 'New from Buddy'));
      const time = makeNode('span', 'story-card__time', story.minutes + ' min read');
      top.appendChild(time);

      button.appendChild(top);
      button.appendChild(makeNode('span', 'story-card__title', story.title));
      button.appendChild(makeNode('span', 'story-card__meta', formatNumber(story.wordCount) + ' words'));
      button.appendChild(makeNode('span', 'story-card__go', 'Read this story'));
      item.appendChild(button);
      el.storyList.appendChild(item);
    });
  }

  function openLibrary() {
    stopSpeaking();
    showScreen('library', { historyMode: 'push' });
  }

  function openStory(storyId) {
    const story = content.stories.find((item) => item.id === storyId);
    if (!story) return;
    stopSpeaking();
    activePassage = { story };
    showScreen('passage', { historyMode: 'push' });
  }

  function renderPassage() {
    if (!activePassage) return;
    const story = activePassage.story;
    el.passageTitle.textContent = story.title;
    el.passageMeta.textContent = story.levelLabel + ' story, ' + formatNumber(story.wordCount) + ' words, about ' + story.minutes + (story.minutes === 1 ? ' minute' : ' minutes');
    if (el.passageArt) {
      el.passageArt.replaceChildren();
      el.passageArt.appendChild(makeStoryArt(story));
    }
    const paragraphs = story.text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
    el.passageText.replaceChildren();
    paragraphs.forEach((paragraph) => el.passageText.appendChild(makeNode('p', '', paragraph)));
    el.passageNote.textContent = story.sourceNote || '';
    el.passageNote.hidden = !story.sourceNote;
    el.passageRead.hidden = !synth;
    setPassageReadUI(false);
  }

  /* ------------------------------------------------------------------ */
  /*  Buddy API                                                          */
  /* ------------------------------------------------------------------ */

  async function requestJson(path, options) {
    const opts = options || {};
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), opts.timeoutMs || 60000) : null;
    let response;
    try {
      response = await fetch(API_BASE + path, {
        method: opts.method || 'GET',
        headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
        body: opts.body,
        signal: controller ? controller.signal : undefined,
      });
    } catch (error) {
      if (timer !== null) window.clearTimeout(timer);
      if (error && error.name === 'AbortError') {
        throw new Error('Buddy took too long to answer. Please try again.');
      }
      throw new Error('Buddy could not reach the story server. Check the internet and try again.');
    }
    if (timer !== null) window.clearTimeout(timer);

    let data = null;
    try {
      data = await response.json();
    } catch (_error) {
      data = null;
    }
    if (!response.ok || !data || data.ok === false) {
      const message = data && data.error && data.error.message
        ? data.error.message
        : 'Buddy could not answer just now. Please try again.';
      throw new Error(message);
    }
    return data;
  }

  async function apiPost(path, body) {
    return requestJson(path, { method: 'POST', body: JSON.stringify(body), timeoutMs: 20000 });
  }

  function announce(message) {
    if (el.appStatus) el.appStatus.textContent = message || '';
  }

  function friendlyName() {
    return (currentUser && currentUser.name) ? currentUser.name : 'Reader';
  }

  function childName() {
    if (!currentUser || !currentUser.name) return 'Reader';
    return currentUser.name.split(/\s+/)[0] || 'Reader';
  }

  function resetTalkState() {
    if (talkSaveTimer) {
      window.clearTimeout(talkSaveTimer);
      talkSaveTimer = null;
    }
    askTalk = null;
    renderedTalk = null;
    renderedTalkSessionId = null;
    talkQuestions = null;
    talkRequestKey = '';
    talkKeyIndex = 0;
    talkBankRound = 0;
    talkBatch = 0;
    talkFetchToken += 1;
    talkLastSynced = '';
  }

  function renderAccount() {
    const signedIn = !!currentUser;
    document.body.classList.toggle('auth-locked', !signedIn);
    if (el.profileClose) el.profileClose.hidden = !signedIn;
    if (el.topProfileLabel) el.topProfileLabel.textContent = signedIn ? ('Hi, ' + currentUser.name.split(/\s+/)[0]) : 'Log in / Sign up';
    if (el.profileSignedIn) el.profileSignedIn.hidden = !signedIn;
    if (el.profileSignedOut) el.profileSignedOut.hidden = signedIn;
    if (el.profileSummary) {
      el.profileSummary.textContent = signedIn
        ? 'Your reading is saved to this account.'
        : 'Log in or sign up to start reading.';
    }
    if (signedIn && accountTotals) {
      if (el.profileName) el.profileName.textContent = currentUser.name;
      if (el.profileUsername) el.profileUsername.textContent = '@' + currentUser.username;
      if (el.profileMinutes) el.profileMinutes.textContent = String(accountTotals.totalMinutes || 0);
      if (el.profilePoints) el.profilePoints.textContent = String(accountTotals.totalPoints || 0);
      if (el.profileSessions) el.profileSessions.textContent = String(accountTotals.sessionsCount || 0);
      if (el.profileGoalLabel) el.profileGoalLabel.textContent = Math.min(accountTotals.totalMinutes || 0, CERTIFICATE_MINUTES) + ' / ' + CERTIFICATE_MINUTES + ' minutes';
      if (el.profileGoalBar) el.profileGoalBar.style.width = Math.min(100, ((accountTotals.totalMinutes || 0) / CERTIFICATE_MINUTES) * 100) + '%';
      if (el.profileOpenCertificate) el.profileOpenCertificate.hidden = !(accountTotals.certificateEarned);
    }
    if (el.homeProgressNote) {
      if (signedIn && accountTotals) {
        const mins = accountTotals.totalMinutes || 0;
        const minsLabel = mins + (mins === 1 ? ' minute' : ' minutes');
        if (accountTotals.certificateEarned) {
          el.homeProgressNote.textContent = 'You have read ' + minsLabel + '. Your 60-minute certificate is ready!';
        } else {
          const left = Math.max(0, CERTIFICATE_MINUTES - mins);
          el.homeProgressNote.textContent = 'You have read ' + minsLabel + '. ' + left + (left === 1 ? ' more minute' : ' more minutes') + ' until your certificate.';
        }
      } else {
        el.homeProgressNote.textContent = 'Log in to save your reading and earn a 60-minute certificate.';
      }
    }
    updateStats();
  }

  async function loadAccount() {
    try {
      const data = await requestJson('/api/auth/me', { method: 'GET', timeoutMs: 15000 });
      currentUser = data.user || null;
      accountTotals = data.totals || null;
    } catch (_error) {
      currentUser = null;
      accountTotals = null;
    }
    renderAccount();
    if (!currentUser) {
      showAuthTab('signup');
      openProfileDialog();
    }
  }

  function openProfileDialog() {
    if (!el.profileDialog || el.profileDialog.open) return;
    setAuthError(el.authLoginError, '');
    setAuthError(el.authSignupError, '');
    if (el.profileStatus) el.profileStatus.textContent = '';
    el.profileDialog.showModal();
  }

  function closeProfileDialog() {
    if (!currentUser) return;
    if (el.profileDialog && el.profileDialog.open) el.profileDialog.close();
  }

  function showAuthTab(which) {
    const login = which === 'login';
    if (el.authTabLogin) { el.authTabLogin.classList.toggle('is-active', login); el.authTabLogin.setAttribute('aria-selected', login ? 'true' : 'false'); }
    if (el.authTabSignup) { el.authTabSignup.classList.toggle('is-active', !login); el.authTabSignup.setAttribute('aria-selected', !login ? 'true' : 'false'); }
    if (el.authLogin) el.authLogin.hidden = !login;
    if (el.authSignup) el.authSignup.hidden = login;
  }

  function setAuthError(node, message) {
    if (!node) return;
    node.textContent = message || '';
    node.hidden = !message;
  }

  async function handleSignupSubmit(event) {
    event.preventDefault();
    setAuthError(el.authSignupError, '');
    const name = String(el.signupName.value || '').trim();
    const username = String(el.signupUsername.value || '').trim();
    const pin = String(el.signupPin.value || '').trim();
    if (name.length < 2) return setAuthError(el.authSignupError, 'Please enter your name.');
    if (username.length < 3) return setAuthError(el.authSignupError, 'Please choose a username (at least 3 characters).');
    if (!/^\d{4,6}$/.test(pin)) return setAuthError(el.authSignupError, 'Please choose a 4 to 6 digit PIN.');
    try {
      const data = await apiPost('/api/auth/signup', { name, username, pin });
      resetTalkState();
      currentUser = data.user;
      accountTotals = data.totals;
      accountLog = [];
      accountLogLoaded = false;
      accountLogError = '';
      renderAccount();
      showAuthTab('login');
      el.authSignup.reset();
      closeProfileDialog();
      announce('Welcome, ' + currentUser.name + '!');
    } catch (error) {
      setAuthError(el.authSignupError, error.message || 'Could not make your account.');
    }
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    setAuthError(el.authLoginError, '');
    const username = String(el.loginUsername.value || '').trim();
    const pin = String(el.loginPin.value || '').trim();
    if (!username || !pin) return setAuthError(el.authLoginError, 'Enter your username and PIN.');
    try {
      const data = await apiPost('/api/auth/login', { username, pin });
      resetTalkState();
      currentUser = data.user;
      accountTotals = data.totals;
      accountLog = [];
      accountLogLoaded = false;
      accountLogError = '';
      renderAccount();
      closeProfileDialog();
      announce('Logged in as ' + currentUser.name + '.');
    } catch (error) {
      setAuthError(el.authLoginError, error.message || 'Could not log in.');
    }
  }

  async function handleLogout() {
    try { await apiPost('/api/auth/logout', {}); } catch (_e) {}
    resetTalkState();
    currentUser = null;
    accountTotals = null;
    accountLog = [];
    accountLogLoaded = false;
    accountLogError = '';
    lastResult = null;
    activeQuiz = null;
    activePassage = null;
    lookupContext = null;
    lookupToken += 1;
    lookupBusy = false;
    stopLookupProgress();
    stopListening();
    stopSpeaking();
    stopQuizVoice();
    stopTalkVoice();
    resetQuizState();
    draft = emptyDraft();
    saveDraft();
    if (el.logDialog && el.logDialog.open) el.logDialog.close();
    if (el.certificateDialog && el.certificateDialog.open) el.certificateDialog.close();
    if (el.videoDialog && el.videoDialog.open) closeVideo();
    renderAccount();
    showAuthTab('login');
    showScreen('home', { historyMode: 'replace', focus: false });
    openProfileDialog();
    announce('Logged out.');
  }

  function sessionToLogPayload(session, minutes) {
    return {
      id: session.id,
      kind: session.kind,
      bookTitle: session.book || '',
      author: session.author || '',
      pageFrom: session.pageFrom || '',
      pageTo: session.pageTo || '',
      minutes: Math.max(0, Math.min(600, Math.round(Number(minutes) || 0))),
      score: Number(session.score) || 0,
      correct: Number(session.correct) || 0,
      questionCount: Array.isArray(session.questions) ? session.questions.length : 0,
      points: Number(session.points) || 0,
      passed: !(session.kind !== 'retell' && Number(session.correct) <= REREAD_MAX_CORRECT),
      sourceNote: session.sourceNote || '',
      questions: session.questions || [],
      bonus: session.bonus || 0,
      pages: session.pages || 0,
      breakdown: session.breakdown || null,
      talk: Array.isArray(session.talk) ? session.talk : [],
      createdAt: session.createdAt || new Date().toISOString(),
    };
  }

  function queueSessionSave(task) {
    const run = () => task();
    sessionSaveQueue = sessionSaveQueue.then(run, run);
    return sessionSaveQueue;
  }

  async function saveReadingToServer(session, minutes) {
    if (!currentUser) return null;
    try {
      const data = await apiPost('/api/reading/log', sessionToLogPayload(session, minutes));
      if (data && data.totals) accountTotals = data.totals;
      renderAccount();
      return data;
    } catch (error) {
      return { error: error.message || 'Could not save right now.' };
    }
  }

  function openCertificate() {
    if (!el.certificateDialog) return;
    const name = friendlyName();
    const minutes = (accountTotals && accountTotals.totalMinutes) || 0;
    if (el.certificateName) el.certificateName.textContent = name;
    if (el.certificateMessage) el.certificateMessage.textContent = 'Congratulations, ' + name + '! You have read 60 minutes.';
    if (el.certificateDetail) el.certificateDetail.textContent = 'You have read ' + minutes + ' minutes with Reading Buddy.';
    if (el.certificateDate) el.certificateDate.textContent = 'Awarded on ' + new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    el.certificateDialog.showModal();
  }

  function syncVideoNote() {
    if (!el.videoNote) return;
    el.videoNote.textContent = navigator.onLine === false
      ? 'You are offline. Connect to the internet to watch the video.'
      : 'Captions are included in the video. It plays with sound.';
  }

  function openVideo() {
    if (!el.videoDialog) return;
    syncVideoNote();
    if (typeof el.videoDialog.showModal === 'function') el.videoDialog.showModal();
    else el.videoDialog.setAttribute('open', '');
    if (el.videoCloseTop) el.videoCloseTop.focus();
  }

  function closeVideo() {
    if (el.keysVideo && !el.keysVideo.paused) el.keysVideo.pause();
    if (!el.videoDialog) return;
    if (el.videoDialog.open) el.videoDialog.close();
    else el.videoDialog.removeAttribute('open');
  }


  let quizRecognition = null;
  let quizVoiceListening = false;

  function normalizeSpeech(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function matchSpokenAnswer(transcript, options) {
    const t = normalizeSpeech(transcript);
    if (!t) return -1;
    const numberWords = { one: 0, two: 1, three: 2, four: 3, 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
    for (const [word, idx] of Object.entries(numberWords)) {
      if (idx < options.length) {
        const patterns = [word, 'option ' + word, 'answer ' + word, 'choice ' + word, 'letter ' + word];
        if (patterns.some((p) => t === p || t.startsWith(p + ' ') || t.endsWith(' ' + p))) return idx;
      }
    }
    let best = -1;
    let bestScore = 0;
    options.forEach((option, idx) => {
      const o = normalizeSpeech(option);
      if (!o) return;
      if (t === o) { best = idx; bestScore = 999; return; }
      if (t.includes(o) || o.includes(t)) {
        const score = Math.min(t.length, o.length);
        if (score > bestScore) { bestScore = score; best = idx; }
      } else {
        const words = o.split(' ').filter((w) => w.length > 2);
        const hits = words.filter((w) => t.includes(w)).length;
        if (hits > bestScore) { bestScore = hits; best = idx; }
      }
    });
    return bestScore > 0 ? best : -1;
  }

  function setQuizVoiceUi(listening, message) {
    quizVoiceListening = listening;
    if (el.quizMic) {
      el.quizMic.setAttribute('aria-pressed', listening ? 'true' : 'false');
      el.quizMic.classList.toggle('is-listening', listening);
    }
    if (el.quizMicLabel) el.quizMicLabel.textContent = listening ? 'Listening...' : 'Answer by voice';
    if (el.quizVoiceStatus) el.quizVoiceStatus.textContent = message || (listening ? 'Say the answer, or say A, B, or C.' : 'You can tap an answer or say it out loud.');
  }

  function stopQuizVoice() {
    if (quizRecognition) {
      try { quizRecognition.onresult = null; quizRecognition.onerror = null; quizRecognition.onend = null; quizRecognition.stop(); } catch (_e) {}
      quizRecognition = null;
    }
    setQuizVoiceUi(false);
  }

  function toggleQuizVoice() {
    if (quizVoiceListening) { stopQuizVoice(); return; }
    if (!activeQuiz) return;
    const q = activeQuiz.questions[activeQuiz.index];
    if (!q || quizAnswers[activeQuiz.index] !== null) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setQuizVoiceUi(false, 'Voice answers are not available on this browser. You can tap an answer.');
      return;
    }
    stopListening();
    stopQuizVoice();
    const rec = new SR();
    quizRecognition = rec;
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    setQuizVoiceUi(true, 'Listening... say the answer, or say A, B, or C.');
    rec.onresult = (event) => {
      const alts = [];
      for (let i = 0; i < event.results.length; i += 1) {
        for (let j = 0; j < event.results[i].length; j += 1) alts.push(event.results[i][j].transcript);
      }
      const transcript = alts[0] || '';
      const options = q.options || [];
      let idx = -1;
      for (const alt of alts) { idx = matchSpokenAnswer(alt, options); if (idx >= 0) break; }
      stopQuizVoice();
      if (idx >= 0) {
        setQuizVoiceUi(false, 'Heard "' + transcript + '".');
        chooseQuizAnswer(idx);
      } else {
        setQuizVoiceUi(false, 'I heard "' + transcript + '". Tap an answer or try again.');
      }
    };
    rec.onerror = () => { stopQuizVoice(); setQuizVoiceUi(false, 'I did not catch that. Tap an answer or try again.'); };
    rec.onend = () => { if (quizRecognition === rec) { quizRecognition = null; setQuizVoiceUi(false); } };
    try { rec.start(); } catch (_e) { stopQuizVoice(); setQuizVoiceUi(false, 'Could not start voice answer. Tap an answer instead.'); }
  }

  function syncDonePagesFromInputs() {
    if (!lastDoneSession || lastDoneSession.kind === 'story') return;
    const from = parsePage(el.minutesPageFrom && el.minutesPageFrom.value);
    const to = parsePage(el.minutesPageTo && el.minutesPageTo.value);
    if (from === null || to === null || to < from) return;
    lastDoneSession.pageFrom = from;
    lastDoneSession.pageTo = to;
    lastDoneSession.pages = to - from + 1;
  }

  async function autoSaveDoneSession(session) {
    if (!session || !currentUser || session._saved) return;
    const minutes = Math.max(0, Math.min(600, Math.round(Number(el.minutesRead && el.minutesRead.value) || Number(session.minutesSuggested) || 0)));
    if (el.minutesStatus) el.minutesStatus.textContent = 'Saving your reading...';
    const result = await queueSessionSave(() => saveReadingToServer(session, minutes));
    if (result && !result.error) {
      session._saved = true;
      session.minutes = minutes;
      persistState();
      if (el.minutesStatus) el.minutesStatus.textContent = 'Saved! Total minutes: ' + ((accountTotals && accountTotals.totalMinutes) || 0) + '.';
      if (result.certificateEarnedNow) {
        if (el.certificateBanner) {
          el.certificateBanner.hidden = false;
          if (el.certificateBannerText) el.certificateBannerText.textContent = 'Congratulations, ' + friendlyName() + '! You have read 60 minutes.';
        }
        openCertificate();
      }
    } else if (result && result.error) {
      if (el.minutesStatus) el.minutesStatus.textContent = 'Could not save right now. You can tap Save minutes to try again.';
    }
  }

  async function saveMinutesForCurrentSession() {
    if (!lastDoneSession) return;
    if (!currentUser) {
      openProfileDialog();
      if (el.minutesStatus) el.minutesStatus.textContent = 'Log in first, then save your minutes.';
      return;
    }
    syncDonePagesFromInputs();
    const minutes = Math.max(0, Math.min(600, Math.round(Number(el.minutesRead && el.minutesRead.value) || 0)));
    if (el.saveMinutes) el.saveMinutes.disabled = true;
    if (el.minutesStatus) el.minutesStatus.textContent = 'Saving...';
    const sessionToSave = lastDoneSession;
    const result = await queueSessionSave(() => saveReadingToServer(sessionToSave, minutes));
    if (el.saveMinutes) el.saveMinutes.disabled = false;
    if (result && result.error) {
      if (el.minutesStatus) el.minutesStatus.textContent = result.error;
      return;
    }
    lastDoneSession.minutes = minutes;
    lastDoneSession._saved = true;
    persistState();
    updateStats();
    const savedMessage = 'Saved! Total minutes: ' + ((accountTotals && accountTotals.totalMinutes) || 0) + '.';
    if (result && result.certificateEarnedNow) {
      if (el.minutesStatus) el.minutesStatus.textContent = savedMessage;
      if (el.certificateBanner) {
        el.certificateBanner.hidden = false;
        if (el.certificateBannerText) el.certificateBannerText.textContent = 'Congratulations, ' + friendlyName() + '! You have read 60 minutes.';
      }
      openCertificate();
    } else {
      renderDone(lastDoneSession);
      if (el.minutesStatus) el.minutesStatus.textContent = savedMessage;
    }
  }

  function askBookKey(book, author, from, to) {
    return [
      normaliseTitle(book),
      normaliseTitle(author || ''),
      String(from == null ? '' : from),
      String(to == null ? '' : to),
    ].join('|');
  }

  function askTalkStorageKey() {
    return currentUser && currentUser.id ? ASK_TALK_KEY_PREFIX + currentUser.id : '';
  }

  function loadAskTalk(book, author, from, to) {
    const title = cleanText(book, 90) || 'Your book';
    const authorName = cleanText(author, 60);
    const pageFrom = String(from == null ? '' : from);
    const pageTo = String(to == null ? '' : to);
    const key = askBookKey(title, authorName, pageFrom, pageTo);
    let talk = [];
    const storageKey = askTalkStorageKey();
    if (storageKey) {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.key === key && Array.isArray(parsed.talk)) talk = sanitizeTalk(parsed.talk);
        }
      } catch (_error) {
        /* A fresh question set is fine if stored answers cannot be read. */
      }
    }
    const pages = Math.max(1, Number(pageTo) - Number(pageFrom) + 1 || 1);
    return {
      id: 'ask:' + key,
      key,
      _ask: true,
      kind: 'retell',
      book: title,
      author: authorName,
      pageFrom,
      pageTo,
      pages,
      talk,
    };
  }

  function persistAskTalk() {
    if (!askTalk || !askTalk._ask) return;
    const storageKey = askTalkStorageKey();
    if (!storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        key: askTalk.key,
        talk: sanitizeTalk(askTalk.talk),
      }));
    } catch (_error) {
      /* The child can still finish the questions on this screen. */
    }
  }

  function clearAskTalk() {
    askTalk = null;
    const storageKey = askTalkStorageKey();
    if (!storageKey) return;
    try { window.localStorage.removeItem(storageKey); } catch (_error) { /* ignore */ }
  }

  function talkTarget() {
    if (currentScreen === 'ask' && askTalk) return askTalk;
    if (currentScreen === 'done' && lastDoneSession) return lastDoneSession;
    return null;
  }

  function isAskTarget(session) {
    return !!(session && session._ask);
  }

  function persistTalkTarget(session) {
    if (isAskTarget(session)) persistAskTalk();
    else persistState();
  }

  function mountTalkPanel(where) {
    if (!el.talkPanel) return;
    const slot = where === 'ask' ? el.askTalkSlot : el.doneTalkSlot;
    if (slot && el.talkPanel.parentElement !== slot) slot.appendChild(el.talkPanel);
  }

  function resetTalkRound(sessionId) {
    renderedTalkSessionId = sessionId;
    talkKeyIndex = 0;
    talkBankRound = 0;
    talkBatch = 0;
    talkQuestions = null;
    talkRequestKey = '';
    talkFetchToken += 1;
  }

  function setTalkStatus(message) {
    if (el.talkStatus) el.talkStatus.textContent = message || '';
  }

  function updateTalkMicUi() {
    if (el.talkMic) {
      el.talkMic.setAttribute('aria-pressed', talkListening ? 'true' : 'false');
      el.talkMic.classList.toggle('is-listening', talkListening);
    }
    if (el.talkMicLabel) el.talkMicLabel.textContent = talkListening ? 'Listening...' : 'Answer by voice';
  }

  function stopTalkVoice() {
    const active = talkRecognition;
    talkRecognition = null;
    talkListening = false;
    if (active) {
      try { active.onresult = null; active.onerror = null; active.onend = null; active.stop(); } catch (_e) {}
    }
    updateTalkMicUi();
  }

  function toggleTalkVoice() {
    if (talkListening) { stopTalkVoice(); setTalkStatus('Tap the mic again when you are ready to talk.'); return; }
    if (!el.talkAnswer) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setTalkStatus('Voice answers are not available on this browser. You can type your idea.');
      return;
    }
    stopListening();
    stopQuizVoice();
    const rec = new SR();
    talkRecognition = rec;
    rec.lang = getRecognitionLang();
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    talkListening = true;
    updateTalkMicUi();
    setTalkStatus('Listening... say your idea.');
    rec.onresult = (event) => {
      let heard = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = event.results[i] && event.results[i][0] ? event.results[i][0].transcript : '';
        heard += ' ' + piece;
      }
      heard = cleanText(heard, 600);
      if (heard) {
        const current = el.talkAnswer.value.trim();
        el.talkAnswer.value = (current ? current + ' ' : '') + heard;
        queueTalkAutosave();
      }
      stopTalkVoice();
      const target = talkTarget();
      setTalkStatus(heard
        ? (isAskTarget(target)
          ? 'Heard you. Saving your answer for ' + childName() + '.'
          : 'Heard you. Saving your answer to ' + childName() + '’s reading log.')
        : 'I did not catch that. Tap the mic and try again.');
    };
    rec.onerror = () => {
      stopTalkVoice();
      setTalkStatus('I did not catch that. You can type your idea or try the mic again.');
    };
    rec.onend = () => {
      if (talkRecognition === rec) {
        talkRecognition = null;
        talkListening = false;
        updateTalkMicUi();
      }
    };
    try { rec.start(); } catch (_e) {
      stopTalkVoice();
      setTalkStatus('Could not start the mic. You can type your idea.');
    }
  }

  function currentTalkEntry(key, round) {
    const lens = talkLensForRound(round);
    if (Array.isArray(talkQuestions)) {
      const generated = talkQuestions.find((item) => item.key === key.id);
      if (generated && generated.prompt) {
        return { prompt: generated.prompt, lens: normaliseTalkLens(generated.lens, lens) };
      }
    }
    const bank = key.prompts && key.prompts.length ? key.prompts : [{ lens, text: '' }];
    const index = ((Number(round) || 0) % bank.length + bank.length) % bank.length;
    const entry = bank[index];
    return { prompt: entry.text || '', lens: normaliseTalkLens(entry.lens, lens) };
  }

  function collectTalkPrompts(session) {
    const prompts = [];
    const add = (value) => {
      const prompt = cleanText(value, 180);
      if (prompt && !prompts.includes(prompt)) prompts.push(prompt);
    };
    if (session && Array.isArray(session.talk)) session.talk.forEach((item) => add(item && item.prompt));
    if (Array.isArray(talkQuestions)) talkQuestions.forEach((item) => add(item && item.prompt));
    sessions.slice(-10).reverse().forEach((entry) => {
      if (!entry || !Array.isArray(entry.talk)) return;
      entry.talk.forEach((item) => add(item && item.prompt));
    });
    return prompts.slice(0, 24);
  }

  async function requestTalkQuestions(session, extraExclude) {
    if (!session || !currentUser) return;
    const requestKey = session.id + ':' + talkBatch;
    if (talkRequestKey === requestKey) return;
    talkRequestKey = requestKey;
    const token = ++talkFetchToken;
    const exclude = collectTalkPrompts(session);
    (Array.isArray(extraExclude) ? extraExclude : []).forEach((value) => {
      const prompt = cleanText(value, 180);
      if (prompt && !exclude.includes(prompt) && exclude.length < 24) exclude.push(prompt);
    });
    try {
      const requestedLens = talkLensForRound(talkBatch);
      const data = await apiPost('/api/keys-questions', {
        level: session.kind === 'story' ? (session.level || 'growing') : 'growing',
        bookTitle: session.book || '',
        author: session.author || '',
        kind: session.kind || 'book',
        lens: requestedLens,
        exclude,
      });
      if (token !== talkFetchToken) return;
      if (!data || !data.found || !data.data || !Array.isArray(data.data.questions)) return;
      const questions = data.data.questions
        .map((item) => ({
          key: cleanText(item && item.key, 30),
          lens: normaliseTalkLens(item && item.lens, requestedLens),
          prompt: cleanText(item && item.prompt, 180),
        }))
        .filter((item) => COMPREHENSION_KEYS.some((key) => key.id === item.key) && item.prompt);
      if (questions.length !== COMPREHENSION_KEYS.length) return;
      talkQuestions = questions;
      const active = talkTarget();
      if (active && active.id === session.id) {
        const key = COMPREHENSION_KEYS[talkKeyIndex % COMPREHENSION_KEYS.length];
        const current = currentTalkEntry(key, talkBankRound);
        const saved = Array.isArray(session.talk)
          ? session.talk.find((item) => item.key === key.id && item.prompt === current.prompt)
          : null;
        if (!saved && el.talkAnswer && !el.talkAnswer.value.trim()) {
          renderTalkPrompt(session, { keepAnswer: true });
          setTalkStatus('Buddy made fresh questions just for you.');
        }
      }
    } catch (_error) {
      /* Ready-made prompts stay available without the backend. */
    }
  }

  function renderTalkPrompt(session, options) {
    if (!el.talkPanel || !session) return;
    const opts = options || {};
    const key = COMPREHENSION_KEYS[talkKeyIndex % COMPREHENSION_KEYS.length];
    const current = currentTalkEntry(key, talkBankRound);
    const prompt = current.prompt;
    renderedTalk = {
      sessionId: session.id,
      keyId: key.id,
      name: key.name,
      lens: current.lens,
      prompt,
    };
    if (el.talkKeyLabel) el.talkKeyLabel.textContent = 'Key ' + ((talkKeyIndex % COMPREHENSION_KEYS.length) + 1) + ' of ' + COMPREHENSION_KEYS.length + ': ' + key.name;
    if (el.talkLens) el.talkLens.textContent = talkLensLabel(current.lens);
    renderTalkTrack(session);
    if (el.talkPrompt) el.talkPrompt.textContent = prompt;
    const saved = Array.isArray(session.talk)
      ? session.talk.find((item) => item.key === key.id && item.prompt === prompt)
      : null;
    if (el.talkAnswer && !opts.keepAnswer) el.talkAnswer.value = saved ? saved.answer : '';
    if (isAskTarget(session)) {
      setTalkStatus(saved
        ? 'Saved for ' + childName() + '. It will be in ' + childName() + '’s reading log when you finish.'
        : 'Type your answer or tap Answer by voice. It is saved for ' + childName() + '.');
    } else {
      setTalkStatus(saved
        ? 'Saved under ' + childName() + '’s reading log.'
        : 'Type your answer or tap Answer by voice. It saves under ' + childName() + '’s log.');
    }
    stopTalkVoice();
    updateTalkMicUi();
  }

  function currentTalkSignature(keyId, prompt, answer, session) {
    const active = session || talkTarget() || lastDoneSession;
    return [active ? active.id : '', keyId || '', prompt || '', answer || ''].join('|');
  }

  function captureTalkAnswer() {
    const session = talkTarget();
    if (!session || !renderedTalk || renderedTalk.sessionId !== session.id) {
      return { changed: false, empty: true };
    }
    const answer = cleanText(el.talkAnswer && el.talkAnswer.value, 600);
    const talk = Array.isArray(session.talk) ? session.talk.slice() : [];
    const index = talk.findIndex((item) => item.key === renderedTalk.keyId && item.prompt === renderedTalk.prompt);
    if (!answer) {
      if (index < 0) return { changed: false, empty: true };
      talk.splice(index, 1);
      session.talk = talk;
      persistTalkTarget(session);
      renderTalkTrack(session);
      return { changed: true, empty: true };
    }
    const entry = {
      key: renderedTalk.keyId,
      name: renderedTalk.name,
      lens: renderedTalk.lens,
      prompt: renderedTalk.prompt,
      answer,
    };
    if (index >= 0 && talk[index].answer === answer && talk[index].lens === entry.lens) {
      return { changed: false, empty: false };
    }
    if (index >= 0) talk[index] = entry;
    else talk.push(entry);
    if (talk.length > 14) talk.splice(0, talk.length - 14);
    session.talk = talk;
    persistTalkTarget(session);
    renderTalkTrack(session);
    return { changed: true, empty: false };
  }

  async function performTalkSync(silent, targetSession) {
    const session = targetSession || talkTarget();
    if (!session) return false;
    if (!currentUser) {
      if (!silent) setTalkStatus('Log in to keep your answers under your name.');
      return false;
    }
    const displayed = renderedTalk && renderedTalk.sessionId === session.id ? renderedTalk : null;
    if (isAskTarget(session)) {
      persistAskTalk();
      const entry = displayed && Array.isArray(session.talk)
        ? session.talk.find((item) => item.key === displayed.keyId && item.prompt === displayed.prompt)
        : null;
      if (displayed && talkTarget() === session && renderedTalk === displayed) {
        setTalkStatus(entry
          ? 'Saved for ' + childName() + '. It will be in ' + childName() + '’s reading log when you finish.'
          : '');
      }
      return true;
    }
    syncDonePagesFromInputs();
    persistState();
    const minutes = Math.max(0, Math.min(600, Math.round(
      Number(el.minutesRead && el.minutesRead.value)
      || Number(session.minutes)
      || Number(session.minutesSuggested)
      || 0
    )));
    let sentAnswer = '';
    let sentEntryFound = false;
    const result = await queueSessionSave(() => {
      const outgoing = displayed && Array.isArray(session.talk)
        ? session.talk.find((item) => item.key === displayed.keyId && item.prompt === displayed.prompt)
        : null;
      sentEntryFound = !!outgoing;
      sentAnswer = outgoing ? outgoing.answer : '';
      return saveReadingToServer(session, minutes);
    });
    if (result && result.error) {
      talkLastSynced = '';
      if (lastDoneSession === session && renderedTalk === displayed) {
        setTalkStatus('Saved on this iPad. It will save to ' + childName() + '’s log when you are back online.');
      }
      return false;
    }
    session.minutes = minutes;
    session._saved = true;
    persistState();
    updateStats();
    if (result && result.certificateEarnedNow) {
      if (el.certificateBanner) {
        el.certificateBanner.hidden = false;
        if (el.certificateBannerText) el.certificateBannerText.textContent = 'Congratulations, ' + friendlyName() + '! You have read 60 minutes.';
      }
      openCertificate();
    }
    if (displayed) {
      const latestEntry = Array.isArray(session.talk)
        ? session.talk.find((item) => item.key === displayed.keyId && item.prompt === displayed.prompt)
        : null;
      const latestAnswer = latestEntry ? latestEntry.answer : '';
      if (latestAnswer === sentAnswer) {
        talkLastSynced = currentTalkSignature(displayed.keyId, displayed.prompt, sentAnswer, session);
      }
      if (lastDoneSession === session && renderedTalk === displayed && !talkSaveTimer && latestAnswer === sentAnswer) {
        if (!silent && el.minutesStatus) {
          el.minutesStatus.textContent = 'Saved! Total minutes: ' + ((accountTotals && accountTotals.totalMinutes) || 0) + '.';
        }
        setTalkStatus(sentEntryFound
          ? 'Saved under ' + childName() + '’s reading log.'
          : 'Answer removed from your reading log.');
      }
    }
    return true;
  }

  function syncTalkAnswer(silent, session) {
    const target = session || talkTarget();
    const run = () => performTalkSync(silent, target);
    talkSyncQueue = talkSyncQueue.then(run, run);
    return talkSyncQueue;
  }

  async function saveTalkAnswer(silent, options) {
    const session = talkTarget();
    if (!session || !renderedTalk) return false;
    const opts = options || {};
    stopTalkVoice();
    if (talkSaveTimer) {
      window.clearTimeout(talkSaveTimer);
      talkSaveTimer = null;
    }
    const hadSaved = Array.isArray(session.talk)
      && session.talk.some((item) => item.key === renderedTalk.keyId && item.prompt === renderedTalk.prompt);
    captureTalkAnswer();
    const answer = cleanText(el.talkAnswer && el.talkAnswer.value, 600);
    if (!answer && !hadSaved) {
      if (!silent) {
        setTalkStatus('Type your answer first, or tap Answer by voice.');
        if (el.talkAnswer) el.talkAnswer.focus();
      }
      return false;
    }
    if (!opts.force) {
      const signature = currentTalkSignature(renderedTalk.keyId, renderedTalk.prompt, answer, session);
      if (signature === talkLastSynced && (isAskTarget(session) || lastDoneSession._saved)) {
        return true;
      }
    }
    if (!currentUser) {
      if (!silent) openProfileDialog();
      setTalkStatus('Log in to keep your answers under your name.');
      return false;
    }
    if (!silent) {
      setTalkStatus(isAskTarget(session)
        ? 'Saving your answer for ' + childName() + '...'
        : 'Saving under ' + childName() + '’s reading log...');
    }
    return syncTalkAnswer(silent, session);
  }

  function queueTalkAutosave() {
    const session = talkTarget();
    if (!session || !renderedTalk) return;
    const captured = captureTalkAnswer();
    if (!captured.changed) return;
    if (talkSaveTimer) window.clearTimeout(talkSaveTimer);
    if (!currentUser) {
      setTalkStatus('Log in to keep your answers under your name.');
      return;
    }
    const ask = isAskTarget(session);
    setTalkStatus(captured.empty
      ? (ask ? 'Removing your answer for ' + childName() + '...' : 'Removing your answer from ' + childName() + '’s log...')
      : (ask ? 'Saving your answer for ' + childName() + '...' : 'Saving under ' + childName() + '’s reading log...'));
    talkSaveTimer = window.setTimeout(() => {
      talkSaveTimer = null;
      saveTalkAnswer(true);
    }, 900);
  }

  function flushTalkAutosave() {
    if (!talkSaveTimer) return Promise.resolve(true);
    window.clearTimeout(talkSaveTimer);
    talkSaveTimer = null;
    return saveTalkAnswer(true);
  }

  function readAgainFromDone() {
    if (!lastDoneSession) { showScreen('home', { historyMode: 'push' }); return; }
    if (lastDoneSession.kind === 'story') {
      const story = storyById.get(lastDoneSession.storyId) || activePassage && activePassage.story;
      if (story) { openStory(story.id); return; }
      showScreen('library', { historyMode: 'push' });
      return;
    }
    // book
    startOwnBookFlow(lastDoneSession.book || '', lastDoneSession.author || '', lastDoneSession.pageFrom || '', lastDoneSession.pageTo || '');
  }

  function startOwnBookFlow(book, author, from, to) {
    el.bookName.value = book || '';
    el.bookAuthor.value = author || '';
    el.pageFrom.value = from || '';
    el.pageTo.value = to || '';
    try { validateBookForm(); } catch (_e) {}
    showScreen('book', { historyMode: 'push' });
  }
  /* ------------------------------------------------------------------ */
  /*  Seed book matching                                                 */
  /* ------------------------------------------------------------------ */

  function findBookNote(title) {
    const key = normaliseTitle(title);
    if (!key) return null;
    const keyNoThe = key.replace(/^the /, '');
    return content.notes.find((note) => {
      const names = [note.title].concat(note.aliases || []).map(normaliseTitle).filter(Boolean);
      return names.some((name) => name === key || name.replace(/^the /, '') === keyNoThe);
    }) || null;
  }

  function buildSeededQuestions(sections) {
    const ordered = sections.slice().sort((a, b) => a.from - b.from);
    const picked = [];
    let round = 0;
    while (picked.length < QUIZ_QUESTION_COUNT && round < QUIZ_QUESTION_COUNT) {
      let addedThisRound = false;
      for (const section of ordered) {
        if (picked.length >= QUIZ_QUESTION_COUNT) break;
        if (round < section.questions.length) {
          picked.push({ section, raw: section.questions[round] });
          addedThisRound = true;
        }
      }
      if (!addedThisRound) break;
      round += 1;
    }
    return picked.length === QUIZ_QUESTION_COUNT ? picked : null;
  }

  function seededSourceNote(note, picked) {
    const ranges = [];
    picked.forEach((item) => {
      const label = 'pages ' + item.section.from + ' to ' + item.section.to;
      if (!ranges.includes(label)) ranges.push(label);
    });
    const noteText = 'Checked against the shelf copy of ' + note.title + ': ' + ranges.join(', ') + '.';
    return (note.edition ? noteText + ' ' + note.edition : noteText).slice(0, 320);
  }

  function hashText(text) {
    let hash = 2166136261;
    const value = String(text || '');
    for (let i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return function next() {
      state += 0x6d2b79f5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleQuestionOptions(question, seedText) {
    const copy = {
      prompt: cleanText(question.prompt, 160),
      options: question.options.map((option) => cleanText(option, 110)),
      answer: Number(question.answer),
      hint: cleanText(question.hint, 240) || 'Look back at what you read.',
    };
    const correctText = copy.options[copy.answer];
    const order = copy.options.map((_, index) => index);
    const random = seededRandom(hashText(seedText + '|' + copy.prompt));
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const swap = order[i];
      order[i] = order[j];
      order[j] = swap;
    }
    const shuffled = order.map((index) => copy.options[index]);
    copy.options = shuffled;
    copy.answer = shuffled.indexOf(correctText);
    return copy;
  }

  /* ------------------------------------------------------------------ */
  /*  Quiz                                                               */
  /* ------------------------------------------------------------------ */

  function resetQuizState() {
    quizIndex = 0;
    quizAnswers = [null, null, null];
  }

  function startQuizFromStory(story) {
    stopSpeaking();
    activePassage = { story };
    activeQuiz = {
      kind: 'story',
      storyId: story.id || '',
      book: story.title,
      level: story.level,
      levelLabel: story.levelLabel,
      topic: story.topic,
      wordCount: story.wordCount,
      minutesSuggested: story.minutes || Math.max(1, Math.round((Number(story.wordCount) || 120) / 130)),
      credit: STORY_CREDIT,
      sourceNote: story.sourceNote || '',
      sources: [],
      questions: story.questions.map((question, index) => shuffleQuestionOptions(question, 'story|' + story.id + '|' + index)),
    };
    resetQuizState();
    showScreen('quiz', { historyMode: 'push' });
  }

  function startOwnBookQuiz(input, extras) {
    stopSpeaking();
    const pages = input.to - input.from + 1;
    activeQuiz = {
      kind: 'book',
      book: input.book,
      author: input.author || '',
      pageFrom: input.from,
      pageTo: input.to,
      pages,
      minutesSuggested: Math.max(1, Math.round(pages * 1.5)),
      credit: pages,
      sourceNote: extras.sourceNote || '',
      sources: sanitizeSources(extras.sources),
      questions: extras.questions,
    };
    resetQuizState();
    showScreen('quiz', { historyMode: 'push' });
  }

  function startQuizFromLookup(data) {
    if (!lookupContext) return;
    const context = lookupContext;
    const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
    if (rawQuestions.length !== QUIZ_QUESTION_COUNT) {
      context.state = 'result';
      context.reason = 'not-verified';
      context.message = 'Buddy could not make three fair questions for those pages.';
      renderLookupState();
      return;
    }
    const questions = [];
    for (let i = 0; i < rawQuestions.length; i += 1) {
      const cleaned = sanitizeQuizQuestion(rawQuestions[i]);
      if (!cleaned) {
        context.state = 'result';
        context.reason = 'not-verified';
        context.message = 'Buddy could not make three fair questions for those pages.';
        renderLookupState();
        return;
      }
      questions.push(shuffleQuestionOptions(cleaned, 'web|' + context.title + '|' + context.pageFrom + '-' + context.pageTo + '|' + i));
    }
    lookupBusy = false;
    stopLookupProgress();
    startOwnBookQuiz({
      book: context.title,
      author: context.author || '',
      from: context.pageFrom,
      to: context.pageTo,
    }, {
      questions,
      sourceNote: cleanText(data.sourceNote, 320) || 'Buddy checked web sources for these pages.',
      sources: data.sources,
    });
  }

  function updateQuizDots() {
    if (!el.quizDots || !activeQuiz) return;
    Array.prototype.forEach.call(el.quizDots.children, (dot, index) => {
      const answered = quizAnswers[index] !== null;
      dot.classList.toggle('is-current', index === quizIndex);
      dot.classList.toggle('is-done', answered);
      dot.classList.toggle('is-right', answered && quizAnswers[index] === activeQuiz.questions[index].answer);
      dot.classList.toggle('is-wrong', answered && quizAnswers[index] !== activeQuiz.questions[index].answer);
    });
  }

  function renderQuizQuestion(shouldFocus) {
    stopQuizVoice();
    if (!activeQuiz) return;
    const question = activeQuiz.questions[quizIndex];
    if (!question) return;
    const total = activeQuiz.questions.length;
    const chosen = quizAnswers[quizIndex];

    el.quizMeta.textContent = 'Question ' + (quizIndex + 1) + ' of ' + total;
    el.quizSource.textContent = activeQuiz.kind === 'story'
      ? 'From “' + activeQuiz.book + '”, a ' + (activeQuiz.levelLabel || levelLabel(activeQuiz.level)) + ' story.'
      : activeQuiz.book + (activeQuiz.author ? ' by ' + activeQuiz.author : '') + ', ' + pagesLabel(activeQuiz.pageFrom, activeQuiz.pageTo) + '.';
    el.quizPrompt.textContent = question.prompt;
    el.quizExit.textContent = activeQuiz.kind === 'story' ? 'Back to stories' : 'Back to home';
    updateQuizDots();

    el.quizOptions.replaceChildren();
    question.options.forEach((option, index) => {
      const button = makeNode('button', 'quiz-option');
      button.type = 'button';
      button.dataset.index = String(index);
      const mark = makeNode('span', 'quiz-option__mark', String.fromCharCode(65 + index));
      mark.setAttribute('aria-hidden', 'true');
      button.appendChild(mark);
      button.appendChild(makeNode('span', 'quiz-option__text', option));

      if (chosen !== null) {
        button.disabled = true;
        if (index === question.answer) button.classList.add('is-correct');
        else if (index === chosen) button.classList.add('is-wrong');
        else button.classList.add('is-muted');
        if (index === chosen) button.setAttribute('aria-pressed', 'true');
      }
      el.quizOptions.appendChild(button);
    });

    if (chosen === null) {
      el.quizFeedback.hidden = true;
      el.quizFeedback.classList.remove('is-correct', 'is-wrong');
      el.quizNext.hidden = true;
      if (el.quizMic) { el.quizMic.disabled = false; el.quizMic.hidden = false; }
      if (el.quizVoiceStatus) el.quizVoiceStatus.textContent = 'You can tap an answer or say it out loud.';
    } else {
      stopQuizVoice();
      const right = chosen === question.answer;
      el.quizFeedback.hidden = false;
      el.quizFeedback.classList.toggle('is-correct', right);
      el.quizFeedback.classList.toggle('is-wrong', !right);
      el.quizFeedbackTitle.textContent = right ? 'That’s right!' : 'Not quite.';
      el.quizFeedbackText.textContent = right
        ? question.hint
        : 'The answer is “' + question.options[question.answer] + '”. ' + question.hint;
      el.quizNext.hidden = false;
      el.quizNextLabel.textContent = quizIndex === total - 1 ? 'See my score' : 'Next question';
      if (el.quizMic) { el.quizMic.disabled = true; el.quizMic.hidden = true; }
      if (el.quizVoiceStatus) el.quizVoiceStatus.textContent = '';
    }

    if (shouldFocus) {
      window.setTimeout(() => {
        if (currentScreen === 'quiz' && el.quizPrompt) el.quizPrompt.focus({ preventScroll: true });
      }, 0);
    }
  }

  function chooseQuizAnswer(index) {
    if (!activeQuiz) return;
    if (quizAnswers[quizIndex] !== null) return;
    const question = activeQuiz.questions[quizIndex];
    if (!question || !Number.isInteger(index) || index < 0 || index >= question.options.length) return;
    quizAnswers[quizIndex] = index;
    renderQuizQuestion(false);
    if (el.quizFeedback) {
      el.quizFeedback.setAttribute('tabindex', '-1');
      window.setTimeout(() => {
        if (currentScreen === 'quiz' && el.quizFeedback && !el.quizFeedback.hidden) el.quizFeedback.focus({ preventScroll: true });
      }, 0);
    }
  }

  function finishQuiz() {
    if (!activeQuiz) return;
    const total = activeQuiz.questions.length;
    if (quizAnswers.some((answer) => answer === null)) return;
    const questions = activeQuiz.questions.map((question, index) => ({
      prompt: question.prompt,
      options: question.options.slice(),
      answer: question.answer,
      hint: question.hint,
      chosen: quizAnswers[index],
      correct: quizAnswers[index] === question.answer,
    }));
    const correct = questions.filter((question) => question.correct).length;
    const score = quizScore(correct);
    const bonus = correct === total ? 5 : 0;
    const points = 10 + activeQuiz.credit + score * 5 + bonus;
    const base = {
      id: makeId(),
      createdAt: new Date().toISOString(),
      kind: activeQuiz.kind,
      book: activeQuiz.book,
      questions,
      correct,
      score,
      breakdown: { answers: correct * 3, finishing: 1 },
      bonus,
      credit: activeQuiz.credit,
      points,
      feedback: quizFeedback(correct),
      sourceNote: activeQuiz.sourceNote || '',
      sources: activeQuiz.sources || [],
    };
    let session;
    if (activeQuiz.kind === 'story') {
      session = Object.assign(base, {
        storyId: activeQuiz.storyId || '',
        level: activeQuiz.level,
        levelLabel: activeQuiz.levelLabel || levelLabel(activeQuiz.level),
        topic: activeQuiz.topic || 'surprise',
        wordCount: activeQuiz.wordCount || 0,
        pages: 0,
        minutesSuggested: activeQuiz.minutesSuggested || (activeQuiz.wordCount ? Math.max(1, Math.round(activeQuiz.wordCount / 130)) : 2),
      });
    } else {
      session = Object.assign(base, {
        author: activeQuiz.author || '',
        pageFrom: activeQuiz.pageFrom,
        pageTo: activeQuiz.pageTo,
        pages: activeQuiz.pages,
        minutesSuggested: Math.max(1, Math.round((Number(activeQuiz.pages) || 1) * 1.5)),
      });
    }

    sessions.push(session);
    persistState();
    lastResult = session;
    lastDoneSession = session;
    activeQuiz = null;
    draft = emptyDraft();
    saveDraft();
    resetQuizState();
    updateStats();
    const passed = Number(session.correct) > REREAD_MAX_CORRECT;
    showScreen('done', { historyMode: 'replace', celebrate: passed });
  }

  function advanceQuiz() {
    stopQuizVoice();
    if (!activeQuiz) return;
    if (quizIndex < activeQuiz.questions.length - 1) {
      quizIndex += 1;
      renderQuizQuestion(true);
    } else {
      finishQuiz();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Looking up a real book                                             */
  /* ------------------------------------------------------------------ */

  const LOOKUP_MESSAGES = [
    'Buddy is checking what happens on those pages.',
    'Buddy is searching for a summary of this book.',
    'Buddy is comparing the pages with what it found.',
    'Buddy is writing questions just for you.',
  ];

  function startLookupProgress() {
    stopLookupProgress();
    let step = 0;
    if (el.lookupStatus) el.lookupStatus.textContent = LOOKUP_MESSAGES[0];
    lookupProgressTimer = window.setInterval(() => {
      step = (step + 1) % LOOKUP_MESSAGES.length;
      if (el.lookupStatus) el.lookupStatus.textContent = LOOKUP_MESSAGES[step];
    }, 2800);
  }

  function stopLookupProgress() {
    if (lookupProgressTimer !== null) {
      window.clearInterval(lookupProgressTimer);
      lookupProgressTimer = null;
    }
  }

  function lookupBookLine(context) {
    return context.title + (context.author ? ' by ' + context.author : '') + ', ' + pagesLabel(context.pageFrom, context.pageTo);
  }

  function renderLookupState() {
    if (!lookupContext) return;
    const context = lookupContext;
    const loading = context.state === 'loading' || context.state === 'idle' || context.state === 'found';
    el.lookupLoading.hidden = !loading;
    el.lookupResult.hidden = loading;
    el.lookupBook.textContent = lookupBookLine(context);
    el.lookupResultBook.textContent = lookupBookLine(context);
    if (loading) {
      if (context.state === 'idle') el.lookupStatus.textContent = LOOKUP_MESSAGES[0];
      return;
    }
    el.lookupFallbackTitle.textContent = context.reason === 'not-verified'
      ? 'Buddy could not confirm those pages'
      : 'Buddy could not check those pages';
    el.lookupMessage.textContent = context.message || 'Buddy could not check those pages right now.';

    const note = findBookNote(context.title);
    if (note) {
      el.lookupEdition.textContent = note.edition;
      el.lookupEdition.hidden = !note.edition;
      el.lookupRanges.replaceChildren();
      note.sections.forEach((section) => {
        const item = document.createElement('li');
        item.textContent = 'Pages ' + section.from + ' to ' + section.to + (section.label ? ': ' + section.label : '');
        el.lookupRanges.appendChild(item);
      });
      el.lookupRanges.hidden = note.sections.length === 0;
    } else {
      el.lookupEdition.hidden = true;
      el.lookupRanges.hidden = true;
      el.lookupRanges.replaceChildren();
    }
  }

  function beginLookup(context) {
    lookupContext = context;
    showScreen('lookup', { historyMode: 'push' });
    runLookup(context);
  }

  async function runLookup(context) {
    if (!context) return;
    if (lookupMessageTimer !== null) {
      window.clearTimeout(lookupMessageTimer);
      lookupMessageTimer = null;
    }
    lookupBusy = true;
    context.state = 'loading';
    context.message = '';
    context.reason = '';
    renderLookupState();
    startLookupProgress();
    const token = ++lookupToken;
    try {
      const response = await requestJson('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          title: context.title,
          author: context.author || '',
          pageFrom: context.pageFrom,
          pageTo: context.pageTo,
        }),
        timeoutMs: 90000,
      });
      if (token !== lookupToken || context !== lookupContext) return;
      stopLookupProgress();
      lookupBusy = false;
      if (response.found && response.data && Array.isArray(response.data.questions)) {
        context.state = 'found';
        context.data = response.data;
        if (currentScreen === 'lookup') startQuizFromLookup(response.data);
        return;
      }
      context.state = 'result';
      context.reason = response.reason || 'not-verified';
      context.message = response.message || 'Buddy could not confirm what happens on those exact pages.';
      renderLookupState();
    } catch (error) {
      if (token !== lookupToken || context !== lookupContext) return;
      stopLookupProgress();
      lookupBusy = false;
      context.state = 'result';
      context.reason = 'error';
      context.message = error && error.message
        ? error.message
        : 'Buddy could not check those pages right now. Please try again.';
      renderLookupState();
    }
  }

  function lookupAsk() {
    if (!lookupContext) return;
    draft.book = lookupContext.title;
    draft.author = lookupContext.author || '';
    draft.pageFrom = String(lookupContext.pageFrom);
    draft.pageTo = String(lookupContext.pageTo);
    saveDraft();
    askTalk = loadAskTalk(draft.book, draft.author, draft.pageFrom, draft.pageTo);
    showScreen('ask', { historyMode: 'push' });
  }

  function renderAskScreen(shouldFocus) {
    if (!askTalk) return;
    mountTalkPanel('ask');
    if (el.askBook) el.askBook.textContent = askTalk.book;
    if (el.askPages) el.askPages.textContent = pagesLabel(askTalk.pageFrom, askTalk.pageTo);
    if (renderedTalkSessionId !== askTalk.id || !renderedTalk) resetTalkRound(askTalk.id);
    renderTalkPrompt(askTalk);
    requestTalkQuestions(askTalk);
    if (shouldFocus) window.setTimeout(() => focusHeading('ask'), 0);
  }

  async function finishAskStage() {
    if (!askTalk) return;
    stopTalkVoice();
    await saveTalkAnswer(true);
    if (talkSaveTimer) {
      window.clearTimeout(talkSaveTimer);
      talkSaveTimer = null;
    }
    draft.book = askTalk.book;
    draft.author = askTalk.author || '';
    draft.pageFrom = String(askTalk.pageFrom);
    draft.pageTo = String(askTalk.pageTo);
    saveDraft();
    showScreen('tell', { historyMode: 'push', focus: true });
  }

  function retryLookup() {
    if (!lookupContext || lookupBusy) return;
    runLookup(lookupContext);
  }

  /* ------------------------------------------------------------------ */
  /*  New story from Buddy                                               */
  /* ------------------------------------------------------------------ */

  async function generateStory(event) {
    if (event) event.preventDefault();
    if (generatingStory) return;
    const level = LEVEL_KEYS.includes(el.newStoryLevel.value) ? el.newStoryLevel.value : 'growing';
    const topic = cleanText(el.newStoryTopic.value, 30) || 'surprise';
    generatingStory = true;
    el.newStorySubmit.disabled = true;
    el.newStorySubmit.setAttribute('aria-busy', 'true');
    el.newStoryStatus.classList.remove('is-error');
    el.newStoryStatus.textContent = 'Buddy is writing your story…';
    try {
      const response = await requestJson('/api/story', {
        method: 'POST',
        body: JSON.stringify({ level, topic }),
        timeoutMs: 90000,
      });
      const story = sanitizeStory(Object.assign({}, response.data, { source: 'ai' }));
      if (!story) throw new Error('Buddy’s new story did not come out quite right. Please try again.');
      content.stories.unshift(story);
      generatingStory = false;
      el.newStorySubmit.disabled = false;
      el.newStorySubmit.removeAttribute('aria-busy');
      el.newStoryStatus.textContent = 'Buddy wrote a new story for you.';
      libraryFilter = 'all';
      syncFilterButtons();
      openStory(story.id);
    } catch (error) {
      generatingStory = false;
      el.newStorySubmit.disabled = false;
      el.newStorySubmit.removeAttribute('aria-busy');
      el.newStoryStatus.textContent = error && error.message
        ? error.message
        : 'Buddy could not write a story right now. Please try again.';
      el.newStoryStatus.classList.add('is-error');
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Done screen and celebration                                        */
  /* ------------------------------------------------------------------ */

  function renderDone(session) {
    if (!session) return;
    const quiz = session.kind === 'story' || session.kind === 'book';
    el.doneScore.textContent = String(session.score);
    el.doneBookTitle.textContent = session.book;
    el.doneFeedback.textContent = session.feedback;
    el.donePoints.textContent = '+' + formatNumber(session.points);
    const all = totals();
    el.donePointsAll.textContent = pointsText(all.points);

    const rows = [
      { row: $('b-row-1'), label: $('b-label-1'), value: $('b-value-1') },
      { row: $('b-row-2'), label: $('b-label-2'), value: $('b-value-2') },
      { row: $('b-row-3'), label: $('b-label-3'), value: $('b-value-3') },
    ];

    if (quiz) {
      rows[0].row.hidden = false;
      rows[0].label.textContent = 'Questions right';
      rows[0].value.textContent = session.correct + '/' + QUIZ_QUESTION_COUNT;
      rows[1].row.hidden = false;
      rows[1].label.textContent = 'Finishing';
      rows[1].value.textContent = '1/1';
      rows[2].row.hidden = true;

      if (session.kind === 'story') {
        el.donePages.textContent = session.levelLabel + ' story, ' + formatNumber(session.wordCount) + ' words';
        el.pPagesLabel.textContent = 'Story length';
      } else {
        el.donePages.textContent = pagesLabel(session.pageFrom, session.pageTo);
        el.pPagesLabel.textContent = 'Pages read';
      }
      el.pPages.textContent = '+' + formatNumber(session.credit);
      el.pScoreLabel.textContent = 'Quiz score';
      el.pScore.textContent = '+' + formatNumber(session.score * 5);
      el.pBonusRow.hidden = !session.bonus;
      el.pBonusLabel.textContent = 'Perfect score bonus';
      el.pBonus.textContent = '+' + formatNumber(session.bonus);

      el.doneDetailsSummary.textContent = 'See my answers';
      el.doneDetailsBody.replaceChildren();
      if (session.sourceNote) {
        el.doneDetailsBody.appendChild(makeNode('p', 'done-source', session.sourceNote));
      }
      const review = makeNode('ol', 'answer-review');
      session.questions.forEach((question) => {
        const item = makeNode('li', 'answer-review__item ' + (question.correct ? 'is-right' : 'is-wrong'));
        item.appendChild(makeNode('p', 'answer-review__prompt', question.prompt));
        const given = makeNode('p', 'answer-review__line');
        given.appendChild(makeNode('span', '', 'Your answer: '));
        given.appendChild(makeNode('strong', '', question.options[question.chosen]));
        item.appendChild(given);
        if (!question.correct) {
          const right = makeNode('p', 'answer-review__line');
          right.appendChild(makeNode('span', '', 'Correct answer: '));
          right.appendChild(makeNode('strong', '', question.options[question.answer]));
          item.appendChild(right);
        }
        review.appendChild(item);
      });
      el.doneDetailsBody.appendChild(review);
      el.readAnotherLabel.textContent = session.kind === 'story' ? 'Read another story' : 'Read another book';
    } else {
      rows[0].row.hidden = false;
      rows[0].label.textContent = 'Told the story';
      rows[0].value.textContent = session.breakdown.telling + '/4';
      rows[1].row.hidden = false;
      rows[1].label.textContent = 'Story clues';
      rows[1].value.textContent = session.breakdown.clues + '/4';
      rows[2].row.hidden = false;
      rows[2].label.textContent = 'Pages read';
      rows[2].value.textContent = session.breakdown.finishing + '/2';

      el.donePages.textContent = pagesLabel(session.pageFrom, session.pageTo);
      el.pPagesLabel.textContent = 'Pages read';
      el.pPages.textContent = '+' + formatNumber(session.pages);
      el.pScoreLabel.textContent = 'Story score';
      el.pScore.textContent = '+' + formatNumber(session.score * 5);
      el.pBonusRow.hidden = !session.bonus;
      el.pBonusLabel.textContent = 'Story clues bonus';
      el.pBonus.textContent = '+' + formatNumber(session.bonus);

      el.doneDetailsSummary.textContent = 'See what I told Buddy';
      el.doneDetailsBody.replaceChildren();
      el.doneDetailsBody.appendChild(makeNode('p', 'retell-text', session.transcript));
      el.readAnotherLabel.textContent = 'Read another book';
    }

    const needsReread = quiz && Number(session.correct) <= REREAD_MAX_CORRECT;
    if (el.rereadPanel) el.rereadPanel.hidden = !needsReread;
    if (needsReread) {
      if (el.doneTitle) el.doneTitle.textContent = 'Nice try!';
      if (el.rereadText) el.rereadText.textContent = 'Some answers were tricky. Read it once more and then try the questions again.';
      if (el.doneFeedback) el.doneFeedback.textContent = 'You got ' + session.correct + ' out of ' + QUIZ_QUESTION_COUNT + ' right. Read it again and give it another try.';
    }
    if (el.readAnother) el.readAnother.hidden = needsReread;

    // Minutes and pages
    if (el.minutesPanel) {
      el.minutesPanel.hidden = false;
      const suggested = session.kind === 'story' ? (Number(session.minutesSuggested) || 1) : Math.max(1, Math.round((Number(session.pages) || 1) * 1.5));
      const shownMinutes = session._saved && Number.isFinite(Number(session.minutes)) ? Number(session.minutes) : suggested;
      if (el.minutesRead) el.minutesRead.value = String(Math.max(0, shownMinutes));
      const showPages = session.kind !== 'story';
      if (el.minutesPagesRow) el.minutesPagesRow.hidden = !showPages;
      if (showPages) {
        if (el.minutesPageFrom) el.minutesPageFrom.value = String(session.pageFrom || '');
        if (el.minutesPageTo) el.minutesPageTo.value = String(session.pageTo || '');
      }
      if (el.minutesStatus) {
        el.minutesStatus.textContent = currentUser ? 'Check your minutes and pages, then tap Save minutes.' : 'Log in to save your minutes and earn a certificate.';
      }
    }

    // Talk about your reading: the 7 Keys to Comprehension
    if (el.talkPanel) {
      mountTalkPanel('done');
      el.talkPanel.hidden = false;
      if (renderedTalkSessionId !== session.id) resetTalkRound(session.id);
      renderTalkPrompt(session);
      requestTalkQuestions(session);
    }

    // Certificate
    if (el.certificateBanner) {
      const earned = !!(accountTotals && accountTotals.certificateEarned);
      el.certificateBanner.hidden = !earned;
      if (earned && el.certificateBannerText) {
        el.certificateBannerText.textContent = 'Congratulations, ' + friendlyName() + '! You have read 60 minutes.';
      }
    }

    if (el.doneDetails) el.doneDetails.open = false;
  }

  function celebrationSpeech(session) {
    return 'Well done! You scored ' + session.score + ' out of 10 and earned ' + pointsText(session.points) + '. ' + session.feedback;
  }

  function speakCelebration(session, shouldAnnounce) {
    if (!synth || !session) return;
    stopSpeaking();
    speakingMode = 'celebration';
    const message = celebrationSpeech(session);
    const started = speakText(message, {
      rate: 0.93,
      pitch: 1.05,
      onend: () => {
        if (speakingMode === 'celebration') speakingMode = null;
      },
    });
    if (!started) speakingMode = null;
    if (shouldAnnounce) el.appStatus.textContent = message;
  }

  function launchConfetti() {
    if (!el.confetti) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['pear', 'coral', 'blue', 'mint', 'paper'];
    el.confetti.replaceChildren();
    for (let i = 0; i < 38; i += 1) {
      const bit = document.createElement('span');
      bit.className = 'confetti__bit confetti__bit--' + colors[i % colors.length];
      bit.style.setProperty('--x', (Math.random() * 100).toFixed(2) + '%');
      bit.style.setProperty('--w', (8 + Math.floor(Math.random() * 8)) + 'px');
      bit.style.setProperty('--h', (10 + Math.floor(Math.random() * 12)) + 'px');
      bit.style.setProperty('--r', i % 4 === 0 ? '50%' : '2px');
      bit.style.setProperty('--drift', Math.round((Math.random() - 0.5) * 240) + 'px');
      bit.style.setProperty('--spin', Math.round((Math.random() - 0.5) * 900) + 'deg');
      bit.style.setProperty('--dur', (2.4 + Math.random() * 1.4).toFixed(2) + 's');
      bit.style.setProperty('--delay', (Math.random() * 0.35).toFixed(2) + 's');
      el.confetti.appendChild(bit);
    }
    window.setTimeout(() => {
      if (el.confetti) el.confetti.replaceChildren();
    }, 4700);
  }

  function startCelebration(session) {
    launchConfetti();
    speakCelebration(session, true);
  }

  function finishReading() {
    clearStoryError();
    const text = el.storyInput.value.trim();
    if (countWords(text) === 0) {
      showStoryError('Tell Buddy a little about the book first, or type your story in the box.');
      el.storyInput.focus({ preventScroll: false });
      return;
    }

    stopListening();
    stopSpeaking();

    const result = evaluateReading({
      book: draft.book,
      pageFrom: draft.pageFrom,
      pageTo: draft.pageTo,
      text,
    });
    const draftKey = askBookKey(draft.book, draft.author || '', draft.pageFrom, draft.pageTo);
    const matchesDraft = !!(askTalk && askTalk._ask && askTalk.key === draftKey);
    const pendingTalk = matchesDraft ? sanitizeTalk(askTalk.talk) : [];
    const session = Object.assign(
      {
        id: makeId(),
        createdAt: new Date().toISOString(),
        kind: 'retell',
        minutesSuggested: Math.max(1, Math.round((Number(result.pages) || 1) * 1.5)),
        talk: pendingTalk,
      },
      result
    );
    if (matchesDraft) clearAskTalk();

    sessions.push(session);
    persistState();
    lastResult = session;
    lastDoneSession = session;
    draft = emptyDraft();
    saveDraft();
    updateStats();
    showScreen('done', { historyMode: 'replace', celebrate: true });
    if (pendingTalk.length && currentUser) syncTalkAnswer(true, session);
  }

  /* ------------------------------------------------------------------ */
  /*  Reading log                                                        */
  /* ------------------------------------------------------------------ */

  function makeNode(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeSvgUse(symbolId, className) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    if (className) svg.setAttribute('class', className);
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#' + symbolId);
    svg.appendChild(use);
    return svg;
  }

  function storyArtSymbol(story) {
    if (!story) return 'art-story-default';
    return STORY_ART_BY_ID[story.id] || STORY_ART_BY_TOPIC[story.topic] || 'art-story-default';
  }

  function makeStoryArt(story) {
    const svg = makeSvgUse(storyArtSymbol(story), 'story-art');
    svg.setAttribute('viewBox', '0 0 160 120');
    return svg;
  }

  function renderTalkTrack(session) {
    if (!el.talkKeys || !session) return;
    const activeIndex = talkKeyIndex % COMPREHENSION_KEYS.length;
    const worked = new Set((Array.isArray(session.talk) ? session.talk : []).map((item) => item && item.key));
    el.talkKeys.replaceChildren();
    COMPREHENSION_KEYS.forEach((key, index) => {
      const done = worked.has(key.id);
      const current = index === activeIndex;
      const item = makeNode('li', 'key-track__item');
      const button = makeNode('button', 'key-track__btn');
      button.type = 'button';
      button.dataset.talkKey = String(index);
      button.classList.toggle('is-done', done);
      button.classList.toggle('is-current', current);
      if (current) button.setAttribute('aria-current', 'step');
      button.setAttribute('aria-label', 'Key ' + (index + 1) + ': ' + key.name + (done ? ', worked on' : '') + (current ? ', now' : ''));
      button.appendChild(makeSvgUse(KEY_ICONS[key.id] || 'i-key-importance', 'key-track__icon'));
      const copy = makeNode('span', 'key-track__copy');
      copy.appendChild(makeNode('span', 'key-track__name', KEY_TRACK_LABELS[key.id] || key.name));
      copy.appendChild(makeNode('span', 'key-track__state', done ? 'Worked on' : (current ? 'Now' : 'Next')));
      button.appendChild(copy);
      if (done) button.appendChild(makeSvgUse('i-check', 'key-track__check'));
      item.appendChild(button);
      el.talkKeys.appendChild(item);
    });
  }

  function serverSessionForLog(row) {
    const details = row && row.details && typeof row.details === 'object' ? row.details : {};
    return {
      id: row.id,
      kind: row.kind,
      book: row.bookTitle || row.book || 'My book',
      author: row.author || '',
      pageFrom: row.pageFrom || '',
      pageTo: row.pageTo || '',
      minutes: Number(row.minutes) || 0,
      score: Number(row.score) || 0,
      correct: Number(row.correct) || 0,
      questionCount: Number(row.questionCount) || 0,
      points: Number(row.points) || 0,
      passed: row.passed !== false,
      sourceNote: row.sourceNote || '',
      createdAt: row.createdAt,
      questions: Array.isArray(details.questions) ? details.questions : [],
      bonus: Number(details.bonus) || 0,
      pages: Number(details.pages) || 0,
      breakdown: details.breakdown && typeof details.breakdown === 'object' ? details.breakdown : null,
      talk: sanitizeTalk(details.talk),
    };
  }

  async function loadAccountLog() {
    if (!currentUser) {
      accountLog = [];
      accountLogLoaded = true;
      accountLogError = '';
      return;
    }
    try {
      const data = await requestJson('/api/reading/log', { method: 'GET', timeoutMs: 15000 });
      accountLog = Array.isArray(data.sessions) ? data.sessions.map(serverSessionForLog) : [];
      accountLogLoaded = true;
      accountLogError = '';
      if (data.totals) {
        accountTotals = data.totals;
        renderAccount();
      }
    } catch (error) {
      accountLogLoaded = true;
      accountLogError = (error && error.message) || 'Buddy could not load your reading log.';
    }
  }

  function renderLog() {
    if (!el.logBody) return;
    if (el.logTitle) el.logTitle.textContent = currentUser ? childName() + '’s reading log' : 'My reading log';
    el.logBody.replaceChildren();
    if (currentUser && !accountLogLoaded) {
      el.logSummary.textContent = 'Loading your reading log...';
      el.logBody.appendChild(makeNode('p', 'log-empty__title', 'Loading your reading log...'));
      if (el.exportLog) el.exportLog.disabled = true;
      if (el.clearLog) el.clearLog.disabled = true;
      return;
    }
    const listSessions = currentUser ? accountLog : sessions;
    if (currentUser && accountLogError) {
      el.logBody.appendChild(makeNode('p', 'log-error', accountLogError));
    }

    if (currentUser) {
      const minutes = (accountTotals && accountTotals.totalMinutes) || 0;
      const count = (accountTotals && accountTotals.sessionsCount) || listSessions.length;
      el.logSummary.textContent = count === 0
        ? 'No books logged yet'
        : formatNumber(minutes) + (minutes === 1 ? ' minute read' : ' minutes read') +
          ' across ' + formatNumber(count) + (count === 1 ? ' book or story.' : ' books and stories.');
    } else {
      const all = totals();
      el.logSummary.textContent = all.books === 0
        ? 'No books logged yet'
        : formatNumber(all.books) + (all.books === 1 ? ' book logged' : ' books logged');
    }

    if (!listSessions.length) {
      const empty = document.createElement('div');
      empty.className = 'log-empty';
      empty.innerHTML =
        '<svg class="log-empty__mark" viewBox="0 0 120 120" aria-hidden="true"><use href="#buddy-face-art"/></svg>' +
        '<p class="log-empty__title">No books here yet.</p>' +
        '<p>Your first story will land here when you finish a story or tell Buddy about your book.</p>' +
        '<button class="btn btn--stock btn--small" type="button" data-action="start-first">Start my first book</button>';
      el.logBody.appendChild(empty);
    } else {
      const list = makeNode('ol', 'log-list');
      list.setAttribute('aria-label', 'Books you have logged');
      const ordered = listSessions.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      ordered.forEach((session) => {
        const item = makeNode('li', 'log-entry');
        const top = makeNode('div', 'log-entry__top');
        top.appendChild(makeNode('h3', 'log-entry__title', session.book));
        const points = makeNode('p', 'log-entry__points');
        points.appendChild(makeNode('span', 'num', '+' + formatNumber(session.points)));
        points.appendChild(document.createTextNode(' points'));
        top.appendChild(points);
        item.appendChild(top);

        const meta = makeNode('p', 'log-entry__meta');
        const time = makeNode('time', '', formatDate(session.createdAt));
        time.dateTime = session.createdAt;
        meta.appendChild(time);
        if (session.kind === 'story') meta.appendChild(makeNode('span', '', 'Story'));
        else meta.appendChild(makeNode('span', '', pagesLabel(session.pageFrom, session.pageTo)));
        const minutes = Number(session.minutes) || 0;
        meta.appendChild(makeNode('span', '', formatNumber(minutes) + (minutes === 1 ? ' minute' : ' minutes')));
        if (session.kind === 'story' || session.kind === 'book') {
          meta.appendChild(makeNode('span', '', 'Questions ' + session.correct + '/' + QUIZ_QUESTION_COUNT));
        }
        meta.appendChild(makeNode('span', '', 'Score ' + session.score + '/10'));
        item.appendChild(meta);

        if (session.kind === 'story' || session.kind === 'book') {
          item.appendChild(makeNode('p', 'log-entry__story', session.correct + ' of ' + QUIZ_QUESTION_COUNT + ' questions right. ' + session.feedback));
        } else if (session.transcript) {
          item.appendChild(makeNode('p', 'log-entry__story', session.transcript));
        }

        if (Array.isArray(session.talk) && session.talk.length) {
          const talkDetails = makeNode('details', 'log-entry__talk');
          const talkCount = session.talk.length;
          talkDetails.appendChild(makeNode('summary', '', 'Talk about your reading (' + talkCount + (talkCount === 1 ? ' answer)' : ' answers)')));
          const talkList = makeNode('ul', 'log-entry__talk-list');
          session.talk.forEach((entry) => {
            const talkItem = makeNode('li');
            talkItem.appendChild(makeNode('strong', '', entry.name || entry.key));
            if (entry.lens) talkItem.appendChild(makeNode('p', 'log-entry__talk-lens', talkLensLabel(entry.lens)));
            talkItem.appendChild(makeNode('p', 'log-entry__talk-prompt', entry.prompt));
            talkItem.appendChild(makeNode('p', 'log-entry__talk-answer', entry.answer));
            talkList.appendChild(talkItem);
          });
          talkDetails.appendChild(talkList);
          item.appendChild(talkDetails);
        }

        list.appendChild(item);
      });
      el.logBody.appendChild(list);
    }

    if (el.exportLog) el.exportLog.disabled = listSessions.length === 0;
    if (el.clearLog) {
      el.clearLog.hidden = !!currentUser;
      el.clearLog.disabled = !!currentUser || sessions.length === 0;
    }
  }

  async function openLog() {
    stopListening();
    stopSpeaking();
    stopQuizVoice();
    stopTalkVoice();
    if (currentUser) {
      if (talkSaveTimer) await flushTalkAutosave();
      await talkSyncQueue;
      accountLogLoaded = false;
      accountLogError = '';
    }
    renderLog();
    if (el.logDialog && !el.logDialog.open) {
      if (typeof el.logDialog.showModal === 'function') el.logDialog.showModal();
      else el.logDialog.setAttribute('open', '');
    }
    if (currentUser) {
      await loadAccountLog();
      if (el.logDialog && el.logDialog.open) renderLog();
    }
  }

  function closeLog() {
    if (!el.logDialog) return;
    if (el.logDialog.open) el.logDialog.close();
    else el.logDialog.removeAttribute('open');
  }

  function exportLog() {
    const listSessions = currentUser ? accountLog : sessions;
    if (!listSessions.length) return;
    const all = totals();
    const totalPoints = (accountTotals && accountTotals.totalPoints) != null ? accountTotals.totalPoints : all.points;
    const payload = {
      app: 'Reading Buddy',
      reader: currentUser ? currentUser.name : '',
      exportedAt: new Date().toISOString(),
      totalPoints,
      totalMinutes: currentUser && accountTotals ? accountTotals.totalMinutes || 0 : all.minutes,
      booksLogged: listSessions.length,
      sessions: listSessions.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reading-buddy-log-' + localDateKey(new Date()) + '.json';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    el.appStatus.textContent = 'Reading log exported.';
  }

  function clearAllProgress() {
    sessions = [];
    lastResult = null;
    draft = emptyDraft();
    activeQuiz = null;
    activePassage = null;
    lookupContext = null;
    lookupToken += 1;
    lookupBusy = false;
    stopLookupProgress();
    resetQuizState();
    saveDraft();
    persistState();
    updateStats();
    renderLog();
    if (el.confirmDialog && el.confirmDialog.open) el.confirmDialog.close();
    closeLog();
    showScreen('home', { historyMode: 'push' });
    el.appStatus.textContent = 'All reading progress cleared.';
  }

  /* ------------------------------------------------------------------ */
  /*  Screen routing                                                     */
  /* ------------------------------------------------------------------ */

  const TITLES = {
    home: 'Reading Buddy | Read, answer, and collect points',
    library: 'Pick something to read | Reading Buddy',
    passage: 'Read a story | Reading Buddy',
    quiz: 'What do you remember? | Reading Buddy',
    lookup: 'Looking up your book | Reading Buddy',
    ask: 'Answer Buddy’s questions | Reading Buddy',
    book: 'What did you read? | Reading Buddy',
    tell: 'Tell Buddy what happened | Reading Buddy',
    done: 'Well done! | Reading Buddy',
  };

  function currentHashScreen() {
    return String(window.location.hash || '').replace(/^#/, '');
  }

  function draftIsReady() {
    const from = parsePage(draft.pageFrom);
    const to = parsePage(draft.pageTo);
    return Boolean(draft.book.trim()) && from !== null && to !== null && to >= from;
  }

  function configureSteps(screen) {
    if (!el.steps) return;
    const quizFlow = screen === 'passage'
      || screen === 'quiz'
      || (screen === 'done' && lastResult && (lastResult.kind === 'story' || lastResult.kind === 'book'));
    const order = quizFlow ? ['passage', 'quiz', 'done'] : ['book', 'tell', 'done'];
    const labels = quizFlow ? ['Read', 'Questions', 'Well done'] : ['Book', 'Tell Buddy', 'Well done'];
    const activeIndex = screen === 'ask' ? 1 : order.indexOf(screen);
    el.stepNames.forEach((node, index) => {
      if (node) node.textContent = labels[index];
    });
    Array.prototype.forEach.call(el.steps.children, (item, index) => {
      const isCurrent = index === activeIndex;
      const isDone = activeIndex > index;
      item.classList.toggle('is-current', isCurrent);
      item.classList.toggle('is-done', isDone);
      if (isCurrent) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }

  function focusHeading(screen) {
    const section = el.screens[screen];
    const heading = section ? section.querySelector('h1') : null;
    if (heading && !heading.closest('[hidden]')) heading.focus({ preventScroll: true });
  }

  function showScreen(screen, options) {
    const opts = options || {};
    const historyMode = opts.historyMode || 'none';
    const celebrate = Boolean(opts.celebrate);
    if (!SCREENS.includes(screen)) screen = 'home';

    if (screen !== 'tell') stopListening();
    stopSpeaking();
    stopQuizVoice();
    stopTalkVoice();
    if (screen !== 'lookup') stopLookupProgress();
    if (screen !== 'lookup' && lookupBusy) {
      lookupToken += 1;
      lookupBusy = false;
      if (lookupContext) {
        lookupContext.state = 'result';
        lookupContext.reason = 'stopped';
        lookupContext.message = 'Buddy stopped checking those pages. Tap try again when you are ready.';
      }
    }
    if (screen !== 'done' && el.confetti) el.confetti.replaceChildren();
    if (screen !== 'done' && screen !== 'ask') {
      flushTalkAutosave();
      renderedTalk = null;
    } else if (screen !== currentScreen) {
      flushTalkAutosave();
      renderedTalk = null;
    }

    if (screen === 'passage' && !activePassage) screen = 'library';
    if (screen === 'quiz' && !activeQuiz) screen = 'library';
    if (screen === 'lookup' && !lookupContext) screen = 'home';
    if (screen === 'ask' && !askTalk) screen = lookupContext ? 'lookup' : 'home';
    if (screen === 'done' && !lastResult) screen = 'home';

    SCREENS.forEach((name) => {
      const section = el.screens[name];
      if (section) section.hidden = name !== screen;
    });
    configureSteps(screen);
    if (el.steps) el.steps.hidden = screen === 'home' || screen === 'library' || screen === 'lookup';
    document.body.dataset.screen = screen;
    document.title = TITLES[screen];

    if (historyMode === 'push') {
      if (currentScreen !== screen || currentHashScreen() !== screen) {
        window.history.pushState({ screen }, '', '#' + screen);
      }
    } else if (historyMode === 'replace' || (historyMode === 'ensure' && currentHashScreen() !== screen)) {
      window.history.replaceState({ screen }, '', '#' + screen);
    }

    currentScreen = screen;
    window.scrollTo(0, 0);

    if (screen === 'home') {
      updateStats();
      if (opts.focus !== false) window.setTimeout(() => focusHeading('home'), 0);
    } else if (screen === 'library') {
      if (content.status === 'error') loadContent();
      renderLibrary();
      if (opts.focus !== false) window.setTimeout(() => focusHeading('library'), 0);
    } else if (screen === 'passage') {
      renderPassage();
      if (opts.focus !== false) window.setTimeout(() => focusHeading('passage'), 0);
    } else if (screen === 'quiz') {
      renderQuizQuestion(opts.focus !== false);
    } else if (screen === 'lookup') {
      if (lookupContext.state === 'found' && lookupContext.data) {
        const data = lookupContext.data;
        window.setTimeout(() => {
          if (currentScreen === 'lookup') startQuizFromLookup(data);
        }, 0);
      } else {
        renderLookupState();
        if (opts.focus !== false) {
          window.setTimeout(() => {
            if (currentScreen !== 'lookup') return;
            const target = el.lookupLoading.hidden ? el.lookupFallbackTitle : el.lookupTitle;
            if (target) target.focus({ preventScroll: true });
          }, 0);
        }
      }
    } else if (screen === 'ask') {
      renderAskScreen(opts.focus !== false);
    } else if (screen === 'book') {
      prepareBookScreen(opts.focus !== false);
    } else if (screen === 'tell') {
      prepareTellScreen(opts.focus !== false);
    } else if (screen === 'done') {
      renderDone(lastResult);
      configureSteps(screen);
      if (opts.focus !== false) window.setTimeout(() => focusHeading('done'), 0);
      if (celebrate) startCelebration(lastResult);
      autoSaveDoneSession(lastResult);
    }
  }

  function handleLocation(shouldFocus) {
    const hash = currentHashScreen();
    if (hash === 'library') {
      showScreen('library', { historyMode: 'replace', focus: shouldFocus });
      return;
    }
    if (hash === 'passage' && activePassage) {
      showScreen('passage', { historyMode: 'replace', focus: shouldFocus });
      return;
    }
    if (hash === 'quiz' && activeQuiz) {
      showScreen('quiz', { historyMode: 'replace', focus: shouldFocus });
      return;
    }
    if (hash === 'lookup' && lookupContext) {
      showScreen('lookup', { historyMode: 'replace', focus: shouldFocus });
      return;
    }
    if (hash === 'ask' && askTalk) {
      showScreen('ask', { historyMode: 'replace', focus: shouldFocus });
      return;
    }
    if (hash === 'tell') {
      if (draftIsReady()) {
        showScreen('tell', { historyMode: 'replace', focus: shouldFocus });
      } else {
        showScreen('book', { historyMode: 'replace', focus: shouldFocus });
      }
      return;
    }
    if (hash === 'book') {
      showScreen('book', { historyMode: 'replace', focus: shouldFocus && draftIsReady() });
      return;
    }
    if (hash === 'done' && lastResult) {
      showScreen('done', { historyMode: 'replace', focus: shouldFocus });
      return;
    }
    showScreen('home', { historyMode: 'replace', focus: shouldFocus });
  }

  function beginNewBook() {
    draft = emptyDraft();
    saveDraft();
    showScreen('book', { historyMode: 'push', focus: true });
  }

  function saveBookDraft(valid) {
    draft.book = valid.book;
    draft.author = valid.author;
    draft.pageFrom = String(valid.from);
    draft.pageTo = String(valid.to);
    saveDraft();
  }

  function submitOwnBook() {
    const valid = validateBook();
    if (!valid) return;
    saveBookDraft(valid);
    stopSpeaking();

    const note = findBookNote(valid.book);
    if (note) {
      const matching = note.sections.filter((section) => section.from >= valid.from && section.to <= valid.to);
      if (matching.length) {
        const picked = buildSeededQuestions(matching);
        if (picked) {
          const questions = picked.map((item, index) => shuffleQuestionOptions(
            item.raw,
            'seed|' + note.id + '|' + valid.from + '-' + valid.to + '|' + index
          ));
          startOwnBookQuiz(valid, {
            questions,
            sourceNote: seededSourceNote(note, picked),
            sources: [],
          });
          return;
        }
      }
    }
    beginLookup({
      title: valid.book,
      author: valid.author,
      pageFrom: valid.from,
      pageTo: valid.to,
      state: 'idle',
      data: null,
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Events                                                             */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    el.brandHome.addEventListener('click', (event) => {
      event.preventDefault();
      if (currentScreen === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        stopListening();
        showScreen('home', { historyMode: 'push' });
      }
    });

    el.startReading.addEventListener('click', openLibrary);
    el.ownBook.addEventListener('click', beginNewBook);
    el.topLog.addEventListener('click', openLog);
    el.homeLog.addEventListener('click', openLog);

    if (el.topProfile) el.topProfile.addEventListener('click', openProfileDialog);
    if (el.profileClose) el.profileClose.addEventListener('click', closeProfileDialog);
    if (el.profileDialog) {
      // While signed out the welcome dialog is the only screen: Escape cannot dismiss it.
      el.profileDialog.addEventListener('cancel', (event) => {
        if (!currentUser) event.preventDefault();
      });
      el.profileDialog.addEventListener('close', () => {
        if (!currentUser) window.setTimeout(() => { if (!currentUser) openProfileDialog(); }, 0);
      });
    }
    if (el.authTabLogin) el.authTabLogin.addEventListener('click', () => showAuthTab('login'));
    if (el.authTabSignup) el.authTabSignup.addEventListener('click', () => showAuthTab('signup'));
    if (el.authLogin) el.authLogin.addEventListener('submit', handleLoginSubmit);
    if (el.authSignup) el.authSignup.addEventListener('submit', handleSignupSubmit);
    if (el.profileLogout) el.profileLogout.addEventListener('click', handleLogout);
    if (el.profileOpenCertificate) el.profileOpenCertificate.addEventListener('click', () => { closeProfileDialog(); openCertificate(); });
    if (el.openCertificate) el.openCertificate.addEventListener('click', openCertificate);
    if (el.watchKeys) el.watchKeys.addEventListener('click', openVideo);
    if (el.videoCloseTop) el.videoCloseTop.addEventListener('click', closeVideo);
    if (el.videoCloseFoot) el.videoCloseFoot.addEventListener('click', closeVideo);
    if (el.videoDialog) {
      el.videoDialog.addEventListener('click', (event) => {
        if (event.target === el.videoDialog) closeVideo();
      });
      el.videoDialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeVideo();
      });
      el.videoDialog.addEventListener('close', () => {
        if (el.keysVideo && !el.keysVideo.paused) el.keysVideo.pause();
      });
    }
    window.addEventListener('online', syncVideoNote);
    window.addEventListener('offline', syncVideoNote);
    if (el.certificateClose) el.certificateClose.addEventListener('click', () => el.certificateDialog.close());
    if (el.certificateCloseFoot) el.certificateCloseFoot.addEventListener('click', () => el.certificateDialog.close());
    if (el.certificatePrint) el.certificatePrint.addEventListener('click', () => window.print());
    if (el.saveMinutes) el.saveMinutes.addEventListener('click', saveMinutesForCurrentSession);
    [el.minutesPageFrom, el.minutesPageTo].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        const digits = input.value.replace(/\D/g, '').slice(0, 4);
        if (input.value !== digits) input.value = digits;
        syncDonePagesFromInputs();
      });
    });
    if (el.talkSave) el.talkSave.addEventListener('click', () => saveTalkAnswer(false, { force: true }));
    if (el.talkKeys) {
      el.talkKeys.addEventListener('click', async (event) => {
        const button = event.target.closest ? event.target.closest('[data-talk-key]') : null;
        if (!button) return;
        const index = Number(button.dataset.talkKey);
        if (!Number.isInteger(index) || index < 0 || index >= COMPREHENSION_KEYS.length) return;
        const session = talkTarget();
        if (!session || index === (talkKeyIndex % COMPREHENSION_KEYS.length)) return;
        stopTalkVoice();
        await saveTalkAnswer(true);
        talkKeyIndex = index;
        renderTalkPrompt(session);
      });
    }
    if (el.talkAnswer) {
      el.talkAnswer.addEventListener('input', queueTalkAutosave);
      el.talkAnswer.addEventListener('blur', () => { if (talkSaveTimer) flushTalkAutosave(); });
    }
    if (el.talkNext) {
      el.talkNext.addEventListener('click', async () => {
        stopTalkVoice();
        await saveTalkAnswer(true);
        const wrapped = talkKeyIndex >= COMPREHENSION_KEYS.length - 1;
        const previousGenerated = Array.isArray(talkQuestions)
          ? talkQuestions.map((item) => item && item.prompt).filter(Boolean)
          : [];
        talkKeyIndex = (talkKeyIndex + 1) % COMPREHENSION_KEYS.length;
        if (wrapped) {
          talkBankRound += 1;
          talkBatch += 1;
          talkQuestions = null;
          talkRequestKey = '';
          talkFetchToken += 1;
        }
        const session = talkTarget();
        if (session) {
          renderTalkPrompt(session);
          if (wrapped) requestTalkQuestions(session, previousGenerated);
        }
      });
    }
    if (el.talkMic) el.talkMic.addEventListener('click', toggleTalkVoice);
    if (el.readAgainBtn) el.readAgainBtn.addEventListener('click', readAgainFromDone);
    if (el.quizMic) el.quizMic.addEventListener('click', toggleQuizVoice);

    // Library
    el.libraryHome.addEventListener('click', () => {
      stopSpeaking();
      showScreen('home', { historyMode: 'push' });
    });
    el.levelFilters.addEventListener('click', (event) => {
      const button = event.target.closest ? event.target.closest('.filter') : null;
      if (!button) return;
      const level = button.dataset.level || 'all';
      if (level !== 'all' && !LEVEL_KEYS.includes(level)) return;
      libraryFilter = level;
      renderLibrary();
    });
    el.storyList.addEventListener('click', (event) => {
      const card = event.target.closest ? event.target.closest('.story-card') : null;
      if (!card) return;
      openStory(card.dataset.storyId);
    });
    el.libraryRetry.addEventListener('click', () => loadContent(true));
    el.newStoryForm.addEventListener('submit', generateStory);

    // Passage
    el.passageRead.addEventListener('click', togglePassageRead);
    el.passageBack.addEventListener('click', () => {
      stopSpeaking();
      showScreen('library', { historyMode: 'push' });
    });
    el.passageReady.addEventListener('click', () => {
      if (activePassage) startQuizFromStory(activePassage.story);
    });

    // Quiz
    el.quizOptions.addEventListener('click', (event) => {
      const button = event.target.closest ? event.target.closest('.quiz-option') : null;
      if (!button || button.disabled) return;
      chooseQuizAnswer(Number(button.dataset.index));
    });
    el.quizNext.addEventListener('click', advanceQuiz);
    el.quizExit.addEventListener('click', () => {
      const kind = activeQuiz ? activeQuiz.kind : 'story';
      activeQuiz = null;
      resetQuizState();
      if (kind === 'story') showScreen('library', { historyMode: 'push' });
      else showScreen('home', { historyMode: 'push' });
    });

    // Lookup fallback
    el.lookupAsk.addEventListener('click', lookupAsk);
    el.lookupRetry.addEventListener('click', retryLookup);
    el.lookupLibrary.addEventListener('click', openLibrary);
    el.lookupBack.addEventListener('click', () => {
      stopLookupProgress();
      showScreen('book', { historyMode: 'push' });
    });

    // Questions before retelling an own book Buddy could not check
    el.askBack.addEventListener('click', () => {
      stopTalkVoice();
      showScreen('lookup', { historyMode: 'push' });
    });
    el.askNext.addEventListener('click', finishAskStage);

    // Book form
    el.bookName.addEventListener('input', () => {
      draft.book = el.bookName.value.slice(0, 90);
      saveDraft();
      clearNameError();
      updateSlip();
    });
    el.bookAuthor.addEventListener('input', () => {
      draft.author = el.bookAuthor.value.slice(0, 60);
      saveDraft();
      updateSlip();
    });
    el.bookName.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        el.pageFrom.focus();
      }
    });

    [el.pageFrom, el.pageTo].forEach((input) => {
      input.addEventListener('input', () => {
        const digits = input.value.replace(/\D/g, '').slice(0, 4);
        if (input.value !== digits) input.value = digits;
        draft.pageFrom = el.pageFrom.value;
        draft.pageTo = el.pageTo.value;
        saveDraft();
        clearPagesError();
        updateSlip();
      });
      input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        if (input === el.pageFrom) {
          event.preventDefault();
          el.pageTo.focus();
        }
      });
    });

    el.bookForm.addEventListener('submit', (event) => {
      event.preventDefault();
      submitOwnBook();
    });

    el.bookRetell.addEventListener('click', () => {
      const valid = validateBook();
      if (!valid) return;
      saveBookDraft(valid);
      showScreen('tell', { historyMode: 'push', focus: true });
    });

    el.bookBack.addEventListener('click', () => {
      draft = emptyDraft();
      saveDraft();
      showScreen('home', { historyMode: 'push' });
    });

    // Tell Buddy
    el.micBtn.addEventListener('click', () => {
      if (micState !== 'idle') stopListening();
      else startListening();
    });

    if (el.storyStarters) {
      el.storyStarters.addEventListener('click', (event) => {
        const button = event.target.closest ? event.target.closest('[data-starter]') : null;
        if (!button) return;
        insertStoryStarter(button.getAttribute('data-starter') || '');
      });
    }

    el.storyInput.addEventListener('input', () => {
      if (settingText) return;
      if (micState !== 'idle') abortListeningForManualEdit();
      baseText = el.storyInput.value;
      draft.story = el.storyInput.value.slice(0, 4000);
      saveDraft();
      clearStoryError();
      syncStoryUI();
    });

    el.readBack.addEventListener('click', toggleReadBack);

    el.clearStory.addEventListener('click', () => {
      if (micState !== 'idle') stopListening();
      stopSpeaking();
      baseText = '';
      clearStoryError();
      setStoryText('');
    });

    el.tellBack.addEventListener('click', () => {
      stopListening();
      stopSpeaking();
      showScreen('book', { historyMode: 'push', focus: true });
    });

    el.finishReading.addEventListener('click', finishReading);

    // Done
    el.readAnother.addEventListener('click', () => {
      if (lastResult && lastResult.kind === 'story') openLibrary();
      else beginNewBook();
    });
    el.doneHome.addEventListener('click', () => {
      stopSpeaking();
      showScreen('home', { historyMode: 'push' });
    });
    el.hearAgain.addEventListener('click', () => {
      if (lastResult) speakCelebration(lastResult, false);
    });

    // Log dialog
    el.logCloseTop.addEventListener('click', closeLog);
    el.logCloseFoot.addEventListener('click', closeLog);
    el.logDialog.addEventListener('click', (event) => {
      if (event.target === el.logDialog) closeLog();
    });
    el.logDialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeLog();
    });
    el.logBody.addEventListener('click', (event) => {
      const button = event.target.closest ? event.target.closest('[data-action="start-first"]') : null;
      if (!button) return;
      closeLog();
      beginNewBook();
    });
    el.exportLog.addEventListener('click', exportLog);
    el.clearLog.addEventListener('click', () => {
      if (!sessions.length) return;
      if (el.confirmDialog && typeof el.confirmDialog.showModal === 'function') el.confirmDialog.showModal();
    });

    // Confirm dialog
    el.confirmCancel.addEventListener('click', () => {
      if (el.confirmDialog.open) el.confirmDialog.close();
    });
    el.confirmClear.addEventListener('click', clearAllProgress);
    el.confirmDialog.addEventListener('click', (event) => {
      if (event.target === el.confirmDialog && el.confirmDialog.open) el.confirmDialog.close();
    });

    // Browser / iPad lifecycle
    window.addEventListener('popstate', () => handleLocation(true));
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY) {
        loadState();
        updateStats();
        if (el.logDialog.open) renderLog();
      }
    });
    window.addEventListener('pagehide', () => {
      flushTalkAutosave();
      stopListening();
      stopSpeaking();
      stopTalkVoice();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopListening();
        stopSpeaking();
        stopTalkVoice();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Boot                                                               */
  /* ------------------------------------------------------------------ */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(window.location.protocol)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* Offline mode is a bonus; the app still works online without it. */
      });
    });
  }

  function init() {
    canPersist = testStorage();
    loadState();
    loadDraft();

    if (el.storageNote) el.storageNote.hidden = canPersist;
    if (el.hearAgain) el.hearAgain.hidden = !synth;
    if (el.readBack) el.readBack.hidden = !synth;

    if (synth) {
      loadVoices();
      if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', loadVoices);
      else synth.onvoiceschanged = loadVoices;
    }

    bindEvents();
    renderAccount();
    updateStats();
    loadContent();
    loadAccount();
    handleLocation(false);
    registerServiceWorker();
  }

  init();
})();
