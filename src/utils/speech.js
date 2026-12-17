let audioCtx = null;

function getAudioContext() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSound(type) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq, start, duration, gainVal = 0.12, wave = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.02);
  };

  if (type === 'correct') {
    playTone(523.25, 0, 0.14, 0.13, 'triangle'); // C5
    playTone(659.25, 0.09, 0.22, 0.14, 'triangle'); // E5
  } else if (type === 'close') {
    playTone(440, 0, 0.14, 0.11, 'triangle'); // A4
    playTone(523.25, 0.11, 0.18, 0.11, 'triangle'); // C5
  } else if (type === 'wrong') {
    playTone(240, 0, 0.16, 0.12, 'sawtooth');
    playTone(185, 0.12, 0.22, 0.11, 'sawtooth');
  } else if (type === 'complete') {
    playTone(523.25, 0, 0.12, 0.13, 'triangle');
    playTone(659.25, 0.1, 0.12, 0.13, 'triangle');
    playTone(783.99, 0.2, 0.14, 0.14, 'triangle');
    playTone(1046.5, 0.32, 0.32, 0.15, 'triangle');
  } else if (type === 'tap') {
    playTone(620, 0, 0.05, 0.05, 'sine');
  }
}

let activeTimers = [];

export function stopSpeaking() {
  activeTimers.forEach((t) => clearTimeout(t));
  activeTimers = [];
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function pickEnglishVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const preferred = [
    (v) => v.lang === 'en-US' && /natural|google|aria|jenny|guy|samantha/i.test(v.name),
    (v) => v.lang === 'en-US',
    (v) => v.lang.startsWith('en-')
  ];

  for (const matcher of preferred) {
    const found = voices.find(matcher);
    if (found) return found;
  }
  return null;
}

/**
 * Speaks an English sentence using Web Speech Synthesis.
 * Emits word indices for synchronized text highlighting.
 */
export function speakText(text, { rate = 0.95, onWordIndex, onStart, onEnd } = {}) {
  stopSpeaking();

  if (!('speechSynthesis' in window)) {
    if (onStart) onStart();
    if (onEnd) onEnd();
    return false;
  }

  const words = text.replace(/-/g, ' ').trim().split(/\s+/).filter(Boolean);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  utterance.pitch = 1.0;

  const voice = pickEnglishVoice();
  if (voice) utterance.voice = voice;

  let boundaryFired = false;
  let fallbackTimersStarted = false;

  // Map char offsets to word indices
  const charStarts = [];
  let cursor = 0;
  for (let i = 0; i < words.length; i++) {
    const idx = text.indexOf(words[i], cursor);
    charStarts.push(idx >= 0 ? idx : cursor);
    cursor = (idx >= 0 ? idx : cursor) + words[i].length;
  }

  const clearFallback = () => {
    activeTimers.forEach((t) => clearTimeout(t));
    activeTimers = [];
  };

  utterance.onstart = () => {
    if (onStart) onStart();
    if (onWordIndex && words.length > 0 && !fallbackTimersStarted) {
      fallbackTimersStarted = true;
      // Fallback progressive word highlight in case voice omits boundary events
      const msPerChar = rate < 0.8 ? 105 : 68;
      let elapsed = 80;
      words.forEach((w, idx) => {
        const timer = setTimeout(() => {
          if (!boundaryFired && onWordIndex) {
            onWordIndex(idx);
          }
        }, elapsed);
        activeTimers.push(timer);
        elapsed += Math.max(210, w.length * msPerChar + 75);
      });
    }
  };

  utterance.onboundary = (event) => {
    if (event.name === 'word' || typeof event.charIndex === 'number') {
      boundaryFired = true;
      clearFallback();
      let matchedIdx = 0;
      for (let i = 0; i < charStarts.length; i++) {
        if (event.charIndex >= charStarts[i] - 1) {
          matchedIdx = i;
        }
      }
      if (onWordIndex) onWordIndex(matchedIdx);
    }
  };

  utterance.onend = () => {
    clearFallback();
    if (onWordIndex) onWordIndex(-1);
    if (onEnd) onEnd();
  };

  utterance.onerror = () => {
    clearFallback();
    if (onWordIndex) onWordIndex(-1);
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startListening({ onInterim, onResult, onError, onEnd } = {}) {
  if (!window.isSecureContext) {
    if (onError) {
      onError(
        'Mikrofon di HP/perangkat lain membutuhkan HTTPS (atau localhost). Saat membuka lewat HTTP Wi-Fi lokal, kamu tetap bisa memakai audio Listening & tombol "Tes Ketik" — atau deploy ke HTTPS gratis (Netlify/Vercel) agar mikrofon aktif di semua device.'
      );
    }
    return null;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if (onError) {
      onError(
        'Browser ini belum mendukung pengenalan suara langsung. Gunakan Chrome/Edge, atau pakai tombol "Simulasi Baca" untuk mencoba penilaian warna!'
      );
    }
    return null;
  }

  const recognition = new SR();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

  let finished = false;
  let bestTranscript = '';

  recognition.onresult = (event) => {
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        finalText += res[0].transcript + ' ';
      } else {
        interim += res[0].transcript + ' ';
      }
    }
    const combined = (finalText || interim).trim();
    if (combined) bestTranscript = combined;

    if (finalText.trim()) {
      finished = true;
      if (onResult) onResult(finalText.trim());
    } else if (interim.trim() && onInterim) {
      onInterim(interim.trim());
    }
  };

  recognition.onerror = (event) => {
    let msg = 'Gagal merekam suara. Coba lagi ya!';
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      msg = 'Izin mikrofon ditolak. Aktifkan izin mikrofon di ikon gembok browser (atau gunakan mode Simulasi Baca).';
    } else if (event.error === 'no-speech') {
      msg = 'Suara tidak terdengar. Dekatkan mikrofon lalu ucapkan kalimatnya.';
    } else if (event.error === 'network') {
      msg = 'Koneksi internet diperlukan untuk pengenalan suara browser. Kamu tetap bisa pakai mode Simulasi Baca.';
    } else if (event.error === 'aborted') {
      return;
    }
    if (onError) onError(msg);
  };

  recognition.onend = () => {
    if (!finished && bestTranscript) {
      if (onResult) onResult(bestTranscript);
    }
    if (onEnd) onEnd();
  };

  try {
    recognition.start();
  } catch {
    if (onError) onError('Mikrofon sedang sibuk. Coba klik lagi.');
  }

  return recognition;
}
