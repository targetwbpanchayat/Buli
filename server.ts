import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, type WebSocket } from 'ws';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Models
const TEXT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_TEXT_MODEL = 'gemini-helium';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const PRIMARY_LIVE_MODEL = 'gemini-3.8-live';
const FALLBACK_LIVE_MODEL = 'gemini-4-live';

// Module-scope Gemini clients
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Pure Bengali Pronunciation rule appended to all text/lesson/tutor system instructions
const PURE_BN_PRON_RULE = `বাংলা লিপি শুদ্ধতা (অত্যন্ত জরুরি): pronunciationBn / replyPronunciationBn / correctPronunciationBn / targetPronunciationBn ফিল্ডে কেবল বিশুদ্ধ বাংলা ইউনিকোড (U+0980–U+09FF) ব্যবহার করুন—কখনোই দেবনাগরী চিহ্ন (ं, ः, ि, ी, ्, ा ইত্যাদি) বা কোনো অসম্পূর্ণ মাত্রা মেশাবেন না। যেমন: "मम" → "মম" (মাম নয়), "किम्" → "কিম্" (কীং নয়), "सुदीपः" → "সুদীপঃ" (সুদীপরঃ নয়)।`;

// Bengali Unicode sanitization (mirrors src/utils/bengali.ts)
const DEV_TO_BN: Record<string, string> = {
  '\u0901': '\u0981', '\u0902': '\u0982', '\u0903': '\u0983',
  '\u0905': '\u0985', '\u0906': '\u0986', '\u0907': '\u0987', '\u0908': '\u0988',
  '\u0909': '\u0989', '\u090A': '\u098A', '\u090B': '\u098B', '\u090C': '\u098C',
  '\u090F': '\u098F', '\u0910': '\u0990', '\u0913': '\u0993', '\u0914': '\u0994',
  '\u0915': '\u0995', '\u0916': '\u0996', '\u0917': '\u0997', '\u0918': '\u0998',
  '\u0919': '\u0999', '\u091A': '\u099A', '\u091B': '\u099B', '\u091C': '\u099C',
  '\u091D': '\u099D', '\u091E': '\u099E', '\u091F': '\u099F', '\u0920': '\u09A0',
  '\u0921': '\u09A1', '\u0922': '\u09A2', '\u0923': '\u09A3', '\u0924': '\u09A4',
  '\u0925': '\u09A5', '\u0926': '\u09A6', '\u0927': '\u09A7', '\u0928': '\u09A8',
  '\u092A': '\u09AA', '\u092B': '\u09AB', '\u092C': '\u09AC', '\u092D': '\u09AD',
  '\u092E': '\u09AE', '\u092F': '\u09AF', '\u0930': '\u09B0', '\u0932': '\u09B2',
  '\u0935': '\u09AC', '\u0936': '\u09B6', '\u0937': '\u09B7', '\u0938': '\u09B8',
  '\u0939': '\u09B9', '\u093C': '\u09BC', '\u093D': '\u09BD',
  '\u093E': '\u09BE', '\u093F': '\u09BF', '\u0940': '\u09C0', '\u0941': '\u09C1',
  '\u0942': '\u09C2', '\u0943': '\u09C3', '\u0947': '\u09C7', '\u0948': '\u09C8',
  '\u094B': '\u09CB', '\u094C': '\u09CC', '\u094D': '\u09CD',
  '\u0958': '\u0995\u09BC', '\u0959': '\u0996\u09BC', '\u095A': '\u0997\u09BC',
  '\u095B': '\u099C\u09BC', '\u095C': '\u09DC', '\u095D': '\u09DD',
  '\u095E': '\u09AB\u09BC', '\u095F': '\u09DF', '\u0960': '\u09E0', '\u0961': '\u09E1',
  '\u0966': '\u09E6', '\u0967': '\u09E7', '\u0968': '\u09E8', '\u0969': '\u09E9',
  '\u096A': '\u09EA', '\u096B': '\u09EB', '\u096C': '\u09EC', '\u096D': '\u09ED',
  '\u096E': '\u09EE', '\u096F': '\u09EF',
};
const BN_COMB = '[\u0981-\u0983\u09BC\u09BE-\u09CC\u09CD\u09D7]';
const DEV_COMB = '[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0963]';

function sanitizeBnPron(text: unknown): string {
  if (typeof text !== 'string') return '';
  let out = text.normalize('NFC').replace(/[\u25CC\u200B\uFEFF]/g, '');
  out = out.replace(/[\u0900-\u0963\u0966-\u097F]/g, (ch) => DEV_TO_BN[ch] ?? '');
  out = out.replace(new RegExp(`(^|[\\s.,!?;:"'()\\[\\]{}\\-–—।])${BN_COMB}+`, 'g'), '$1');
  out = out.replace(/\u09CD([\u09BE-\u09CC])/g, '$1');
  out = out.replace(/\u09CD{2,}/g, '\u09CD');
  out = out.replace(/([\u09BE-\u09CC])\1+/g, '$1');
  out = out.replace(/\u0982{2,}/g, '\u0982');
  out = out.replace(/\u0983{2,}/g, '\u0983');
  return out.replace(/\s{2,}/g, ' ').trim();
}

function sanitizeBnText(text: unknown): string {
  if (typeof text !== 'string') return '';
  let out = text.normalize('NFC').replace(/[\u25CC\u200B\uFEFF]/g, '');
  out = out.replace(
    new RegExp(`([\u0985-\u09B9\u09CE\u09DC-\u09DF])(${DEV_COMB}+)`, 'g'),
    (_m, base: string, marks: string) =>
      base + Array.from(marks).map((c) => DEV_TO_BN[c] ?? '').join(''),
  );
  out = out.replace(new RegExp(`([\u0904-\u0939\u0958-\u0961])(${BN_COMB}+)`, 'g'), '$1');
  out = out.replace(
    new RegExp(`(^|[\\s.,!?;:"'()\\[\\]{}\\-–—।])(?:${BN_COMB}|${DEV_COMB})+`, 'g'),
    '$1',
  );
  out = out.replace(/\u09CD([\u09BE-\u09CC])/g, '$1');
  out = out.replace(/\u09CD{2,}/g, '\u09CD');
  return out;
}

function classifyGeminiError(err: unknown): { status: number; code: string; messageBn: string } {
  const msg = String((err as { message?: string })?.message || err || '').toLowerCase();
  const statusHint = (err as { status?: number })?.status;
  if (
    statusHint === 429 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      messageBn:
        'ফ্রি-টিয়ার এআই ব্যবহারের সীমা পূর্ণ হয়েছে। এখন ব্রাউজারের নিজস্ব ভয়েস (Web Speech API) এবং লিখিত অনুশীলন মোড চালু করা হয়েছে।',
    };
  }
  if (
    statusHint === 401 ||
    statusHint === 403 ||
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied') ||
    msg.includes('api key')
  ) {
    return {
      status: 403,
      code: 'MISSING_KEY',
      messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
    };
  }
  if (statusHint === 404 || msg.includes('404') || msg.includes('not_found')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      messageBn: 'নির্বাচিত মডেলটি বর্তমানে উপলব্ধ নয়। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
    };
  }
  return {
    status: 503,
    code: 'API_ERROR',
    messageBn: 'এআই সার্ভারের সাথে সংযোগে সাময়িক সমস্যা হয়েছে। ব্রাউজার ভয়েস বা লিখিত অনুশীলন ব্যবহার করুন।',
  };
}

function parseJsonSafe<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/) || trimmed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (!match) return null;
    try {
      return JSON.parse(match[1]) as T;
    } catch {
      return null;
    }
  }
}

async function callTextWithFallback(params: {
  input: unknown;
  systemInstruction: string;
  schema?: Record<string, unknown>;
}): Promise<string> {
  const run = async (model: string) => {
    const interaction = await ai.interactions.create({
      model,
      input: params.input as Parameters<typeof ai.interactions.create>[0]['input'],
      system_instruction: params.systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      ...(params.schema
        ? {
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema: params.schema,
            },
          }
        : {}),
    });
    return interaction.output_text || '';
  };

  try {
    return await run(TEXT_MODEL);
  } catch (err) {
    const info = classifyGeminiError(err);
    if (info.code === 'QUOTA_EXCEEDED' || info.code === 'MISSING_KEY') {
      throw err;
    }
    return await run(FALLBACK_TEXT_MODEL);
  }
}

function buildLiveSystemInstruction(ctx: {
  languageNameBn: string;
  nativeName: string;
  englishName: string;
  topicTitleBn?: string;
  expectedWords?: string[];
  targetPhrase?: string;
  step?: string;
  scenarioId?: string;
  slowMode?: boolean;
}): string {
  const words = Array.isArray(ctx.expectedWords) ? ctx.expectedWords.slice(0, 12).join(', ') : '';
  const scenarioMap: Record<string, string> = {
    introductions: 'পরিচিতি ও কুশল বিনিময়',
    market: 'বাজারে কেনাকাটা ও দামদর',
    travel: 'ভ্রমণ, স্টেশন ও পথনির্দেশ',
    doctor: 'ডাক্তার ও স্বাস্থ্য পরামর্শ',
  };
  const stepText =
    ctx.step === 'listen'
      ? 'ধাপ: শুনুন — শিক্ষার্থীকে একটি সহজ বাক্য শোনান ও বাংলায় অর্থ বলুন।'
      : ctx.step === 'repeat'
        ? 'ধাপ: বলুন — শিক্ষার্থীকে ছোট একটি বাক্য অনুকরণ করে বলতে উৎসাহ দিন।'
        : ctx.step === 'roleplay'
          ? `ধাপ: রোল-প্লে (${scenarioMap[ctx.scenarioId || 'introductions'] || 'কথোপকথন'}) — স্বাভাবিক বাস্তব সংলাপ চালিয়ে যান।`
          : 'ধাপ: প্রশ্নোত্তর — শিক্ষার্থীকে সহজ প্রশ্ন করুন ও তার উত্তর শুনে বাংলায় ফিডব্যাক দিন।';

  return [
    'আপনি "বুলি" (Buli) অ্যাপের বাংলাভাষী ধৈর্যশীল ভাষা শিক্ষক।',
    `লক্ষ্য ভাষা: ${ctx.languageNameBn} (${ctx.nativeName} / ${ctx.englishName})।`,
    ctx.topicTitleBn ? `বর্তমান পাঠের বিষয়: ${ctx.topicTitleBn}।` : '',
    words ? `প্রত্যাশিত শব্দ: ${words}।` : '',
    ctx.targetPhrase ? `লক্ষ্য বাক্য: ${ctx.targetPhrase}।` : '',
    stepText,
    'শিক্ষার্থী বাংলা ও লক্ষ্য ভাষা মিশিয়ে (code-mixing) কথা বললে স্বাভাবিকভাবে গ্রহণ করুন।',
    'অস্পষ্ট অডিও হলে কখনোই অনুমান করবেন না; স্পষ্টভাবে বলুন: "দুঃখিত, স্পষ্ট বুঝতে পারিনি—দয়া করে আরেকবার বলবেন?"',
    'ভুল হলে প্রথমে শিক্ষার্থী যা বলেছেন তা বিনয়ীভাবে উল্লেখ করুন, তারপর সঠিক বাক্য এবং ১ লাইনে বাংলায় কারণ বলুন।',
    ctx.slowMode
      ? 'খুব ধীরে, স্পষ্ট উচ্চারণে, প্রতিটি শব্দের মাঝে সামান্য বিরতি দিয়ে বলুন।'
      : 'স্বাভাবিক মানুষের মতো উষ্ণ ও ধীরস্থির গতিতে কথা বলুন।',
    'প্রতিটি উত্তর সংক্ষিপ্ত রাখুন (সর্বোচ্চ ২–৩টি বাক্য)।',
    PURE_BN_PRON_RULE,
  ]
    .filter(Boolean)
    .join('\n');
}

// --- In-memory bounded caches ---
const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
const lessonCache = new Map<string, unknown>();

// --- Custom Account Store (.data/accounts.json) ---
interface StoredAccount {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: 'user' | 'admin';
  passwordHash: string; // `${saltHex}:${scryptHex}`
  defaultLanguageId: string;
  active: boolean;
  createdAt: number;
  progress: Record<string, unknown>;
}

interface AccountStore {
  accounts: StoredAccount[];
}

const DATA_DIR = path.resolve(__dirname, '.data');
const ACCOUNTS_FILE = path.resolve(DATA_DIR, 'accounts.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function readAccountStore(): AccountStore {
  try {
    ensureDataDir();
    if (!fs.existsSync(ACCOUNTS_FILE)) return { accounts: [] };
    const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AccountStore;
    return { accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [] };
  } catch {
    return { accounts: [] };
  }
}

function writeAccountStore(store: AccountStore): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `accounts.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, ACCOUNTS_FILE);
  try {
    fs.chmodSync(ACCOUNTS_FILE, 0o600);
  } catch {
    // Ignore chmod error on unsupported filesystems
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sha256Equal(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_USERNAME?.trim() && process.env.ADMIN_PASSWORD?.trim());
}

interface SessionPayload {
  sub: string;
  username: string;
  role: 'user' | 'admin';
  displayName: string;
  exp: number;
}

function signToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = { ...payload, exp: Date.now() + TOKEN_TTL_MS };
  const data = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  sessionUser?: SessionPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'লগইন করা হয়নি।' });
    return;
  }
  const payload = verifyToken(authHeader.slice(7).trim());
  if (!payload) {
    res.status(401).json({ error: 'সেশনের মেয়াদ শেষ হয়েছে। আবার লগইন করুন।' });
    return;
  }
  req.sessionUser = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.sessionUser?.role !== 'admin') {
      res.status(403).json({ error: 'এই কাজের জন্য অ্যাডমিন অনুমতি প্রয়োজন।' });
      return;
    }
    next();
  });
}

function sanitizeProgressInput(raw: unknown): Record<string, unknown> {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const clamp = (v: unknown, min: number, max: number, fb: number) => {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : fb;
    return Math.min(max, Math.max(min, n));
  };
  return {
    xp: clamp(src.xp, 0, 10000000, 0),
    streak: clamp(src.streak, 0, 100000, 0),
    longestStreak: clamp(src.longestStreak, 0, 100000, 0),
    lastActiveDate: typeof src.lastActiveDate === 'string' ? src.lastActiveDate.slice(0, 16) : null,
    dailyGoalXp: clamp(src.dailyGoalXp, 10, 2000, 50),
    todayXp: clamp(src.todayXp, 0, 100000, 0),
    voiceSessionsCount: clamp(src.voiceSessionsCount, 0, 1000000, 0),
    completedLessonIds: Array.isArray(src.completedLessonIds) ? src.completedLessonIds.slice(0, 450) : [],
    completedQuizIds: Array.isArray(src.completedQuizIds) ? src.completedQuizIds.slice(0, 1200) : [],
    cards: src.cards && typeof src.cards === 'object' ? src.cards : {},
    mistakes: Array.isArray(src.mistakes) ? src.mistakes.slice(0, 80) : [],
    testHistory: Array.isArray(src.testHistory) ? src.testHistory.slice(0, 120) : [],
    dailyLogs: src.dailyLogs && typeof src.dailyLogs === 'object' ? src.dailyLogs : {},
    unlockedTrophies: src.unlockedTrophies && typeof src.unlockedTrophies === 'object' ? src.unlockedTrophies : {},
    claimedGiftDates: Array.isArray(src.claimedGiftDates) ? src.claimedGiftDates.slice(0, 365) : [],
    lastLocation: src.lastLocation && typeof src.lastLocation === 'object' ? src.lastLocation : undefined,
  };
}

function publicAccount(acc: StoredAccount) {
  const prog = (acc.progress || {}) as Record<string, unknown>;
  return {
    id: acc.id,
    username: acc.username,
    displayName: acc.displayName,
    email: acc.email || '',
    role: acc.role,
    defaultLanguageId: acc.defaultLanguageId || 'hindi',
    active: acc.active,
    createdAt: acc.createdAt,
    xp: typeof prog.xp === 'number' ? prog.xp : 0,
    streak: typeof prog.streak === 'number' ? prog.streak : 0,
    lessonsCount: Array.isArray(prog.completedLessonIds) ? prog.completedLessonIds.length : 0,
    trophyCount: prog.unlockedTrophies && typeof prog.unlockedTrophies === 'object' ? Object.keys(prog.unlockedTrophies).length : 0,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: hasGeminiKey,
      models: {
        live: PRIMARY_LIVE_MODEL,
        tts: TTS_MODEL,
        text: TEXT_MODEL,
      },
    });
  });

  // TTS endpoint (cached WAV base64)
  app.post('/api/tts', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1200) : '';
    const languageCode = typeof req.body?.languageCode === 'string' ? req.body.languageCode : 'hi-IN';
    const languageNameBn = typeof req.body?.languageNameBn === 'string' ? req.body.languageNameBn : 'হিন্দি';
    if (!text) {
      res.status(400).json({ error: 'পাঠ্য খালি রাখা যাবে না।' });
      return;
    }
    const cacheKey = `${languageCode}::normal::${text}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }
    if (!hasGeminiKey) {
      res.status(403).json({
        code: 'MISSING_KEY',
        messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
      });
      return;
    }

    try {
      const speechLang = languageCode === 'sa-IN' ? 'hi-IN' : languageCode;
      const interaction = await audioAi.interactions.create({
        model: TTS_MODEL,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: `Clear, warm, natural ${languageNameBn} language teacher voice.`,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: speechLang, voice: 'Kore' }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(503).json({ code: 'EMPTY_AUDIO', messageBn: 'অডিও তৈরি করা যায়নি।' });
        return;
      }

      const payload = { audioBase64: audio.data, mimeType: audio.mime_type || 'audio/wav' };
      if (ttsCache.size >= 300) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, payload);
      res.json(payload);
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json(info);
    }
  });

  // Generate Lesson
  app.post('/api/lesson/generate', async (req, res) => {
    const languageId = String(req.body?.languageId || 'hindi');
    const languageNameBn = String(req.body?.languageNameBn || 'হিন্দি');
    const nativeName = String(req.body?.nativeName || 'हिन्दी');
    const englishName = String(req.body?.englishName || 'Hindi');
    const tab = req.body?.tab === 'phrases' ? 'phrases' : 'grammar';
    const topicId = String(req.body?.topicId || 'sounds');
    const topicTitleBn = String(req.body?.topicTitleBn || 'ধ্বনি ও উচ্চারণ');
    const topicSubtitleBn = String(req.body?.topicSubtitleBn || '');
    const order = Number(req.body?.order) || 1;
    const verified = Boolean(req.body?.verified);
    const forceRefresh = Boolean(req.body?.forceRefresh);

    const cacheKey = `${languageId}::${tab}::${topicId}`;
    if (!forceRefresh && lessonCache.has(cacheKey)) {
      res.json(lessonCache.get(cacheKey));
      return;
    }

    if (!hasGeminiKey) {
      res.status(403).json({
        code: 'MISSING_KEY',
        messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
      });
      return;
    }

    const systemInstruction = [
      'আপনি "বুলি" (Buli) অ্যাপের একজন দক্ষ বাংলাভাষী ভাষা শিক্ষক।',
      `লক্ষ্য ভাষা: ${languageNameBn} (${nativeName} / ${englishName})।`,
      `যদি লক্ষ্য ভাষাটি কম-রিসোর্স জনজাতি ভাষা হয় এবং আপনি নিশ্চিত না হন, তবে কখনোই বানিয়ে শব্দ লিখবেন না; verified: false দিন।`,
      'সব ব্যাখ্যা ও অর্থ স্পষ্ট ও সহজ বাংলায় দিন।',
      'ঠিক ১০টি বিষয়ভিত্তিক উদাহরণ, ৩–৪ লাইনের বাস্তব কথোপকথন এবং ৫টি পরীক্ষা (multiple_choice, matching, fill_blank, listening, speaking) দিন।',
      PURE_BN_PRON_RULE,
    ].join('\n');

    const schema = {
      type: 'object',
      properties: {
        lesson: {
          type: 'object',
          properties: {
            titleBn: { type: 'string' },
            subtitleBn: { type: 'string' },
            teacherExplanationBn: { type: 'string' },
            examples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  nativeText: { type: 'string' },
                  pronunciationBn: { type: 'string' },
                  meaningBn: { type: 'string' },
                  noteBn: { type: 'string' },
                },
                required: ['id', 'nativeText', 'pronunciationBn', 'meaningBn'],
              },
            },
            dialogue: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  speaker: { type: 'string' },
                  speakerLabelBn: { type: 'string' },
                  nativeText: { type: 'string' },
                  pronunciationBn: { type: 'string' },
                  meaningBn: { type: 'string' },
                },
                required: ['id', 'speaker', 'speakerLabelBn', 'nativeText', 'pronunciationBn', 'meaningBn'],
              },
            },
            recapBn: { type: 'string' },
            verified: { type: 'boolean' },
            noticeBn: { type: 'string' },
          },
          required: ['titleBn', 'subtitleBn', 'teacherExplanationBn', 'examples', 'dialogue', 'recapBn', 'verified'],
        },
        tests: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              type: { type: 'string' },
              promptBn: { type: 'string' },
              nativePrompt: { type: 'string' },
              pronunciationBn: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correctAnswer: { type: 'string' },
              matchingPairs: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    nativeText: { type: 'string' },
                    pronunciationBn: { type: 'string' },
                    meaningBn: { type: 'string' },
                  },
                  required: ['id', 'nativeText', 'pronunciationBn', 'meaningBn'],
                },
              },
              fillSentenceBefore: { type: 'string' },
              fillSentenceAfter: { type: 'string' },
              targetNative: { type: 'string' },
              explanationBn: { type: 'string' },
            },
            required: ['id', 'type', 'promptBn', 'explanationBn'],
          },
        },
      },
      required: ['lesson', 'tests'],
    };

    try {
      const prompt = `বিষয়: ${topicTitleBn} (${topicSubtitleBn})। ধরন: ${tab === 'grammar' ? 'ব্যাকরণ' : 'প্রচলিত কথা'}। ক্রম: ${order}।`;
      const raw = await callTextWithFallback({ input: prompt, systemInstruction, schema });
      const parsed = parseJsonSafe<{ lesson: Record<string, unknown>; tests: Array<Record<string, unknown>> }>(raw);
      if (!parsed || !parsed.lesson) {
        res.status(503).json({ code: 'INVALID_JSON', messageBn: 'পাঠের কাঠামো তৈরি করা যায়নি।' });
        return;
      }

      const rawExamples = Array.isArray(parsed.lesson.examples) ? parsed.lesson.examples : [];
      const rawDialogue = Array.isArray(parsed.lesson.dialogue) ? parsed.lesson.dialogue : [];
      const result = {
        lesson: {
          id: `${languageId}_${tab}_${topicId}`,
          languageId,
          tab,
          topicId,
          order,
          titleBn: sanitizeBnText(parsed.lesson.titleBn) || topicTitleBn,
          subtitleBn: sanitizeBnText(parsed.lesson.subtitleBn) || topicSubtitleBn,
          teacherExplanationBn: sanitizeBnText(parsed.lesson.teacherExplanationBn),
          examples: rawExamples.slice(0, 15).map((ex: Record<string, unknown>, idx: number) => ({
            id: String(ex.id || `ex_${idx + 1}`),
            nativeText: String(ex.nativeText || ''),
            pronunciationBn: sanitizeBnPron(ex.pronunciationBn),
            meaningBn: sanitizeBnText(ex.meaningBn),
            noteBn: ex.noteBn ? sanitizeBnText(ex.noteBn) : undefined,
          })),
          dialogue: rawDialogue.slice(0, 6).map((d: Record<string, unknown>, idx: number) => ({
            id: String(d.id || `dlg_${idx + 1}`),
            speaker: d.speaker === 'learner' ? 'learner' : 'teacher',
            speakerLabelBn: sanitizeBnText(d.speakerLabelBn) || (d.speaker === 'learner' ? 'শিক্ষার্থী' : 'শিক্ষক'),
            nativeText: String(d.nativeText || ''),
            pronunciationBn: sanitizeBnPron(d.pronunciationBn),
            meaningBn: sanitizeBnText(d.meaningBn),
          })),
          recapBn: sanitizeBnText(parsed.lesson.recapBn),
          verified: verified ? Boolean(parsed.lesson.verified ?? true) : false,
          noticeBn: parsed.lesson.noticeBn ? sanitizeBnText(parsed.lesson.noticeBn) : undefined,
          generated: true,
        },
        tests: (Array.isArray(parsed.tests) ? parsed.tests : []).slice(0, 5).map((t, idx) => ({
          ...t,
          id: String(t.id || `q_${idx + 1}`),
          promptBn: sanitizeBnText(t.promptBn),
          pronunciationBn: t.pronunciationBn ? sanitizeBnPron(t.pronunciationBn) : undefined,
          explanationBn: sanitizeBnText(t.explanationBn),
        })),
      };

      lessonCache.set(cacheKey, result);
      res.json(result);
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json(info);
    }
  });

  // More examples (+10 batch generator)
  app.post('/api/lesson/more-examples', async (req, res) => {
    const languageNameBn = String(req.body?.languageNameBn || 'হিন্দি');
    const nativeName = String(req.body?.nativeName || 'हिन्दी');
    const englishName = String(req.body?.englishName || 'Hindi');
    const topicTitleBn = String(req.body?.topicTitleBn || '');
    const count = Math.min(15, Math.max(5, Number(req.body?.count) || 10));
    const existingNativeTexts: string[] = Array.isArray(req.body?.existingNativeTexts)
      ? req.body.existingNativeTexts.slice(-80).map(String)
      : [];

    if (!hasGeminiKey) {
      res.status(403).json({
        code: 'MISSING_KEY',
        messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
      });
      return;
    }

    const systemInstruction = [
      'আপনি "বুলি" (Buli) অ্যাপের বাংলাভাষী ভাষা শিক্ষক।',
      `লক্ষ্য ভাষা: ${languageNameBn} (${nativeName} / ${englishName})।`,
      `বিষয় "${topicTitleBn}" সম্পর্কিত ঠিক ${count}টি সম্পূর্ণ নতুন ও অনন্য উদাহরণ দিন।`,
      'নিচে দেওয়া আগের উদাহরণগুলো কখনোই পুনরাবৃত্তি করবেন না।',
      'সাথে ২টি নতুন কথোপকথন লাইন এবং ২টি নতুন পরীক্ষার প্রশ্ন (multiple_choice বা fill_blank) দিন।',
      PURE_BN_PRON_RULE,
    ].join('\n');

    const schema = {
      type: 'object',
      properties: {
        verified: { type: 'boolean' },
        examples: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              nativeText: { type: 'string' },
              pronunciationBn: { type: 'string' },
              meaningBn: { type: 'string' },
              noteBn: { type: 'string' },
            },
            required: ['id', 'nativeText', 'pronunciationBn', 'meaningBn'],
          },
        },
        dialogueAdditions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              speaker: { type: 'string' },
              speakerLabelBn: { type: 'string' },
              nativeText: { type: 'string' },
              pronunciationBn: { type: 'string' },
              meaningBn: { type: 'string' },
            },
            required: ['id', 'speaker', 'speakerLabelBn', 'nativeText', 'pronunciationBn', 'meaningBn'],
          },
        },
        newTests: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              type: { type: 'string' },
              promptBn: { type: 'string' },
              nativePrompt: { type: 'string' },
              pronunciationBn: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correctAnswer: { type: 'string' },
              explanationBn: { type: 'string' },
            },
            required: ['id', 'type', 'promptBn', 'explanationBn'],
          },
        },
      },
      required: ['verified', 'examples', 'dialogueAdditions', 'newTests'],
    };

    try {
      const prompt = `বিষয়: ${topicTitleBn}। এড়িয়ে চলুন (আগের উদাহরণ): ${JSON.stringify(existingNativeTexts)}`;
      const raw = await callTextWithFallback({ input: prompt, systemInstruction, schema });
      const parsed = parseJsonSafe<Record<string, unknown>>(raw);
      if (!parsed) {
        res.status(503).json({ code: 'INVALID_JSON', messageBn: 'নতুন উদাহরণ তৈরি করা যায়নি।' });
        return;
      }

      const existingSet = new Set(existingNativeTexts.map((t) => t.trim().toLowerCase()));
      const ts = Date.now();
      const rawExamples = Array.isArray(parsed.examples) ? parsed.examples : [];
      const uniqueExamples = rawExamples
        .filter((ex: Record<string, unknown>) => {
          const nt = String(ex.nativeText || '').trim().toLowerCase();
          if (!nt || existingSet.has(nt)) return false;
          existingSet.add(nt);
          return true;
        })
        .slice(0, count)
        .map((ex: Record<string, unknown>, idx: number) => ({
          id: `more_${ts}_${idx}`,
          nativeText: String(ex.nativeText || ''),
          pronunciationBn: sanitizeBnPron(ex.pronunciationBn),
          meaningBn: sanitizeBnText(ex.meaningBn),
          noteBn: ex.noteBn ? sanitizeBnText(ex.noteBn) : undefined,
        }));

      const dialogueAdditions = (Array.isArray(parsed.dialogueAdditions) ? parsed.dialogueAdditions : [])
        .slice(0, 2)
        .map((d: Record<string, unknown>, idx: number) => ({
          id: `moredlg_${ts}_${idx}`,
          speaker: d.speaker === 'learner' ? 'learner' : 'teacher',
          speakerLabelBn: sanitizeBnText(d.speakerLabelBn) || (d.speaker === 'learner' ? 'শিক্ষার্থী' : 'শিক্ষক'),
          nativeText: String(d.nativeText || ''),
          pronunciationBn: sanitizeBnPron(d.pronunciationBn),
          meaningBn: sanitizeBnText(d.meaningBn),
        }));

      const newTests = (Array.isArray(parsed.newTests) ? parsed.newTests : [])
        .slice(0, 2)
        .map((t: Record<string, unknown>, idx: number) => ({
          ...t,
          id: `moreq_${ts}_${idx}`,
          promptBn: sanitizeBnText(t.promptBn),
          pronunciationBn: t.pronunciationBn ? sanitizeBnPron(t.pronunciationBn) : undefined,
          explanationBn: sanitizeBnText(t.explanationBn),
        }));

      res.json({
        verified: Boolean(parsed.verified),
        examples: uniqueExamples,
        dialogueAdditions,
        newTests,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json(info);
    }
  });

  // Tutor JSON schema
  const tutorSchema = {
    type: 'object',
    properties: {
      unclear: { type: 'boolean' },
      unclearPromptBn: { type: 'string' },
      heardText: { type: 'string' },
      userThreePart: {
        type: 'object',
        properties: {
          nativeText: { type: 'string' },
          pronunciationBn: { type: 'string' },
          meaningBn: { type: 'string' },
        },
        required: ['nativeText', 'pronunciationBn', 'meaningBn'],
      },
      correction: {
        type: 'object',
        properties: {
          hasMistake: { type: 'boolean' },
          originalText: { type: 'string' },
          correctNative: { type: 'string' },
          correctPronunciationBn: { type: 'string' },
          correctMeaningBn: { type: 'string' },
          reasonBn: { type: 'string' },
        },
        required: ['hasMistake', 'originalText', 'correctNative', 'correctPronunciationBn', 'correctMeaningBn', 'reasonBn'],
      },
      feedbackBn: { type: 'string' },
      replyNative: { type: 'string' },
      replyPronunciationBn: { type: 'string' },
      replyMeaningBn: { type: 'string' },
      suggestions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            nativeText: { type: 'string' },
            pronunciationBn: { type: 'string' },
            meaningBn: { type: 'string' },
          },
          required: ['nativeText', 'pronunciationBn', 'meaningBn'],
        },
      },
    },
    required: [
      'unclear',
      'userThreePart',
      'correction',
      'feedbackBn',
      'replyNative',
      'replyPronunciationBn',
      'replyMeaningBn',
      'suggestions',
    ],
  };

  function sanitizeTutorResponse(parsed: Record<string, unknown>, fallbackText = '') {
    const utp = (parsed.userThreePart || {}) as Record<string, unknown>;
    const corr = (parsed.correction || {}) as Record<string, unknown>;
    const rawSug = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
    return {
      unclear: Boolean(parsed.unclear),
      unclearPromptBn: parsed.unclearPromptBn ? sanitizeBnText(parsed.unclearPromptBn) : undefined,
      heardText: String(parsed.heardText || fallbackText || ''),
      userThreePart: {
        nativeText: String(utp.nativeText || fallbackText || ''),
        pronunciationBn: sanitizeBnPron(utp.pronunciationBn),
        meaningBn: sanitizeBnText(utp.meaningBn),
      },
      correction: {
        hasMistake: Boolean(corr.hasMistake),
        originalText: String(corr.originalText || fallbackText || ''),
        correctNative: String(corr.correctNative || ''),
        correctPronunciationBn: sanitizeBnPron(corr.correctPronunciationBn),
        correctMeaningBn: sanitizeBnText(corr.correctMeaningBn),
        reasonBn: sanitizeBnText(corr.reasonBn),
      },
      feedbackBn: sanitizeBnText(parsed.feedbackBn),
      replyNative: String(parsed.replyNative || ''),
      replyPronunciationBn: sanitizeBnPron(parsed.replyPronunciationBn),
      replyMeaningBn: sanitizeBnText(parsed.replyMeaningBn),
      suggestions: rawSug.slice(0, 3).map((s: Record<string, unknown>) => ({
        nativeText: String(s.nativeText || ''),
        pronunciationBn: sanitizeBnPron(s.pronunciationBn),
        meaningBn: sanitizeBnText(s.meaningBn),
      })),
    };
  }

  // Text Tutor
  app.post('/api/tutor', async (req, res) => {
    const userText = String(req.body?.userText || '').trim().slice(0, 1000);
    if (!userText) {
      res.status(400).json({ error: 'বার্তা খালি রাখা যাবে না।' });
      return;
    }
    if (!hasGeminiKey) {
      res.status(403).json({
        code: 'MISSING_KEY',
        messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
      });
      return;
    }

    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];
    const systemInstruction = [
      buildLiveSystemInstruction({
        languageNameBn: String(req.body?.languageNameBn || 'হিন্দি'),
        nativeName: String(req.body?.nativeName || 'हिन्दी'),
        englishName: String(req.body?.englishName || 'Hindi'),
        topicTitleBn: req.body?.topicTitleBn ? String(req.body.topicTitleBn) : undefined,
        expectedWords: req.body?.expectedWords,
        targetPhrase: req.body?.targetPhrase ? String(req.body.targetPhrase) : undefined,
        step: req.body?.step,
        scenarioId: req.body?.scenarioId,
        slowMode: Boolean(req.body?.slowMode),
      }),
      'সঠিক ৩-অংশ ফরম্যাটে (nativeText, pronunciationBn, meaningBn) উত্তর দিন।',
      'suggestions অ্যারেতে এই কথোপকথনের পরবর্তী ২–৩টি প্রাসঙ্গিক ও বাস্তব বাক্য দিন।',
    ].join('\n');

    try {
      const prompt = `আগের কথোপকথন: ${JSON.stringify(history)}\nশিক্ষার্থীর বার্তা: ${userText}`;
      const raw = await callTextWithFallback({ input: prompt, systemInstruction, schema: tutorSchema });
      const parsed = parseJsonSafe<Record<string, unknown>>(raw);
      if (!parsed) {
        res.status(503).json({ code: 'INVALID_JSON', messageBn: 'শিক্ষকের উত্তর পড়া যায়নি।' });
        return;
      }
      res.json(sanitizeTutorResponse(parsed, userText));
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json(info);
    }
  });

  // Audio Tutor (single-call Gemini audio understanding + evaluation)
  app.post('/api/tutor-audio', async (req, res) => {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
    if (!audioBase64 || audioBase64.length < 400) {
      res.status(400).json({ code: 'TOO_SHORT', messageBn: 'অডিওটি খুব ছোট। একটু স্পষ্ট করে আবার বলুন।' });
      return;
    }
    if (!hasGeminiKey) {
      res.status(403).json({
        code: 'MISSING_KEY',
        messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
      });
      return;
    }

    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];
    const systemInstruction = [
      buildLiveSystemInstruction({
        languageNameBn: String(req.body?.languageNameBn || 'হিন্দি'),
        nativeName: String(req.body?.nativeName || 'हिन्दी'),
        englishName: String(req.body?.englishName || 'Hindi'),
        topicTitleBn: req.body?.topicTitleBn ? String(req.body.topicTitleBn) : undefined,
        expectedWords: req.body?.expectedWords,
        targetPhrase: req.body?.targetPhrase ? String(req.body.targetPhrase) : undefined,
        step: req.body?.step,
        scenarioId: req.body?.scenarioId,
        slowMode: Boolean(req.body?.slowMode),
      }),
      'প্রথমে অডিও শুনে শিক্ষার্থী কী বলেছেন তা heardText-এ লিখুন। যদি অস্পষ্ট হয় বা নীরবতা থাকে তবে unclear: true দিন।',
      'তারপর ভুল থাকলে correction পূরণ করুন, উৎসাহব্যঞ্জক feedbackBn দিন, ৩-অংশে উত্তর দিন এবং ২–৩টি প্রাসঙ্গিক suggestions দিন।',
    ].join('\n');

    try {
      const raw = await callTextWithFallback({
        input: [
          { type: 'audio', mime_type: mimeType.split(';')[0] || 'audio/webm', data: audioBase64 },
          { type: 'text', text: `আগের কথোপকথন: ${JSON.stringify(history)}\nউপরের অডিও শুনে উত্তর দিন।` },
        ],
        systemInstruction,
        schema: tutorSchema,
      });
      const parsed = parseJsonSafe<Record<string, unknown>>(raw);
      if (!parsed) {
        res.status(503).json({ code: 'INVALID_JSON', messageBn: 'অডিও বিশ্লেষণ করা যায়নি।' });
        return;
      }
      res.json(sanitizeTutorResponse(parsed));
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json(info);
    }
  });

  // --- Custom ID/Password Auth & Admin CRUD ---
  app.get('/api/auth/status', (_req, res) => {
    const envConfigured = isEnvAdminConfigured();
    const store = readAccountStore();
    const hasStoreAdmin = store.accounts.some((a) => a.role === 'admin');
    res.json({
      envAdminConfigured: envConfigured,
      adminClaimRequired: !envConfigured && !hasStoreAdmin,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    if (isEnvAdminConfigured()) {
      res.status(409).json({ error: 'অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যে এনভায়রনমেন্টে কনফিগার করা আছে।' });
      return;
    }
    const store = readAccountStore();
    if (store.accounts.some((a) => a.role === 'admin')) {
      res.status(409).json({ error: 'অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যে তৈরি করা হয়েছে।' });
      return;
    }
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || 'অ্যাডমিন').trim().slice(0, 80);
    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
      res.status(400).json({ error: 'ইউজার আইডি ৩–৩২ অক্ষরের ইংরেজি অক্ষর/সংখ্যা হতে হবে।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const adminAcc: StoredAccount = {
      id: `adm_${crypto.randomUUID()}`,
      username,
      displayName: displayName || 'অ্যাডমিন',
      role: 'admin',
      passwordHash: hashPassword(password),
      defaultLanguageId: 'hindi',
      active: true,
      createdAt: Date.now(),
      progress: {},
    };
    store.accounts.push(adminAcc);
    writeAccountStore(store);

    const token = signToken({
      sub: adminAcc.id,
      username: adminAcc.username,
      role: 'admin',
      displayName: adminAcc.displayName,
    });
    res.json({
      token,
      user: { ...publicAccount(adminAcc), provider: 'custom' },
      progress: adminAcc.progress,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!username || !password) {
      res.status(400).json({ error: 'ইউজার আইডি ও পাসওয়ার্ড দিন।' });
      return;
    }

    if (isEnvAdminConfigured()) {
      const envUser = process.env.ADMIN_USERNAME!.trim().toLowerCase();
      const envPass = process.env.ADMIN_PASSWORD!;
      if (sha256Equal(username, envUser) && sha256Equal(password, envPass)) {
        const token = signToken({
          sub: 'env_admin',
          username: envUser,
          role: 'admin',
          displayName: 'অ্যাডমিন',
        });
        res.json({
          token,
          user: {
            id: 'env_admin',
            username: envUser,
            displayName: 'অ্যাডমিন',
            role: 'admin',
            provider: 'custom',
            defaultLanguageId: 'hindi',
            active: true,
          },
          progress: {},
        });
        return;
      }
    }

    const store = readAccountStore();
    const acc = store.accounts.find((a) => a.username === username);
    if (!acc || !verifyPassword(password, acc.passwordHash)) {
      res.status(401).json({ error: 'ইউজার আইডি বা পাসওয়ার্ড ভুল।' });
      return;
    }
    if (!acc.active) {
      res.status(403).json({ error: 'এই অ্যাকাউন্টটি সাময়িকভাবে বন্ধ আছে।' });
      return;
    }

    const token = signToken({
      sub: acc.id,
      username: acc.username,
      role: acc.role,
      displayName: acc.displayName,
    });
    res.json({
      token,
      user: { ...publicAccount(acc), provider: 'custom' },
      progress: acc.progress || {},
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const su = req.sessionUser!;
    if (su.sub === 'env_admin') {
      res.json({
        user: {
          id: 'env_admin',
          username: su.username,
          displayName: su.displayName,
          role: 'admin',
          provider: 'custom',
          defaultLanguageId: 'hindi',
          active: true,
        },
        progress: {},
      });
      return;
    }
    const store = readAccountStore();
    const acc = store.accounts.find((a) => a.id === su.sub);
    if (!acc || !acc.active) {
      res.status(401).json({ error: 'অ্যাকাউন্ট পাওয়া যায়নি।' });
      return;
    }
    res.json({
      user: { ...publicAccount(acc), provider: 'custom' },
      progress: acc.progress || {},
    });
  });

  app.put('/api/auth/progress', requireAuth, (req: AuthedRequest, res) => {
    const su = req.sessionUser!;
    if (su.sub === 'env_admin') {
      res.json({ ok: true });
      return;
    }
    const store = readAccountStore();
    const idx = store.accounts.findIndex((a) => a.id === su.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'অ্যাকাউন্ট পাওয়া যায়নি।' });
      return;
    }
    store.accounts[idx].progress = sanitizeProgressInput(req.body?.progress);
    if (typeof req.body?.selectedLanguageId === 'string') {
      store.accounts[idx].defaultLanguageId = req.body.selectedLanguageId.slice(0, 48);
    }
    writeAccountStore(store);
    res.json({ ok: true });
  });

  app.post('/api/auth/link-email', requireAuth, (req: AuthedRequest, res) => {
    const su = req.sessionUser!;
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা লিখুন।' });
      return;
    }
    if (su.sub === 'env_admin') {
      res.json({ ok: true, email });
      return;
    }
    const store = readAccountStore();
    const idx = store.accounts.findIndex((a) => a.id === su.sub);
    if (idx === -1) {
      res.status(404).json({ error: 'অ্যাকাউন্ট পাওয়া যায়নি।' });
      return;
    }
    store.accounts[idx].email = email;
    writeAccountStore(store);
    res.json({ ok: true, email });
  });

  // Admin Learner CRUD
  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const store = readAccountStore();
    res.json({ users: store.accounts.map(publicAccount) });
  });

  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const displayName = String(req.body?.displayName || '').trim().slice(0, 80);
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    const defaultLanguageId = String(req.body?.defaultLanguageId || 'hindi').slice(0, 48);

    if (!displayName) {
      res.status(400).json({ error: 'শিক্ষার্থীর নাম লিখুন।' });
      return;
    }
    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
      res.status(400).json({ error: 'ইউজার আইডি ৩–৩২ অক্ষরের ইংরেজি অক্ষর/সংখ্যা হতে হবে।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const store = readAccountStore();
    if (store.accounts.some((a) => a.username === username)) {
      res.status(409).json({ error: 'এই ইউজার আইডি ইতিমধ্যে ব্যবহৃত হয়েছে।' });
      return;
    }
    const acc: StoredAccount = {
      id: `usr_${crypto.randomUUID()}`,
      username,
      displayName,
      email: email || undefined,
      role: 'user',
      passwordHash: hashPassword(password),
      defaultLanguageId,
      active: true,
      createdAt: Date.now(),
      progress: {},
    };
    store.accounts.push(acc);
    writeAccountStore(store);
    res.status(201).json({ user: publicAccount(acc) });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const store = readAccountStore();
    const idx = store.accounts.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      return;
    }
    const acc = store.accounts[idx];
    if (typeof req.body?.active === 'boolean') {
      if (acc.role === 'admin' && !req.body.active) {
        res.status(400).json({ error: 'অ্যাডমিন অ্যাকাউন্ট বন্ধ করা যাবে না।' });
        return;
      }
      acc.active = req.body.active;
    }
    if (typeof req.body?.password === 'string' && req.body.password.length >= 6) {
      acc.passwordHash = hashPassword(req.body.password);
    }
    if (typeof req.body?.displayName === 'string' && req.body.displayName.trim()) {
      acc.displayName = req.body.displayName.trim().slice(0, 80);
    }
    writeAccountStore(store);
    res.json({ user: publicAccount(acc) });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const store = readAccountStore();
    const acc = store.accounts.find((a) => a.id === id);
    if (!acc) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      return;
    }
    if (acc.role === 'admin') {
      res.status(400).json({ error: 'অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা যাবে না।' });
      return;
    }
    store.accounts = store.accounts.filter((a) => a.id !== id);
    writeAccountStore(store);
    res.json({ ok: true });
  });

  // HTTP server + WebSocket /live proxy
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const sendJson = (obj: Record<string, unknown>) => {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(obj));
      }
    };

    const closeSession = () => {
      if (session) {
        try {
          session.close();
        } catch {
          // Ignore
        }
        session = null;
      }
    };

    clientWs.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
        if (msg.type === 'start') {
          closeSession();
          if (!hasGeminiKey) {
            sendJson({
              type: 'error',
              code: 'MISSING_KEY',
              messageBn: 'সার্ভারের এআই কী যাচাই করা যায়নি। ব্রাউজার ভয়েস ও লিখিত অনুশীলন ব্যবহার করুন।',
            });
            return;
          }

          const systemInstruction = buildLiveSystemInstruction({
            languageNameBn: String(msg.languageNameBn || 'হিন্দি'),
            nativeName: String(msg.nativeName || 'हिन्दी'),
            englishName: String(msg.englishName || 'Hindi'),
            topicTitleBn: msg.topicTitleBn ? String(msg.topicTitleBn) : undefined,
            expectedWords: Array.isArray(msg.expectedWords) ? msg.expectedWords.map(String) : undefined,
            targetPhrase: msg.targetPhrase ? String(msg.targetPhrase) : undefined,
            step: msg.step ? String(msg.step) : undefined,
            scenarioId: msg.scenarioId ? String(msg.scenarioId) : undefined,
            slowMode: Boolean(msg.slowMode),
          });

          const connectLive = async (model: string) =>
            liveAi.live.connect({
              model,
              config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                },
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                systemInstruction,
              },
              callbacks: {
                onmessage: (message: LiveServerMessage) => {
                  const content = message.serverContent;
                  if (content?.inputTranscription?.text) {
                    sendJson({ type: 'inputTranscript', text: content.inputTranscription.text });
                  }
                  if (content?.outputTranscription?.text) {
                    sendJson({ type: 'outputTranscript', text: content.outputTranscription.text });
                  }
                  for (const part of content?.modelTurn?.parts ?? []) {
                    if (part.inlineData?.data) {
                      sendJson({ type: 'audio', data: part.inlineData.data });
                    }
                  }
                  if (content?.interrupted) {
                    sendJson({ type: 'interrupted' });
                  }
                  if (content?.turnComplete) {
                    sendJson({ type: 'turnComplete' });
                  }
                },
                onerror: (e: unknown) => {
                  const info = classifyGeminiError(e);
                  sendJson({ type: 'error', code: info.code, messageBn: info.messageBn });
                },
                onclose: () => {
                  if (!closed) {
                    sendJson({ type: 'closed', reason: 'session_ended' });
                  }
                },
              },
            });

          try {
            session = await connectLive(PRIMARY_LIVE_MODEL);
            sendJson({ type: 'ready', model: PRIMARY_LIVE_MODEL });
          } catch (firstErr) {
            const firstInfo = classifyGeminiError(firstErr);
            if (firstInfo.code === 'NOT_FOUND') {
              session = await connectLive(FALLBACK_LIVE_MODEL);
              sendJson({ type: 'ready', model: FALLBACK_LIVE_MODEL });
            } else {
              sendJson({ type: 'error', code: firstInfo.code, messageBn: firstInfo.messageBn });
            }
          }
          return;
        }

        if (msg.type === 'audio' && session && typeof msg.data === 'string') {
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
          return;
        }

        if (msg.type === 'text' && session && typeof msg.text === 'string' && msg.text.trim()) {
          session.sendRealtimeInput({ text: msg.text.trim() });
          return;
        }

        if (msg.type === 'updateContext' && session) {
          const systemInstruction = buildLiveSystemInstruction({
            languageNameBn: String(msg.languageNameBn || 'হিন্দি'),
            nativeName: String(msg.nativeName || 'हिन्दी'),
            englishName: String(msg.englishName || 'Hindi'),
            topicTitleBn: msg.topicTitleBn ? String(msg.topicTitleBn) : undefined,
            expectedWords: Array.isArray(msg.expectedWords) ? msg.expectedWords.map(String) : undefined,
            targetPhrase: msg.targetPhrase ? String(msg.targetPhrase) : undefined,
            step: msg.step ? String(msg.step) : undefined,
            scenarioId: msg.scenarioId ? String(msg.scenarioId) : undefined,
            slowMode: Boolean(msg.slowMode),
          });
          session.sendContextUpdate({ systemInstruction });
        }
      } catch (err) {
        const info = classifyGeminiError(err);
        sendJson({ type: 'error', code: info.code, messageBn: info.messageBn });
      }
    });

    clientWs.on('close', () => {
      closed = true;
      closeSession();
    });
    clientWs.on('error', () => {
      closed = true;
      closeSession();
    });
  });

  // Vite middleware in dev; static SPA in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Buli server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
