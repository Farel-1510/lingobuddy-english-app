import { UNITS, CONVERSATION_PACKS, ASSESSMENT_TESTS } from './data/curriculum.js';
import { evaluatePronunciation, cleanWord } from './utils/pronunciation.js';
import {
  speakText,
  stopSpeaking,
  startListening,
  isSpeechRecognitionSupported,
  playSound
} from './utils/speech.js';
import {
  apiMe,
  apiRegister,
  apiLogin,
  apiLogout,
  saveProgress,
  resetProgress,
  saveTestAttemptToDb,
  getDefaultProgress,
  isValidUserId
} from './utils/storage.js';

let currentUser = null;
let recentTests = [];
let progress = getDefaultProgress();
let activeTab = 'learn';

// Studio state
let studioState = {
  packId: CONVERSATION_PACKS[0].id,
  showPhonetic: true,
  showIndo: true,
  activeLineIndex: -1,
  speakingWordIndex: -1,
  listeningLineIndex: null,
  playingAll: false,
  evaluations: {}, // lineKey -> evaluation object
  selectedWordDetail: {}, // lineKey -> word detail object
  simOpen: {}, // lineKey -> boolean
  customSentence: 'Hello! Nice to meet you. How are you today?'
};

let activeRecognition = null;

// Lesson Player state
let lessonState = null;
let openUnitGuides = {};

// Assessment Test state
let testState = {
  selectedTestId: ASSESSMENT_TESTS[0].id,
  active: false,
  qIndex: 0,
  answers: [], // { correct, score, words, label }
  selectedOptionIdx: null,
  readingEval: null,
  isListening: false,
  showSim: false,
  finished: false
};

// DOM refs
const elTabLearn = document.getElementById('tab-learn');
const elTabStudio = document.getElementById('tab-studio');
const elTabPhrasebook = document.getElementById('tab-phrasebook');
const elTabTest = document.getElementById('tab-test');
const elStatStreak = document.getElementById('stat-streak');
const elStatXp = document.getElementById('stat-xp');
const elStatHearts = document.getElementById('stat-hearts');
const elDailyXpText = document.getElementById('daily-xp-text');
const elDailyXpBar = document.getElementById('daily-xp-bar');

const elLessonModal = document.getElementById('lesson-modal');
const elLessonProgressBar = document.getElementById('lesson-progress-bar');
const elLessonHeartsCount = document.getElementById('lesson-hearts-count');
const elLessonBody = document.getElementById('lesson-body');
const elLessonFooter = document.getElementById('lesson-footer');
const elLessonFeedback = document.getElementById('lesson-feedback');
const btnCheckExercise = document.getElementById('btn-check-exercise');
const btnSkipExercise = document.getElementById('btn-skip-exercise');
const btnExitLesson = document.getElementById('btn-exit-lesson');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function stopAllAudioAndMic() {
  stopSpeaking();
  studioState.playingAll = false;
  if (activeRecognition) {
    try {
      activeRecognition.abort();
    } catch {
      // ignore
    }
    activeRecognition = null;
  }
}

function updateStatsUI() {
  elStatStreak.textContent = progress.streak;
  elStatXp.textContent = progress.xp;
  elStatHearts.textContent = progress.hearts;

  const pct = Math.min(100, Math.round((progress.todayXp / progress.dailyGoalXp) * 100));
  elDailyXpText.textContent = `${progress.todayXp} / ${progress.dailyGoalXp} XP`;
  elDailyXpBar.style.width = `${pct}%`;
}

function switchTab(tabName) {
  stopAllAudioAndMic();
  activeTab = tabName;

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  elTabLearn.classList.toggle('active', tabName === 'learn');
  elTabStudio.classList.toggle('active', tabName === 'studio');
  elTabPhrasebook.classList.toggle('active', tabName === 'phrasebook');
  elTabTest.classList.toggle('active', tabName === 'test');

  if (tabName === 'learn') renderLearnPath();
  if (tabName === 'studio') renderStudio();
  if (tabName === 'phrasebook') renderPhrasebook();
  if (tabName === 'test') renderTestTab();
}

/* =========================================================
   1. PETA BELAJAR (DUOLINGO PATH)
   ========================================================= */
function findNextLesson() {
  for (const unit of UNITS) {
    for (const lesson of unit.lessons) {
      if (!progress.completedLessons.includes(lesson.id)) {
        return { unit, lesson };
      }
    }
  }
  return { unit: UNITS[0], lesson: UNITS[0].lessons[0] };
}

function renderLearnPath() {
  const next = findNextLesson();

  let html = `
    <div class="hero-banner">
      <div>
        <h1>Belajar Percakapan Inggris Dasar</h1>
        <p>Dengarkan audio native, baca kalimatnya, dan dapatkan penilaian warna langsung (Hijau / Kuning / Merah).</p>
      </div>
      <button class="hero-cta" id="btn-continue-next">
        ▶ Lanjut: ${escapeHtml(next.lesson.title)}
      </button>
    </div>
  `;

  for (const unit of UNITS) {
    const guideOpen = Boolean(openUnitGuides[unit.id]);
    html += `
      <div class="unit-block">
        <div class="unit-header" style="background: ${unit.color}; border-bottom: 5px solid ${unit.shadow};">
          <div>
            <small>Unit ${unit.number}</small>
            <h2>${escapeHtml(unit.title)}</h2>
            <p>${escapeHtml(unit.subtitle)}</p>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="hero-cta" data-toggle-guide="${unit.id}" style="color: #333;">
              📖 ${guideOpen ? 'Tutup Materi' : 'Materi'}
            </button>
            <button class="hero-cta" data-studio-jump="${unit.id}" style="color: #333;">
              🎧 Latihan
            </button>
          </div>
        </div>
        ${
          guideOpen && unit.guide
            ? `<div class="unit-guide-card">
                <h4>📖 Panduan Materi: ${escapeHtml(unit.title)}</h4>
                <p style="margin: 0 0 8px; font-size: 14px; color: var(--text-muted);">${escapeHtml(unit.guide.summary)}</p>
                <div class="pattern-list">
                  ${unit.guide.patterns
                    .map(
                      (pat) => `
                    <div class="pattern-item">
                      <div>
                        <div class="pattern-en">${escapeHtml(pat.en)}</div>
                        <div class="pattern-id">${escapeHtml(pat.id)}</div>
                      </div>
                      <button type="button" class="mini-btn primary" data-guide-speak="${escapeHtml(pat.en)}">🔊 Dengar</button>
                    </div>
                  `
                    )
                    .join('')}
                </div>
                <div class="rail-note" style="margin-top: 6px;">💡 <strong>Tips:</strong> ${escapeHtml(unit.guide.tips)}</div>
              </div>`
            : ''
        }
        <div class="lesson-path">
    `;

    unit.lessons.forEach((lesson, idx) => {
      const isDone = progress.completedLessons.includes(lesson.id);
      const offsetClass = idx % 3 === 1 ? 'offset-left' : idx % 3 === 2 ? 'offset-right' : '';
      const icon = isDone ? '✓' : idx === 0 ? '★' : '💬';

      html += `
        <div class="lesson-node-wrap ${offsetClass}">
          <button
            class="lesson-node ${isDone ? 'done' : ''}"
            data-lesson-id="${lesson.id}"
            style="background: ${unit.color}; box-shadow: 0 6px 0 ${unit.shadow};"
            aria-label="Mulai pelajaran ${escapeHtml(lesson.title)}"
          >
            ${icon}
          </button>
          <div class="lesson-node-label">
            <span>${escapeHtml(lesson.title)}</span>
            <span class="lesson-xp-tag">+${lesson.xp} XP</span>
          </div>
        </div>
      `;
    });

    html += `</div></div>`;
  }

  elTabLearn.innerHTML = html;

  document.getElementById('btn-continue-next')?.addEventListener('click', () => {
    startLesson(next.lesson.id);
  });

  elTabLearn.querySelectorAll('[data-lesson-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound('tap');
      startLesson(btn.dataset.lessonId);
    });
  });

  elTabLearn.querySelectorAll('[data-studio-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound('tap');
      switchTab('studio');
    });
  });

  elTabLearn.querySelectorAll('[data-toggle-guide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound('tap');
      const uid = btn.dataset.toggleGuide;
      openUnitGuides[uid] = !openUnitGuides[uid];
      renderLearnPath();
    });
  });

  elTabLearn.querySelectorAll('[data-guide-speak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakText(btn.dataset.guideSpeak, { rate: 0.9 });
    });
  });
}

/* =========================================================
   2. LESSON PLAYER (DUOLINGO-STYLE EXERCISES)
   ========================================================= */
function startLesson(lessonId) {
  if (progress.hearts <= 0) {
    alert('Nyawamu habis! Klik "Isi Ulang Nyawa" di menu kiri untuk melanjutkan.');
    return;
  }

  let foundLesson = null;
  let foundUnit = null;
  for (const unit of UNITS) {
    const l = unit.lessons.find((x) => x.id === lessonId);
    if (l) {
      foundLesson = l;
      foundUnit = unit;
      break;
    }
  }
  if (!foundLesson) return;

  stopAllAudioAndMic();

  lessonState = {
    unit: foundUnit,
    lesson: foundLesson,
    index: 0,
    mistakes: 0,
    earnedXp: foundLesson.xp,
    checked: false,
    completed: false,
    selectedOptionIdx: null,
    arrangeBank: [],
    arrangeAnswer: [],
    speechEval: null,
    speakingWordIdx: -1,
    isListening: false,
    interimText: '',
    micError: ''
  };

  prepareExerciseState();
  elLessonModal.classList.remove('hidden');
  renderLessonExercise();
}

function prepareExerciseState() {
  const ex = lessonState.lesson.exercises[lessonState.index];
  lessonState.checked = false;
  lessonState.selectedOptionIdx = null;
  lessonState.speechEval = null;
  lessonState.speakingWordIdx = -1;
  lessonState.isListening = false;
  lessonState.interimText = '';
  lessonState.micError = '';
  lessonState.showSimInput = false;

  if (ex && ex.type === 'listen_arrange') {
    const targetWords = ex.english.split(/\s+/).filter(Boolean);
    const allWords = shuffleArray([...targetWords, ...(ex.distractors || [])]);
    lessonState.arrangeBank = allWords.map((w, i) => ({ id: i, text: w, used: false }));
    lessonState.arrangeAnswer = [];
  } else if (ex && ex.type === 'dialogue_choice') {
    lessonState.shuffledOptions = shuffleArray(ex.options);
  }
}

function renderWordTokensHtml(sentence, evaluation, activeWordIdx, lineKey) {
  const rawWords = sentence.replace(/-/g, ' ').trim().split(/\s+/).filter(Boolean);

  return rawWords
    .map((word, idx) => {
      const classes = ['word-token'];
      if (idx === activeWordIdx) classes.push('speaking-now');
      if (evaluation && evaluation.words[idx]) {
        classes.push(`status-${evaluation.words[idx].status}`);
      }
      return `<button type="button" class="${classes.join(' ')}" data-speak-word="${escapeHtml(cleanWord(word) || word)}" data-word-idx="${idx}" data-line-key="${escapeHtml(lineKey)}">${escapeHtml(word)}</button>`;
    })
    .join('');
}

function renderLessonExercise() {
  const total = lessonState.lesson.exercises.length;
  const pct = lessonState.completed ? 100 : Math.round((lessonState.index / total) * 100);
  elLessonProgressBar.style.width = `${pct}%`;
  elLessonHeartsCount.textContent = progress.hearts;

  if (lessonState.completed) {
    renderLessonComplete();
    return;
  }

  const ex = lessonState.lesson.exercises[lessonState.index];
  elLessonFooter.className = 'lesson-footer';
  elLessonFeedback.classList.add('hidden');
  elLessonFeedback.innerHTML = '';
  btnSkipExercise.classList.remove('hidden');
  btnCheckExercise.textContent = 'Periksa';

  if (ex.type === 'listen_speak') {
    renderExerciseListenSpeak(ex);
  } else if (ex.type === 'dialogue_choice') {
    renderExerciseDialogueChoice(ex);
  } else if (ex.type === 'listen_arrange') {
    renderExerciseListenArrange(ex);
  }
}

function renderExerciseListenSpeak(ex) {
  const evalObj = lessonState.speechEval;
  const micSupported = isSpeechRecognitionSupported();

  elLessonBody.innerHTML = `
    <h2 class="ex-prompt">${escapeHtml(ex.prompt)}</h2>
    <div class="speech-bubble-row">
      <div class="char-avatar-lg">${ex.avatar || '👩🏻'}</div>
      <div class="speech-bubble">
        <div class="audio-controls-row">
          <button type="button" class="mini-btn primary" id="ex-play-normal">🔊 Dengarkan</button>
          <button type="button" class="mini-btn" id="ex-play-slow">🐢 Lambat</button>
        </div>
        <div class="sentence-words" id="ex-words-container">
          ${renderWordTokensHtml(ex.english, evalObj, lessonState.speakingWordIdx, 'lesson')}
        </div>
        <div class="line-phonetic">Cara baca: ${escapeHtml(ex.phonetic || '')}</div>
        <div class="line-indo">Arti: "${escapeHtml(ex.indonesian)}"</div>
        ${ex.tip ? `<div class="rail-note" style="margin-top:8px;">💡 ${escapeHtml(ex.tip)}</div>` : ''}
      </div>
    </div>

    <div class="speak-practice-panel">
      <div class="speak-btn-row">
        <button type="button" class="btn-mic ${lessonState.isListening ? 'listening' : ''}" id="ex-btn-mic">
          ${lessonState.isListening ? '⏹️ Mendengarkan... (Klik Berhenti)' : '🎤 Mulai Baca dengan Suara'}
        </button>
        <button type="button" class="btn-secondary" id="ex-toggle-sim">
          ⌨️ Simulasi Baca (Tanpa Mik)
        </button>
      </div>
      <div class="interim-transcript">
        ${lessonState.interimText ? `Terdengar: "${escapeHtml(lessonState.interimText)}"` : micSupported ? 'Tekan mikrofon lalu baca kalimat di atas dengan jelas.' : 'Mikrofon tidak didukung di browser ini — gunakan Simulasi Baca.'}
      </div>
      ${lessonState.micError ? `<div style="color: var(--red-dark); font-weight: 800; font-size: 13.5px; margin-bottom: 8px;">⚠️ ${escapeHtml(lessonState.micError)}</div>` : ''}

      <div id="ex-sim-box" class="sim-box ${lessonState.showSimInput ? '' : 'hidden'}" style="justify-content: center;">
        <input type="text" id="ex-sim-input" class="text-input" placeholder="Ketik pelafalan yang kamu baca, misal: halo good morning..." />
        <button type="button" class="btn-blue" id="ex-sim-submit">Nilai Warna</button>
      </div>

      ${evalObj ? renderEvaluationCardHtml(evalObj, lessonState.selectedWordDetail) : ''}
    </div>
  `;

  btnCheckExercise.disabled = !evalObj;
  if (lessonState.checked) {
    applyLessonFeedbackBanner(evalObj);
  }

  document.getElementById('ex-play-normal')?.addEventListener('click', () => {
    speakText(ex.english, {
      rate: 0.95,
      onWordIndex: (idx) => updateLessonSpeakingHighlight(idx)
    });
  });

  document.getElementById('ex-play-slow')?.addEventListener('click', () => {
    speakText(ex.english, {
      rate: 0.65,
      onWordIndex: (idx) => updateLessonSpeakingHighlight(idx)
    });
  });

  elLessonBody.querySelectorAll('[data-speak-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.wordIdx);
      if (lessonState.speechEval && lessonState.speechEval.words[idx]) {
        lessonState.selectedWordDetail = lessonState.speechEval.words[idx];
        renderLessonExercise();
      }
      speakText(btn.dataset.speakWord, { rate: 0.85 });
    });
  });

  document.getElementById('ex-btn-mic')?.addEventListener('click', () => {
    if (lessonState.isListening && activeRecognition) {
      activeRecognition.stop();
      lessonState.isListening = false;
      renderLessonExercise();
      return;
    }

    stopSpeaking();
    lessonState.micError = '';
    lessonState.interimText = '';
    lessonState.isListening = true;
    renderLessonExercise();

    activeRecognition = startListening({
      onInterim: (text) => {
        lessonState.interimText = text;
        const el = elLessonBody.querySelector('.interim-transcript');
        if (el) el.textContent = `Terdengar: "${text}"`;
      },
      onResult: (finalTranscript) => {
        lessonState.isListening = false;
        lessonState.interimText = finalTranscript;
        gradeLessonSpeech(ex, finalTranscript);
      },
      onError: (msg) => {
        lessonState.isListening = false;
        lessonState.micError = msg;
        renderLessonExercise();
      },
      onEnd: () => {
        lessonState.isListening = false;
        activeRecognition = null;
      }
    });
  });

  document.getElementById('ex-toggle-sim')?.addEventListener('click', () => {
    lessonState.showSimInput = !lessonState.showSimInput;
    renderLessonExercise();
    if (lessonState.showSimInput) {
      document.getElementById('ex-sim-input')?.focus();
    }
  });

  document.getElementById('ex-sim-submit')?.addEventListener('click', () => {
    const val = document.getElementById('ex-sim-input')?.value.trim();
    if (!val) return;
    gradeLessonSpeech(ex, val);
  });

  document.getElementById('ex-sim-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      if (val) gradeLessonSpeech(ex, val);
    }
  });
}

function updateLessonSpeakingHighlight(wordIdx) {
  lessonState.speakingWordIdx = wordIdx;
  const container = document.getElementById('ex-words-container');
  if (!container) return;
  container.querySelectorAll('.word-token').forEach((el) => {
    el.classList.toggle('speaking-now', Number(el.dataset.wordIdx) === wordIdx);
  });
}

function gradeLessonSpeech(ex, transcript) {
  const result = evaluatePronunciation(ex.english, transcript);
  lessonState.speechEval = result;
  lessonState.selectedWordDetail = null;
  lessonState.checked = true;

  if (result.overallStatus === 'correct') {
    playSound('correct');
  } else if (result.overallStatus === 'close') {
    playSound('close');
  } else {
    playSound('wrong');
  }

  renderLessonExercise();
}

function applyLessonFeedbackBanner(evalObj) {
  if (!evalObj) return;
  elLessonFeedback.classList.remove('hidden');

  if (evalObj.overallStatus === 'correct') {
    elLessonFooter.classList.add('state-correct');
    elLessonFeedback.innerHTML = `
      <div class="feedback-title" style="color: var(--green-dark);">🎉 Hebat! Pengucapan sangat bagus (${evalObj.score}%)</div>
      <div class="feedback-desc">Semua atau hampir semua kata berwarna hijau.</div>
    `;
  } else if (evalObj.overallStatus === 'close') {
    elLessonFooter.classList.add('state-close');
    elLessonFeedback.innerHTML = `
      <div class="feedback-title" style="color: var(--yellow-text);">👍 Hampir Benar! (${evalObj.score}%)</div>
      <div class="feedback-desc">Kata kuning/merah masih bisa diperbaiki. Ketuk kata untuk dengar audio, atau klik Lanjut.</div>
    `;
  } else {
    elLessonFooter.classList.add('state-wrong');
    elLessonFeedback.innerHTML = `
      <div class="feedback-title" style="color: var(--red-dark);">🔁 Coba Ulangi Lagi (${evalObj.score}%)</div>
      <div class="feedback-desc">Kata berwarna merah belum tepat. Dengarkan lagi audionya lalu coba baca sekali lagi, atau klik Lanjut.</div>
    `;
  }

  btnCheckExercise.disabled = false;
  btnCheckExercise.textContent = 'Lanjut';
  btnSkipExercise.classList.add('hidden');
}

function renderExerciseDialogueChoice(ex) {
  const options = lessonState.shuffledOptions || ex.options;

  elLessonBody.innerHTML = `
    <h2 class="ex-prompt">${escapeHtml(ex.prompt)}</h2>
    <div class="speech-bubble-row">
      <div class="char-avatar-lg">${ex.avatar || '👨🏽'}</div>
      <div class="speech-bubble">
        <div class="audio-controls-row">
          <button type="button" class="mini-btn primary" id="ex-play-normal">🔊 Dengarkan</button>
          <button type="button" class="mini-btn" id="ex-play-slow">🐢 Lambat</button>
        </div>
        <div style="font-size: 20px; font-weight: 900; margin-bottom: 4px;">${escapeHtml(ex.english)}</div>
        <div class="line-indo">Arti: "${escapeHtml(ex.indonesian)}"</div>
      </div>
    </div>

    <div class="options-list">
      ${options
        .map(
          (opt, idx) => `
        <button type="button" class="option-card ${lessonState.selectedOptionIdx === idx ? 'selected' : ''}" data-opt-idx="${idx}" ${lessonState.checked ? 'disabled' : ''}>
          <span>${escapeHtml(opt.text)}</span>
          <span class="option-meaning">${escapeHtml(opt.meaning)}</span>
        </button>
      `
        )
        .join('')}
    </div>
  `;

  btnCheckExercise.disabled = lessonState.selectedOptionIdx === null;

  document.getElementById('ex-play-normal')?.addEventListener('click', () => {
    speakText(ex.english, { rate: 0.95 });
  });
  document.getElementById('ex-play-slow')?.addEventListener('click', () => {
    speakText(ex.english, { rate: 0.65 });
  });

  elLessonBody.querySelectorAll('[data-opt-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (lessonState.checked) return;
      playSound('tap');
      lessonState.selectedOptionIdx = Number(btn.dataset.optIdx);
      const opt = options[lessonState.selectedOptionIdx];
      speakText(opt.text, { rate: 0.95 });
      renderLessonExercise();
    });
  });
}

function renderExerciseListenArrange(ex) {
  elLessonBody.innerHTML = `
    <h2 class="ex-prompt">${escapeHtml(ex.prompt)}</h2>
    <div class="speech-bubble-row">
      <div class="char-avatar-lg">🎧</div>
      <div class="speech-bubble">
        <div class="audio-controls-row">
          <button type="button" class="mini-btn primary" id="ex-play-normal">🔊 Putar Audio</button>
          <button type="button" class="mini-btn" id="ex-play-slow">🐢 Lambat</button>
        </div>
        <div class="line-indo" style="font-size: 16px; color: var(--text);">Arti: <strong>"${escapeHtml(ex.indonesian)}"</strong></div>
      </div>
    </div>

    <div class="answer-tray" id="arrange-tray">
      ${
        lessonState.arrangeAnswer.length === 0
          ? '<span style="color: var(--text-muted); font-weight: 700;">Ketuk kata di bawah untuk menyusun kalimat...</span>'
          : lessonState.arrangeAnswer
              .map(
                (item, pos) =>
                  `<button type="button" class="word-chip" data-remove-pos="${pos}" ${lessonState.checked ? 'disabled' : ''}>${escapeHtml(item.text)}</button>`
              )
              .join('')
      }
    </div>

    <div class="word-bank">
      ${lessonState.arrangeBank
        .map(
          (item) => `
        <button type="button" class="word-chip ${item.used ? 'used' : ''}" data-bank-id="${item.id}" ${lessonState.checked || item.used ? 'disabled' : ''}>
          ${escapeHtml(item.text)}
        </button>
      `
        )
        .join('')}
    </div>
  `;

  btnCheckExercise.disabled = lessonState.arrangeAnswer.length === 0;

  document.getElementById('ex-play-normal')?.addEventListener('click', () => {
    speakText(ex.english, { rate: 0.95 });
  });
  document.getElementById('ex-play-slow')?.addEventListener('click', () => {
    speakText(ex.english, { rate: 0.65 });
  });

  elLessonBody.querySelectorAll('[data-bank-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.bankId);
      const item = lessonState.arrangeBank.find((b) => b.id === id);
      if (!item || item.used) return;
      playSound('tap');
      item.used = true;
      lessonState.arrangeAnswer.push(item);
      speakText(item.text, { rate: 0.95 });
      renderLessonExercise();
    });
  });

  elLessonBody.querySelectorAll('[data-remove-pos]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pos = Number(btn.dataset.removePos);
      const [removed] = lessonState.arrangeAnswer.splice(pos, 1);
      if (removed) {
        removed.used = false;
        playSound('tap');
        renderLessonExercise();
      }
    });
  });
}

function handleCheckOrContinue() {
  if (!lessonState) return;
  const ex = lessonState.lesson.exercises[lessonState.index];

  // Already checked -> move to next exercise
  if (lessonState.checked) {
    stopAllAudioAndMic();
    if (lessonState.index + 1 >= lessonState.lesson.exercises.length) {
      finishLesson();
    } else {
      lessonState.index++;
      prepareExerciseState();
      renderLessonExercise();
    }
    return;
  }

  // Evaluate dialogue_choice or listen_arrange
  let isCorrect = false;
  let correctAnswerText = ex.english;

  if (ex.type === 'dialogue_choice') {
    const options = lessonState.shuffledOptions || ex.options;
    const picked = options[lessonState.selectedOptionIdx];
    isCorrect = Boolean(picked && picked.correct);
    const rightOpt = options.find((o) => o.correct);
    correctAnswerText = rightOpt ? rightOpt.text : '';
  } else if (ex.type === 'listen_arrange') {
    const userSentence = lessonState.arrangeAnswer.map((w) => w.text).join(' ').trim().toLowerCase();
    const targetSentence = ex.english.trim().toLowerCase();
    isCorrect = userSentence === targetSentence;
  } else if (ex.type === 'listen_speak') {
    lessonState.checked = true;
    handleCheckOrContinue();
    return;
  }

  lessonState.checked = true;
  elLessonFeedback.classList.remove('hidden');
  btnSkipExercise.classList.add('hidden');
  btnCheckExercise.textContent = 'Lanjut';

  if (isCorrect) {
    playSound('correct');
    elLessonFooter.classList.add('state-correct');
    elLessonFeedback.innerHTML = `
      <div class="feedback-title" style="color: var(--green-dark);">🎉 Benar sekali!</div>
      <div class="feedback-desc">Jawaban: "${escapeHtml(correctAnswerText)}"</div>
    `;
  } else {
    playSound('wrong');
    lessonState.mistakes++;
    progress.hearts = Math.max(0, progress.hearts - 1);
    saveProgress(progress);
    updateStatsUI();
    elLessonHeartsCount.textContent = progress.hearts;

    elLessonFooter.classList.add('state-wrong');
    elLessonFeedback.innerHTML = `
      <div class="feedback-title" style="color: var(--red-dark);">❌ Kurang tepat!</div>
      <div class="feedback-desc">Jawaban yang benar: <strong>"${escapeHtml(correctAnswerText)}"</strong></div>
    `;
  }
}

function finishLesson() {
  lessonState.completed = true;
  playSound('complete');

  const xpEarned = Math.max(10, lessonState.lesson.xp - lessonState.mistakes * 3);
  lessonState.finalXp = xpEarned;

  progress.xp += xpEarned;
  progress.todayXp += xpEarned;
  if (!progress.completedLessons.includes(lessonState.lesson.id)) {
    progress.completedLessons.push(lessonState.lesson.id);
  }
  saveProgress(progress);
  updateStatsUI();
  renderLessonExercise();
}

function renderLessonComplete() {
  elLessonFooter.className = 'lesson-footer';
  elLessonFeedback.classList.add('hidden');
  btnSkipExercise.classList.add('hidden');
  btnCheckExercise.textContent = 'Selesai';
  btnCheckExercise.disabled = false;
  btnCheckExercise.onclick = () => closeLessonModal();

  elLessonBody.innerHTML = `
    <div class="complete-screen">
      <div class="complete-trophy">🏆</div>
      <h2>Pelajaran Selesai!</h2>
      <p style="color: var(--text-muted); font-weight: 700;">
        Kamu telah menyelesaikan <strong>${escapeHtml(lessonState.lesson.title)}</strong>.
      </p>
      <div class="complete-stats">
        <div class="complete-stat-box">
          <strong>+${lessonState.finalXp} XP</strong>
          <span>Poin Diperoleh</span>
        </div>
        <div class="complete-stat-box">
          <strong>${lessonState.mistakes === 0 ? '100%' : `${Math.max(50, 100 - lessonState.mistakes * 20)}%`}</strong>
          <span>Akurasi</span>
        </div>
        <div class="complete-stat-box">
          <strong>🔥 ${progress.streak} Hari</strong>
          <span>Streak Aktif</span>
        </div>
      </div>
    </div>
  `;
}

function closeLessonModal() {
  stopAllAudioAndMic();
  lessonState = null;
  elLessonModal.classList.add('hidden');
  // Restore default check handler
  btnCheckExercise.onclick = handleCheckOrContinue;
  renderLearnPath();
}

/* =========================================================
   3. STUDIO LISTENING & BACA (MAIN FEATURE)
   ========================================================= */
function renderEvaluationCardHtml(evalObj, selectedWordDetail) {
  const statusLabels = {
    correct: 'Bagus Sekali! 🟢',
    close: 'Hampir Benar! 🟡',
    wrong: 'Perlu Diulang 🔴'
  };

  const correctCount = evalObj.words.filter((w) => w.status === 'correct').length;
  const closeCount = evalObj.words.filter((w) => w.status === 'close').length;
  const wrongCount = evalObj.words.filter((w) => w.status === 'wrong').length;

  return `
    <div class="eval-summary-box ${evalObj.overallStatus}">
      <div class="eval-header">
        <span>${statusLabels[evalObj.overallStatus]}</span>
        <span class="score-badge ${evalObj.overallStatus}">Skor ${evalObj.score}%</span>
      </div>
      <div class="eval-heard">
        Yang terdengar: <strong>"${escapeHtml(evalObj.transcript)}"</strong>
        &nbsp;•&nbsp;
        <span style="color: #2b6e00;">🟢 ${correctCount}</span> &nbsp;
        <span style="color: var(--yellow-text);">🟡 ${closeCount}</span> &nbsp;
        <span style="color: #b71c1c;">🔴 ${wrongCount}</span>
      </div>
      <div class="rail-note" style="margin-top: 0;">
        💡 Ketuk kata berwarna di atas untuk melihat koreksi dan mendengar cara bacanya.
      </div>
      ${
        selectedWordDetail
          ? `<div class="word-detail-tip">
              <strong>Kata "${escapeHtml(selectedWordDetail.display)}":</strong> ${escapeHtml(selectedWordDetail.tip)}
            </div>`
          : ''
      }
    </div>
  `;
}

function renderStudio() {
  const pack = CONVERSATION_PACKS.find((p) => p.id === studioState.packId) || CONVERSATION_PACKS[0];
  const micSupported = isSpeechRecognitionSupported();

  const packButtonsHtml = CONVERSATION_PACKS.map(
    (p) => `
      <button type="button" class="pack-pill ${p.id === pack.id ? 'active' : ''}" data-pack-id="${p.id}">
        <span>${p.icon}</span>
        <span>${escapeHtml(p.title)}</span>
      </button>
    `
  ).join('');

  const linesHtml = pack.lines
    .map((line, idx) => {
      const key = `${pack.id}-${idx}`;
      const evalObj = studioState.evaluations[key];
      const activeWordIdx = studioState.activeLineIndex === idx ? studioState.speakingWordIndex : -1;
      const isListeningHere = studioState.listeningLineIndex === key;

      return `
        <div class="studio-line-card ${studioState.activeLineIndex === idx ? 'active-line' : ''}" id="studio-card-${key}">
          <div class="line-top">
            <div class="speaker-badge">
              <div class="speaker-avatar">${line.avatar}</div>
              <span>${escapeHtml(line.speaker)}</span>
            </div>
            <div class="line-controls">
              <button type="button" class="mini-btn primary" data-play-line="${idx}" data-rate="0.95">🔊 Putar</button>
              <button type="button" class="mini-btn" data-play-line="${idx}" data-rate="0.65">🐢 Lambat</button>
              <button type="button" class="mini-btn record ${isListeningHere ? 'listening' : ''}" data-mic-key="${key}" data-target-text="${escapeHtml(line.english)}">
                ${isListeningHere ? '⏹️ Stop' : '🎤 Mulai Baca'}
              </button>
              <button type="button" class="mini-btn" data-toggle-sim="${key}">⌨️ Tes Ketik</button>
            </div>
          </div>

          <div class="sentence-words" id="studio-words-${key}">
            ${renderWordTokensHtml(line.english, evalObj, activeWordIdx, key)}
          </div>

          ${studioState.showPhonetic ? `<div class="line-phonetic">Cara baca: ${escapeHtml(line.phonetic)}</div>` : ''}
          ${studioState.showIndo ? `<div class="line-indo">Arti: "${escapeHtml(line.indonesian)}"</div>` : ''}

          <div class="sim-box ${studioState.simOpen[key] ? '' : 'hidden'}">
            <input type="text" class="text-input" id="sim-input-${key}" placeholder="Ketik apa yang kamu baca (untuk tes warna hijau/kuning/merah)..." />
            <button type="button" class="btn-blue" data-sim-eval="${key}" data-target-text="${escapeHtml(line.english)}">Cek Warna</button>
          </div>

          ${evalObj ? renderEvaluationCardHtml(evalObj, studioState.selectedWordDetail[key]) : ''}
        </div>
      `;
    })
    .join('');

  const customKey = 'custom-line';
  const customEval = studioState.evaluations[customKey];
  const isCustomListening = studioState.listeningLineIndex === customKey;
  const customActiveWord = studioState.activeLineIndex === 'custom' ? studioState.speakingWordIndex : -1;

  elTabStudio.innerHTML = `
    <div class="studio-header-card">
      <h1>🎧 Studio Listening &amp; Baca (Reading Coach)</h1>
      <p>
        Dengarkan percakapan dengan teks interaktif, lalu tekan <strong>🎤 Mulai Baca</strong> untuk membaca ulang.
        Kata akan otomatis berwarna <strong style="color: var(--green-dark);">Hijau (Benar)</strong>,
        <strong style="color: var(--yellow-text);">Kuning (Hampir Benar)</strong>, atau
        <strong style="color: var(--red-dark);">Merah (Salah)</strong>.
      </p>
      ${
        !micSupported
          ? `<div style="background: var(--yellow-soft); padding: 10px 12px; border-radius: 12px; font-size: 13px; font-weight: 800; color: var(--yellow-text); margin-bottom: 12px;">
              ℹ️ Browser ini tidak mendukung Web Speech Recognition untuk mikrofon. Gunakan Chrome/Edge untuk suara langsung, atau pakai tombol <strong>⌨️ Tes Ketik</strong>!
            </div>`
          : ''
      }
      <div class="pack-pills">${packButtonsHtml}</div>
    </div>

    <div class="studio-toolbar">
      <div class="toolbar-group">
        <button type="button" class="btn-blue" id="btn-play-all">
          ${studioState.playingAll ? '⏹️ Hentikan Dialog' : '▶ Putar Semua Dialog'}
        </button>
        <button type="button" class="btn-secondary" id="btn-clear-evals">🧹 Bersihkan Warna</button>
      </div>
      <div class="toolbar-group">
        <button type="button" class="toggle-chip ${studioState.showPhonetic ? 'on' : ''}" id="toggle-phonetic">
          🗣️ Cara Baca: ${studioState.showPhonetic ? 'ON' : 'OFF'}
        </button>
        <button type="button" class="toggle-chip ${studioState.showIndo ? 'on' : ''}" id="toggle-indo">
          🇮🇩 Arti: ${studioState.showIndo ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>

    <div class="dialogue-stack">${linesHtml}</div>

    <div class="custom-practice-card">
      <h3>✍️ Latihan Kalimat Bebas</h3>
      <p>Ketik kalimat bahasa Inggris apa saja yang ingin kamu dengar dan latih cara membacanya:</p>
      <div class="custom-input-row">
        <input type="text" id="custom-sentence-input" class="text-input" value="${escapeHtml(studioState.customSentence)}" placeholder="Contoh: Excuse me, where is the coffee shop?" />
        <button type="button" class="btn-primary" id="btn-apply-custom">Pakai Kalimat</button>
      </div>

      <div class="studio-line-card ${studioState.activeLineIndex === 'custom' ? 'active-line' : ''}" style="margin-top: 14px;">
        <div class="line-top">
          <div class="speaker-badge">
            <div class="speaker-avatar">🎯</div>
            <span>Kalimat Latihanmu</span>
          </div>
          <div class="line-controls">
            <button type="button" class="mini-btn primary" id="custom-play-normal">🔊 Putar</button>
            <button type="button" class="mini-btn" id="custom-play-slow">🐢 Lambat</button>
            <button type="button" class="mini-btn record ${isCustomListening ? 'listening' : ''}" data-mic-key="${customKey}" data-target-text="${escapeHtml(studioState.customSentence)}">
              ${isCustomListening ? '⏹️ Stop' : '🎤 Mulai Baca'}
            </button>
            <button type="button" class="mini-btn" data-toggle-sim="${customKey}">⌨️ Tes Ketik</button>
          </div>
        </div>
        <div class="sentence-words" id="studio-words-${customKey}">
          ${renderWordTokensHtml(studioState.customSentence, customEval, customActiveWord, customKey)}
        </div>
        <div class="sim-box ${studioState.simOpen[customKey] ? '' : 'hidden'}">
          <input type="text" class="text-input" id="sim-input-${customKey}" placeholder="Ketik pelafalan yang kamu baca..." />
          <button type="button" class="btn-blue" data-sim-eval="${customKey}" data-target-text="${escapeHtml(studioState.customSentence)}">Cek Warna</button>
        </div>
        ${customEval ? renderEvaluationCardHtml(customEval, studioState.selectedWordDetail[customKey]) : ''}
      </div>
    </div>
  `;

  attachStudioEvents(pack);
}

function attachStudioEvents(pack) {
  elTabStudio.querySelectorAll('[data-pack-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAllAudioAndMic();
      studioState.packId = btn.dataset.packId;
      studioState.activeLineIndex = -1;
      studioState.speakingWordIndex = -1;
      renderStudio();
    });
  });

  document.getElementById('toggle-phonetic')?.addEventListener('click', () => {
    studioState.showPhonetic = !studioState.showPhonetic;
    renderStudio();
  });

  document.getElementById('toggle-indo')?.addEventListener('click', () => {
    studioState.showIndo = !studioState.showIndo;
    renderStudio();
  });

  document.getElementById('btn-clear-evals')?.addEventListener('click', () => {
    studioState.evaluations = {};
    studioState.selectedWordDetail = {};
    renderStudio();
  });

  document.getElementById('btn-play-all')?.addEventListener('click', () => {
    if (studioState.playingAll) {
      stopAllAudioAndMic();
      studioState.activeLineIndex = -1;
      studioState.speakingWordIndex = -1;
      renderStudio();
      return;
    }
    playAllDialogueLines(pack, 0);
  });

  elTabStudio.querySelectorAll('[data-play-line]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.playLine);
      const rate = Number(btn.dataset.rate) || 0.95;
      studioState.playingAll = false;
      playStudioSingleLine(pack, idx, rate);
    });
  });

  elTabStudio.querySelectorAll('[data-speak-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lineKey = btn.dataset.lineKey;
      const wordIdx = Number(btn.dataset.wordIdx);
      if (studioState.evaluations[lineKey]?.words[wordIdx]) {
        studioState.selectedWordDetail[lineKey] = studioState.evaluations[lineKey].words[wordIdx];
        renderStudio();
      }
      speakText(btn.dataset.speakWord, { rate: 0.85 });
    });
  });

  elTabStudio.querySelectorAll('[data-mic-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.micKey;
      const targetText = btn.dataset.targetText;
      handleStudioMicClick(key, targetText);
    });
  });

  elTabStudio.querySelectorAll('[data-toggle-sim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toggleSim;
      studioState.simOpen[key] = !studioState.simOpen[key];
      renderStudio();
      if (studioState.simOpen[key]) {
        document.getElementById(`sim-input-${key}`)?.focus();
      }
    });
  });

  elTabStudio.querySelectorAll('[data-sim-eval]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.simEval;
      const targetText = btn.dataset.targetText;
      const input = document.getElementById(`sim-input-${key}`);
      if (input && input.value.trim()) {
        gradeStudioLine(key, targetText, input.value.trim());
      }
    });
  });

  document.getElementById('btn-apply-custom')?.addEventListener('click', () => {
    const val = document.getElementById('custom-sentence-input')?.value.trim();
    if (!val) return;
    studioState.customSentence = val;
    delete studioState.evaluations['custom-line'];
    delete studioState.selectedWordDetail['custom-line'];
    renderStudio();
  });

  document.getElementById('custom-play-normal')?.addEventListener('click', () => {
    studioState.playingAll = false;
    studioState.activeLineIndex = 'custom';
    renderStudio();
    speakText(studioState.customSentence, {
      rate: 0.95,
      onWordIndex: (wIdx) => updateStudioWordHighlight('custom-line', wIdx),
      onEnd: () => {
        studioState.activeLineIndex = -1;
        studioState.speakingWordIndex = -1;
        updateStudioWordHighlight('custom-line', -1);
      }
    });
  });

  document.getElementById('custom-play-slow')?.addEventListener('click', () => {
    studioState.playingAll = false;
    studioState.activeLineIndex = 'custom';
    renderStudio();
    speakText(studioState.customSentence, {
      rate: 0.65,
      onWordIndex: (wIdx) => updateStudioWordHighlight('custom-line', wIdx),
      onEnd: () => {
        studioState.activeLineIndex = -1;
        studioState.speakingWordIndex = -1;
        updateStudioWordHighlight('custom-line', -1);
      }
    });
  });
}

function updateStudioWordHighlight(lineKey, wordIdx) {
  studioState.speakingWordIndex = wordIdx;
  const container = document.getElementById(`studio-words-${lineKey}`);
  if (!container) return;
  container.querySelectorAll('.word-token').forEach((el) => {
    el.classList.toggle('speaking-now', Number(el.dataset.wordIdx) === wordIdx);
  });
}

function playStudioSingleLine(pack, idx, rate) {
  const line = pack.lines[idx];
  if (!line) return;
  const key = `${pack.id}-${idx}`;
  studioState.activeLineIndex = idx;
  renderStudio();

  speakText(line.english, {
    rate,
    onWordIndex: (wIdx) => updateStudioWordHighlight(key, wIdx),
    onEnd: () => {
      studioState.activeLineIndex = -1;
      studioState.speakingWordIndex = -1;
      updateStudioWordHighlight(key, -1);
    }
  });
}

function playAllDialogueLines(pack, idx) {
  if (idx >= pack.lines.length) {
    studioState.playingAll = false;
    studioState.activeLineIndex = -1;
    studioState.speakingWordIndex = -1;
    renderStudio();
    return;
  }

  studioState.playingAll = true;
  studioState.activeLineIndex = idx;
  const key = `${pack.id}-${idx}`;
  renderStudio();

  speakText(pack.lines[idx].english, {
    rate: 0.92,
    onWordIndex: (wIdx) => updateStudioWordHighlight(key, wIdx),
    onEnd: () => {
      if (!studioState.playingAll) return;
      setTimeout(() => {
        if (studioState.playingAll) {
          playAllDialogueLines(pack, idx + 1);
        }
      }, 450);
    }
  });
}

function handleStudioMicClick(key, targetText) {
  if (studioState.listeningLineIndex === key && activeRecognition) {
    activeRecognition.stop();
    studioState.listeningLineIndex = null;
    renderStudio();
    return;
  }

  stopAllAudioAndMic();
  studioState.listeningLineIndex = key;
  renderStudio();

  activeRecognition = startListening({
    onResult: (transcript) => {
      studioState.listeningLineIndex = null;
      gradeStudioLine(key, targetText, transcript);
    },
    onError: (msg) => {
      studioState.listeningLineIndex = null;
      renderStudio();
      alert(msg);
    },
    onEnd: () => {
      studioState.listeningLineIndex = null;
      activeRecognition = null;
      renderStudio();
    }
  });
}

function gradeStudioLine(key, targetText, spokenTranscript) {
  const result = evaluatePronunciation(targetText, spokenTranscript);
  studioState.evaluations[key] = result;
  studioState.selectedWordDetail[key] = null;

  if (result.overallStatus === 'correct') {
    playSound('correct');
    progress.xp += 5;
    progress.todayXp += 5;
    saveProgress(progress);
    updateStatsUI();
  } else if (result.overallStatus === 'close') {
    playSound('close');
  } else {
    playSound('wrong');
  }

  renderStudio();
}

/* =========================================================
   4. FRASA PENTING (PHRASEBOOK)
   ========================================================= */
function collectAllPhrases() {
  const items = [];
  const seen = new Set();

  for (const unit of UNITS) {
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        if (ex.english && !seen.has(ex.english)) {
          seen.add(ex.english);
          items.push({
            unit: unit.title,
            english: ex.english,
            indonesian: ex.indonesian,
            phonetic: ex.phonetic || ''
          });
        }
      }
    }
  }
  return items;
}

let phraseSearchQuery = '';

function renderPhrasebook() {
  const all = collectAllPhrases();
  const q = phraseSearchQuery.trim().toLowerCase();
  const filtered = q
    ? all.filter(
        (p) =>
          p.english.toLowerCase().includes(q) ||
          p.indonesian.toLowerCase().includes(q) ||
          p.unit.toLowerCase().includes(q)
      )
    : all;

  elTabPhrasebook.innerHTML = `
    <div class="studio-header-card">
      <h1>💬 Daftar Frasa Percakapan Dasar</h1>
      <p>Cari kalimat sehari-hari, dengarkan pengucapannya, atau kirim langsung ke Studio untuk latihan baca.</p>
    </div>

    <input type="text" id="phrase-search-input" class="search-bar" value="${escapeHtml(phraseSearchQuery)}" placeholder="Cari frasa (contoh: coffee, sorry, name, arah)..." />

    <div class="phrase-grid">
      ${filtered
        .map(
          (p, i) => `
        <div class="phrase-card">
          <div>
            <div style="font-size: 11.5px; font-weight: 800; color: var(--blue-dark); text-transform: uppercase; margin-bottom: 4px;">${escapeHtml(p.unit)}</div>
            <div class="phrase-en">${escapeHtml(p.english)}</div>
            ${p.phonetic ? `<div class="phrase-phonetic">${escapeHtml(p.phonetic)}</div>` : ''}
            <div class="phrase-id">${escapeHtml(p.indonesian)}</div>
          </div>
          <div class="line-controls">
            <button type="button" class="mini-btn primary" data-phrase-speak="${i}" data-rate="0.95">🔊 Putar</button>
            <button type="button" class="mini-btn" data-phrase-speak="${i}" data-rate="0.65">🐢 Lambat</button>
            <button type="button" class="mini-btn record" data-phrase-practice="${i}">🎤 Latih Baca</button>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;

  const searchInput = document.getElementById('phrase-search-input');
  searchInput?.addEventListener('input', (e) => {
    phraseSearchQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderPhrasebook();
    const reInput = document.getElementById('phrase-search-input');
    if (reInput) {
      reInput.focus();
      reInput.setSelectionRange(pos, pos);
    }
  });

  elTabPhrasebook.querySelectorAll('[data-phrase-speak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = filtered[Number(btn.dataset.phraseSpeak)];
      if (item) speakText(item.english, { rate: Number(btn.dataset.rate) || 0.95 });
    });
  });

  elTabPhrasebook.querySelectorAll('[data-phrase-practice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = filtered[Number(btn.dataset.phrasePractice)];
      if (!item) return;
      studioState.customSentence = item.english;
      delete studioState.evaluations['custom-line'];
      delete studioState.selectedWordDetail['custom-line'];
      switchTab('studio');
      setTimeout(() => {
        document.getElementById('custom-sentence-input')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    });
  });
}

/* =========================================================
   5. TES & EVALUASI KEMAMPUAN
   ========================================================= */
function startAssessmentTest(testId) {
  stopAllAudioAndMic();
  const pack = ASSESSMENT_TESTS.find((t) => t.id === testId) || ASSESSMENT_TESTS[0];
  testState = {
    selectedTestId: pack.id,
    active: true,
    qIndex: 0,
    answers: [],
    selectedOptionIdx: null,
    readingEval: null,
    isListening: false,
    showSim: false,
    finished: false,
    shuffledOptions: null
  };
  prepareTestQuestion(pack);
  renderTestTab();
}

function prepareTestQuestion(pack) {
  const q = pack.questions[testState.qIndex];
  testState.selectedOptionIdx = null;
  testState.readingEval = null;
  testState.isListening = false;
  testState.showSim = false;
  testState.shuffledOptions = q?.options ? shuffleArray(q.options) : null;
}

function renderTestTab() {
  const selectedPack = ASSESSMENT_TESTS.find((t) => t.id === testState.selectedTestId) || ASSESSMENT_TESTS[0];

  if (!testState.active && !testState.finished) {
    elTabTest.innerHTML = `
      <div class="studio-header-card">
        <h1>📝 Tes &amp; Evaluasi Percakapan</h1>
        <p>Uji kemampuan <strong>Listening</strong> (tanpa teks) dan <strong>Cara Membaca</strong> (penilaian Hijau/Kuning/Merah) untuk melihat skor akurasimu dan kata mana yang masih perlu dilatih.</p>
      </div>

      <div class="test-selector-grid">
        ${ASSESSMENT_TESTS.map(
          (t) => `
          <div class="test-pack-card ${t.id === selectedPack.id ? 'active' : ''}">
            <div>
              <div style="font-size: 32px; margin-bottom: 6px;">${t.icon}</div>
              <h3 style="margin: 0 0 6px; font-size: 18px; font-weight: 900;">${escapeHtml(t.title)}</h3>
              <p style="margin: 0; font-size: 13.5px; color: var(--text-muted); line-height: 1.45;">${escapeHtml(t.description)}</p>
              <div style="margin-top: 10px; font-size: 12.5px; font-weight: 800; color: var(--blue-dark);">
                ${t.questions.length} Soal (Listening &amp; Reading)
              </div>
            </div>
            <button type="button" class="btn-primary" data-start-test="${t.id}">▶ Mulai Tes Sekarang</button>
          </div>
        `
        ).join('')}
      </div>

      ${
        recentTests.length > 0
          ? `<div class="test-history-card">
              <h3 style="margin: 0 0 10px; font-size: 16px; font-weight: 900;">📊 Riwayat Tes Kamu (Tersimpan di Database)</h3>
              <div class="pattern-list">
                ${recentTests
                  .slice(0, 5)
                  .map(
                    (rt) => `
                  <div class="pattern-item">
                    <div>
                      <div class="pattern-en">${escapeHtml(ASSESSMENT_TESTS.find((x) => x.id === rt.testId)?.title || rt.testId)}</div>
                      <div class="pattern-id">${new Date(rt.createdAt).toLocaleString('id-ID')}</div>
                    </div>
                    <span class="score-badge ${rt.avgScore >= 85 ? 'correct' : rt.avgScore >= 65 ? 'close' : 'wrong'}">
                      Nilai ${escapeHtml(rt.grade)} (${rt.avgScore}%)
                    </span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    `;

    elTabTest.querySelectorAll('[data-start-test]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSound('tap');
        startAssessmentTest(btn.dataset.startTest);
      });
    });
    return;
  }

  if (testState.finished) {
    renderTestReport(selectedPack);
    return;
  }

  const q = selectedPack.questions[testState.qIndex];
  const total = selectedPack.questions.length;
  const pct = Math.round((testState.qIndex / total) * 100);

  let bodyHtml = '';
  if (q.type === 'blind_listening_choice') {
    const opts = testState.shuffledOptions || q.options;
    bodyHtml = `
      <div class="speech-bubble-row">
        <div class="char-avatar-lg">🎧</div>
        <div class="speech-bubble">
          <div class="audio-controls-row" style="margin-bottom: 4px;">
            <button type="button" class="mini-btn primary" id="test-play-normal">🔊 Putar Audio Soal</button>
            <button type="button" class="mini-btn" id="test-play-slow">🐢 Putar Lambat</button>
          </div>
          <div class="rail-note">Teks disembunyikan agar kamu fokus melatih pendengaran (Listening).</div>
        </div>
      </div>

      <div class="options-list">
        ${opts
          .map(
            (opt, idx) => `
          <button type="button" class="option-card ${testState.selectedOptionIdx === idx ? 'selected' : ''}" data-test-opt="${idx}">
            ${escapeHtml(opt.text)}
          </button>
        `
          )
          .join('')}
      </div>
    `;
  } else if (q.type === 'reading_check') {
    const evalObj = testState.readingEval;
    bodyHtml = `
      <div class="speech-bubble-row">
        <div class="char-avatar-lg">🗣️</div>
        <div class="speech-bubble">
          <div class="audio-controls-row">
            <button type="button" class="mini-btn primary" id="test-play-normal">🔊 Dengar Contoh</button>
            <button type="button" class="mini-btn" id="test-play-slow">🐢 Lambat</button>
          </div>
          <div class="sentence-words">
            ${renderWordTokensHtml(q.english, evalObj, -1, 'test-q')}
          </div>
          <div class="line-phonetic">Cara baca: ${escapeHtml(q.phonetic)}</div>
          <div class="line-indo">Arti: "${escapeHtml(q.indonesian)}"</div>
        </div>
      </div>

      <div class="speak-practice-panel">
        <div class="speak-btn-row">
          <button type="button" class="btn-mic ${testState.isListening ? 'listening' : ''}" id="test-mic-btn">
            ${testState.isListening ? '⏹️ Mendengarkan...' : '🎤 Mulai Baca Kalimat'}
          </button>
          <button type="button" class="btn-secondary" id="test-toggle-sim">⌨️ Tes Ketik</button>
        </div>

        <div class="sim-box ${testState.showSim ? '' : 'hidden'}" style="justify-content: center;">
          <input type="text" id="test-sim-input" class="text-input" placeholder="Ketik pelafalan yang kamu baca..." />
          <button type="button" class="btn-blue" id="test-sim-submit">Nilai</button>
        </div>

        ${evalObj ? renderEvaluationCardHtml(evalObj, null) : ''}
      </div>
    `;
  }

  const canProceed =
    (q.type === 'blind_listening_choice' && testState.selectedOptionIdx !== null) ||
    (q.type === 'reading_check' && testState.readingEval !== null);

  elTabTest.innerHTML = `
    <div class="test-question-card">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px;">
        <span style="font-weight: 900; color: var(--blue-dark);">${escapeHtml(selectedPack.title)} — Soal ${testState.qIndex + 1} / ${total}</span>
        <button type="button" class="btn-ghost-sm" id="btn-quit-test">✕ Keluar Tes</button>
      </div>
      <div class="progress-track" style="margin-bottom: 18px;">
        <div class="progress-fill" style="width: ${pct}%;"></div>
      </div>

      <h2 class="ex-prompt" style="font-size: 20px;">${escapeHtml(q.prompt)}</h2>
      ${bodyHtml}

      <div style="display: flex; justify-content: flex-end; margin-top: 20px;">
        <button type="button" class="btn-primary" id="btn-test-next" ${canProceed ? '' : 'disabled'}>
          ${testState.qIndex + 1 >= total ? 'Lihat Rapor Hasil' : 'Soal Berikutnya →'}
        </button>
      </div>
    </div>
  `;

  document.getElementById('btn-quit-test')?.addEventListener('click', () => {
    stopAllAudioAndMic();
    testState.active = false;
    testState.finished = false;
    renderTestTab();
  });

  document.getElementById('test-play-normal')?.addEventListener('click', () => {
    speakText(q.english, { rate: 0.95 });
  });
  document.getElementById('test-play-slow')?.addEventListener('click', () => {
    speakText(q.english, { rate: 0.65 });
  });

  elTabTest.querySelectorAll('[data-speak-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakText(btn.dataset.speakWord, { rate: 0.85 });
    });
  });

  elTabTest.querySelectorAll('[data-test-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound('tap');
      testState.selectedOptionIdx = Number(btn.dataset.testOpt);
      renderTestTab();
    });
  });

  document.getElementById('test-mic-btn')?.addEventListener('click', () => {
    if (testState.isListening && activeRecognition) {
      activeRecognition.stop();
      testState.isListening = false;
      renderTestTab();
      return;
    }
    stopSpeaking();
    testState.isListening = true;
    renderTestTab();

    activeRecognition = startListening({
      onResult: (transcript) => {
        testState.isListening = false;
        testState.readingEval = evaluatePronunciation(q.english, transcript);
        playSound(testState.readingEval.overallStatus === 'correct' ? 'correct' : testState.readingEval.overallStatus === 'close' ? 'close' : 'wrong');
        renderTestTab();
      },
      onError: (msg) => {
        testState.isListening = false;
        renderTestTab();
        alert(msg);
      },
      onEnd: () => {
        testState.isListening = false;
        activeRecognition = null;
        renderTestTab();
      }
    });
  });

  document.getElementById('test-toggle-sim')?.addEventListener('click', () => {
    testState.showSim = !testState.showSim;
    renderTestTab();
    if (testState.showSim) document.getElementById('test-sim-input')?.focus();
  });

  document.getElementById('test-sim-submit')?.addEventListener('click', () => {
    const val = document.getElementById('test-sim-input')?.value.trim();
    if (!val) return;
    testState.readingEval = evaluatePronunciation(q.english, val);
    playSound(testState.readingEval.overallStatus === 'correct' ? 'correct' : testState.readingEval.overallStatus === 'close' ? 'close' : 'wrong');
    renderTestTab();
  });

  document.getElementById('btn-test-next')?.addEventListener('click', () => {
    if (q.type === 'blind_listening_choice') {
      const opts = testState.shuffledOptions || q.options;
      const picked = opts[testState.selectedOptionIdx];
      const ok = Boolean(picked && picked.correct);
      testState.answers.push({
        type: 'listening',
        score: ok ? 100 : 0,
        words: []
      });
    } else if (q.type === 'reading_check') {
      testState.answers.push({
        type: 'reading',
        score: testState.readingEval.score,
        words: testState.readingEval.words
      });
    }

    if (testState.qIndex + 1 >= total) {
      testState.active = false;
      testState.finished = true;
      const avg = Math.round(testState.answers.reduce((acc, a) => acc + a.score, 0) / testState.answers.length);
      const grade = avg >= 85 ? 'A' : avg >= 65 ? 'B' : 'C';
      const bonusXp = Math.max(10, Math.round(avg * 0.4));
      progress.xp += bonusXp;
      progress.todayXp += bonusXp;
      testState.bonusXp = bonusXp;
      saveProgress(progress);
      updateStatsUI();
      playSound('complete');

      const weakList = [];
      const seenW = new Set();
      for (const ans of testState.answers) {
        for (const w of ans.words) {
          if ((w.status === 'wrong' || w.status === 'close') && !seenW.has(w.clean || w.display)) {
            seenW.add(w.clean || w.display);
            weakList.push(w.display);
          }
        }
      }
      saveTestAttemptToDb({
        testId: selectedPack.id,
        avgScore: avg,
        grade,
        weakWords: weakList
      })
        .then((res) => {
          if (res?.recentTests) recentTests = res.recentTests;
        })
        .catch(() => {});

      renderTestTab();
    } else {
      testState.qIndex++;
      prepareTestQuestion(selectedPack);
      renderTestTab();
    }
  });
}

function renderTestReport(pack) {
  const avg = Math.round(testState.answers.reduce((acc, a) => acc + a.score, 0) / Math.max(1, testState.answers.length));
  const grade = avg >= 85 ? 'A' : avg >= 65 ? 'B' : 'C';
  const gradeClass = avg >= 85 ? '' : avg >= 65 ? 'close' : 'wrong';

  const weakWords = [];
  const seenWeak = new Set();
  for (const ans of testState.answers) {
    for (const w of ans.words) {
      if ((w.status === 'wrong' || w.status === 'close') && !seenWeak.has(w.clean || w.display)) {
        seenWeak.add(w.clean || w.display);
        weakWords.push(w);
      }
    }
  }

  elTabTest.innerHTML = `
    <div class="test-report-card">
      <div class="grade-circle ${gradeClass}">${grade}</div>
      <h2 style="margin: 0 0 6px; font-weight: 900;">Rapor ${escapeHtml(pack.title)}</h2>
      <p style="margin: 0 0 18px; color: var(--text-muted); font-weight: 700;">
        Skor rata-rata kamu: <strong>${avg}%</strong> • Bonus <strong>+${testState.bonusXp || 15} XP</strong>
      </p>

      <div style="text-align: left; max-width: 540px; margin: 0 auto 18px;">
        <h3 style="margin: 0 0 8px; font-size: 16px;">🎯 Kata yang Perlu Dilatih Lagi:</h3>
        ${
          weakWords.length === 0
            ? '<div style="background: var(--green-soft); padding: 12px; border-radius: 12px; font-weight: 800; color: var(--green-dark);">🎉 Luar biasa! Semua kata terbaca hijau (benar).</div>'
            : `<p style="margin: 0 0 8px; font-size: 13px; color: var(--text-muted);">Ketuk kata kuning/merah di bawah ini untuk mendengar pengucapan yang tepat:</p>
               <div class="weak-words-wrap" style="justify-content: flex-start;">
                 ${weakWords
                   .map(
                     (w) =>
                       `<button type="button" class="word-token status-${w.status}" data-speak-word="${escapeHtml(w.clean || w.display)}">${escapeHtml(w.display)}</button>`
                   )
                   .join('')}
               </div>`
        }
      </div>

      <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
        <button type="button" class="btn-primary" id="btn-retake-test">🔁 Ulangi Tes</button>
        <button type="button" class="btn-secondary" id="btn-back-to-tests">← Pilih Tes Lain</button>
      </div>
    </div>
  `;

  elTabTest.querySelectorAll('[data-speak-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakText(btn.dataset.speakWord, { rate: 0.8 });
    });
  });

  document.getElementById('btn-retake-test')?.addEventListener('click', () => {
    startAssessmentTest(pack.id);
  });

  document.getElementById('btn-back-to-tests')?.addEventListener('click', () => {
    testState.active = false;
    testState.finished = false;
    renderTestTab();
  });
}

/* =========================================================
   BOOT & GLOBAL EVENTS
   ========================================================= */
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    playSound('tap');
    switchTab(btn.dataset.tab);
  });
});

function refillHeartsAction() {
  progress.hearts = progress.maxHearts;
  saveProgress(progress);
  updateStatsUI();
  playSound('correct');
}

document.getElementById('btn-refill-hearts')?.addEventListener('click', refillHeartsAction);
document.getElementById('stat-hearts-pill')?.addEventListener('click', () => {
  if (progress.hearts < progress.maxHearts || confirm('Isi ulang nyawa ke 5?')) {
    refillHeartsAction();
  }
});

document.getElementById('btn-reset-progress')?.addEventListener('click', async () => {
  if (confirm('Reset semua XP dan progres pelajaran ke awal?')) {
    try {
      progress = await resetProgress();
      updateStatsUI();
      renderLearnPath();
    } catch (err) {
      alert(err.message);
    }
  }
});

btnExitLesson.addEventListener('click', closeLessonModal);
btnCheckExercise.onclick = handleCheckOrContinue;
btnSkipExercise.addEventListener('click', () => {
  if (!lessonState) return;
  lessonState.checked = true;
  handleCheckOrContinue();
});

// Preload browser voices if supported
if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
}

/* =========================================================
   6. AUTH GATE (REGISTER & LOGIN PAKAI ID PENGGUNA)
   ========================================================= */
const elAuthScreen = document.getElementById('auth-screen');
const elAppShell = document.getElementById('app');
const elAuthLoading = document.getElementById('auth-loading');
const elAuthFormsWrap = document.getElementById('auth-forms-wrap');
const elAuthError = document.getElementById('auth-error');
const elTabBtnLogin = document.getElementById('tab-btn-login');
const elTabBtnRegister = document.getElementById('tab-btn-register');
const elFormLogin = document.getElementById('form-login');
const elFormRegister = document.getElementById('form-register');
const elUserBadgeName = document.getElementById('user-badge-name');
const elUserBadgeId = document.getElementById('user-badge-id');

document.querySelectorAll('.toggle-pw-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.togglePw);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.classList.toggle('active', isHidden);
    btn.setAttribute('aria-label', isHidden ? 'Sembunyikan password' : 'Tampilkan password');
    btn.querySelector('.icon-eye')?.classList.toggle('hidden', isHidden);
    btn.querySelector('.icon-eye-off')?.classList.toggle('hidden', !isHidden);
  });
});

function showAuthError(msg) {
  if (!msg) {
    elAuthError.classList.add('hidden');
    elAuthError.textContent = '';
    return;
  }
  elAuthError.textContent = msg;
  elAuthError.classList.remove('hidden');
}

function switchAuthTab(mode) {
  showAuthError('');
  const isLogin = mode === 'login';
  elTabBtnLogin.classList.toggle('active', isLogin);
  elTabBtnRegister.classList.toggle('active', !isLogin);
  elFormLogin.classList.toggle('hidden', !isLogin);
  elFormRegister.classList.toggle('hidden', isLogin);
}

function enterAuthenticatedApp(payload) {
  currentUser = payload.user;
  progress = payload.progress || getDefaultProgress();
  recentTests = payload.recentTests || [];

  elUserBadgeName.textContent = currentUser.name;
  elUserBadgeId.textContent = `ID: ${currentUser.userId}`;

  elAuthScreen.classList.add('hidden');
  elAppShell.classList.remove('hidden');

  updateStatsUI();
  switchTab('learn');
}

function showAuthForms() {
  currentUser = null;
  elAppShell.classList.add('hidden');
  elAuthScreen.classList.remove('hidden');
  elAuthLoading.classList.add('hidden');
  elAuthFormsWrap.classList.remove('hidden');
}

elTabBtnLogin.addEventListener('click', () => switchAuthTab('login'));
elTabBtnRegister.addEventListener('click', () => switchAuthTab('register'));

elFormLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  showAuthError('');
  const userId = document.getElementById('login-userid').value.trim();
  const password = document.getElementById('login-password').value;

  if (!isValidUserId(userId)) {
    showAuthError('ID harus 3–24 karakter (huruf, angka, titik, _ atau -, tanpa spasi/@).');
    return;
  }

  const btn = document.getElementById('btn-login-submit');
  btn.disabled = true;
  btn.textContent = 'Memproses...';
  try {
    const data = await apiLogin({ userId, password });
    playSound('correct');
    enterAuthenticatedApp(data);
  } catch (err) {
    showAuthError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk & Mulai Belajar';
  }
});

elFormRegister.addEventListener('submit', async (e) => {
  e.preventDefault();
  showAuthError('');
  const name = document.getElementById('reg-name').value.trim();
  const userId = document.getElementById('reg-userid').value.trim();
  const password = document.getElementById('reg-password').value;
  const confirmPw = document.getElementById('reg-password-confirm').value;

  if (name.length < 2) {
    showAuthError('Nama lengkap minimal 2 karakter.');
    return;
  }
  if (!isValidUserId(userId)) {
    showAuthError('ID harus 3–24 karakter (huruf, angka, titik, _ atau -, tanpa spasi/@), misal Fareldewa34.');
    return;
  }
  if (password.length < 6) {
    showAuthError('Password minimal 6 karakter.');
    return;
  }
  if (password !== confirmPw) {
    showAuthError('Konfirmasi password tidak cocok.');
    return;
  }

  const btn = document.getElementById('btn-register-submit');
  btn.disabled = true;
  btn.textContent = 'Mendaftarkan...';
  try {
    const data = await apiRegister({ name, userId, password });
    playSound('complete');
    enterAuthenticatedApp(data);
  } catch (err) {
    showAuthError(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Daftar & Masuk';
  }
});

async function handleLogout() {
  stopAllAudioAndMic();
  try {
    await apiLogout();
  } catch {
    // ignore
  }
  document.getElementById('login-password').value = '';
  switchAuthTab('login');
  showAuthForms();
}

document.getElementById('btn-logout')?.addEventListener('click', handleLogout);
document.getElementById('btn-logout-mobile')?.addEventListener('click', () => {
  if (confirm(`Keluar dari akun ${currentUser?.userId || ''}?`)) {
    handleLogout();
  }
});

async function bootApp() {
  try {
    const data = await apiMe();
    enterAuthenticatedApp(data);
  } catch {
    showAuthForms();
  }
}

bootApp();
