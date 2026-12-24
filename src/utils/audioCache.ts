const DB_NAME = 'bharat_bhasha_audio_cache_v1';
const STORE_NAME = 'tts_clips';

let currentAudio: HTMLAudioElement | null = null;
let stopRequested = false;

interface CachedClip {
  key: string;
  base64: string;
  mimeType: string;
  createdAt: number;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getCachedClip(key: string): Promise<CachedClip | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as CachedClip) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function setCachedClip(clip: CachedClip): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(clip);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function stopAllAudio(): void {
  stopRequested = true;
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // Ignore
    }
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function speakWithBrowserTts(
  text: string,
  languageCode: string,
  slow = false,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const mappedCode = languageCode === 'sa-IN' ? 'hi-IN' : languageCode || 'bn-IN';
      utter.lang = mappedCode;
      utter.rate = slow ? 0.72 : 0.96;
      const voices = window.speechSynthesis.getVoices();
      const exact = voices.find((v) => v.lang.toLowerCase() === mappedCode.toLowerCase());
      const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(mappedCode.split('-')[0].toLowerCase()));
      if (exact) utter.voice = exact;
      else if (prefix) utter.voice = prefix;
      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);
      window.speechSynthesis.speak(utter);
    } catch {
      resolve(false);
    }
  });
}

function playBase64Audio(base64: string, mimeType: string, slow: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const audio = new Audio(`data:${mimeType};base64,${base64}`);
      audio.playbackRate = slow ? 0.72 : 1.0;
      currentAudio = audio;
      audio.onended = () => {
        if (currentAudio === audio) currentAudio = null;
        resolve(true);
      };
      audio.onerror = () => {
        if (currentAudio === audio) currentAudio = null;
        resolve(false);
      };
      audio.play().catch(() => {
        if (currentAudio === audio) currentAudio = null;
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

export async function playSpeech(options: {
  text: string;
  languageCode: string;
  languageNameBn: string;
  slow?: boolean;
  preferBrowser?: boolean;
}): Promise<{ source: 'cache' | 'gemini' | 'browser' | 'none'; quotaExceeded?: boolean }> {
  const cleanText = options.text.trim();
  if (!cleanText) return { source: 'none' };
  stopRequested = false;

  const cacheKey = `${options.languageCode}::normal::${cleanText}`;

  // Always check IndexedDB cache first
  const cached = await getCachedClip(cacheKey);
  if (stopRequested) return { source: 'none' };
  if (cached?.base64) {
    const ok = await playBase64Audio(cached.base64, cached.mimeType || 'audio/wav', Boolean(options.slow));
    if (ok) return { source: 'cache' };
  }

  if (!options.preferBrowser) {
    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          languageCode: options.languageCode,
          languageNameBn: options.languageNameBn,
          slow: false, // Always fetch & cache normal speed; replay at 0.72x when slow is requested
        }),
      });
      if (stopRequested) return { source: 'none' };
      if (resp.ok) {
        const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const mimeType = data.mimeType || 'audio/wav';
          await setCachedClip({ key: cacheKey, base64: data.audioBase64, mimeType, createdAt: Date.now() });
          const ok = await playBase64Audio(data.audioBase64, mimeType, Boolean(options.slow));
          if (ok) return { source: 'gemini' };
        }
      } else if (resp.status === 429) {
        await speakWithBrowserTts(cleanText, options.languageCode, Boolean(options.slow));
        return { source: 'browser', quotaExceeded: true };
      }
    } catch {
      // Fall through to browser TTS
    }
  }

  if (stopRequested) return { source: 'none' };
  const spoke = await speakWithBrowserTts(cleanText, options.languageCode, Boolean(options.slow));
  return { source: spoke ? 'browser' : 'none' };
}
