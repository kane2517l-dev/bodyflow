let cachedVoices: SpeechSynthesisVoice[] = [];
// Keep strong reference to active utterance to prevent Chromium GC bug
let activeUtterance: SpeechSynthesisUtterance | null = null;
let voicesSubscribed = false;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      cachedVoices = voices;
    }
    return cachedVoices;
  } catch {
    return [];
  }
}

export function warmUpSpeech(): void {
  if (!isSpeechSupported()) return;
  loadVoices();

  if (voicesSubscribed) return;
  voicesSubscribed = true;

  try {
    const prevHandler = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = (event) => {
      loadVoices();
      if (typeof prevHandler === 'function') {
        prevHandler.call(window.speechSynthesis, event);
      }
    };
  } catch {
    // Ignore onvoiceschanged assignment issues in restricted browsers
  }
}

const PREFERRED_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'online',
  'google',
  'svetlana',
  'dmitry',
  'milena',
  'yuri',
] as const;

function pickRussianVoice(): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (voices.length === 0) return null;

  const ruVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().includes('ru')
  );
  if (ruVoices.length === 0) return null;

  for (const keyword of PREFERRED_VOICE_KEYWORDS) {
    const match = ruVoices.find((voice) =>
      voice.name.toLowerCase().includes(keyword)
    );
    if (match) return match;
  }

  return ruVoices[0] ?? null;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  activeUtterance = null;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors in restricted environments
  }
}

export function speakRussian(
  text: string,
  options?: { rate?: number; pitch?: number }
): void {
  if (!isSpeechSupported()) return;
  const trimmed = text.trim();
  if (!trimmed) return;

  warmUpSpeech();

  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (synth.paused) {
      synth.resume();
    }

    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'ru-RU';
    utterance.rate = options?.rate ?? 0.95;
    utterance.pitch = options?.pitch ?? 1.0;
    utterance.volume = 1.0;

    const russianVoice = pickRussianVoice();
    if (russianVoice) {
      utterance.voice = russianVoice;
    }

    utterance.onend = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
    };
    utterance.onerror = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
    };

    activeUtterance = utterance;
    synth.speak(utterance);
  } catch {
    // Ignore speech synthesis failures on restricted devices
  }
}
