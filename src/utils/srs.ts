import type { DailyActivityLog, MistakeItem, SrsCardState, TestAttemptRecord, UserProgress } from '../types/language';
import { getTodayKey, getYesterdayKey } from './bengali';

export const PROGRESS_STORAGE_KEY = 'bharat_bhasha_progress_v1';

export function createInitialProgress(): UserProgress {
  return {
    xp: 0,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    cards: {},
    completedQuizIds: [],
    completedLessonIds: [],
    mistakes: [],
    dailyGoalXp: 50,
    todayXp: 0,
    voiceSessionsCount: 0,
    testHistory: [],
    dailyLogs: {},
    unlockedTrophies: {},
    claimedGiftDates: [],
  };
}

export function createEmptyDailyLog(): DailyActivityLog {
  return {
    xpEarned: 0,
    lessonsDone: 0,
    testsDone: 0,
    voiceDone: 0,
    cardsDone: 0,
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const today = getTodayKey();
    const base = createInitialProgress();
    const merged: UserProgress = {
      ...base,
      ...parsed,
      cards: parsed.cards && typeof parsed.cards === 'object' ? parsed.cards : {},
      completedQuizIds: Array.isArray(parsed.completedQuizIds) ? parsed.completedQuizIds.slice(0, 1200) : [],
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds.slice(0, 450) : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes.slice(0, 80) : [],
      testHistory: Array.isArray(parsed.testHistory) ? parsed.testHistory.slice(0, 120) : [],
      dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
      unlockedTrophies: parsed.unlockedTrophies && typeof parsed.unlockedTrophies === 'object' ? parsed.unlockedTrophies : {},
      claimedGiftDates: Array.isArray(parsed.claimedGiftDates) ? parsed.claimedGiftDates.slice(0, 365) : [],
    };
    if (merged.lastActiveDate !== today) {
      merged.todayXp = merged.dailyLogs[today]?.xpEarned ?? 0;
    }
    return merged;
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyStreakAndDailyXp(
  progress: UserProgress,
  xpDelta: number,
  logPatch?: Partial<DailyActivityLog>,
): UserProgress {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  let streak = progress.streak;
  if (progress.lastActiveDate !== today) {
    streak = progress.lastActiveDate === yesterday ? streak + 1 : 1;
  }
  const longestStreak = Math.max(progress.longestStreak || 0, streak);
  const existingLog = progress.dailyLogs[today] ?? createEmptyDailyLog();
  const nextLog: DailyActivityLog = {
    xpEarned: existingLog.xpEarned + Math.max(0, xpDelta) + (logPatch?.xpEarned ?? 0),
    lessonsDone: existingLog.lessonsDone + (logPatch?.lessonsDone ?? 0),
    testsDone: existingLog.testsDone + (logPatch?.testsDone ?? 0),
    voiceDone: existingLog.voiceDone + (logPatch?.voiceDone ?? 0),
    cardsDone: existingLog.cardsDone + (logPatch?.cardsDone ?? 0),
  };

  const dailyLogs = { ...progress.dailyLogs, [today]: nextLog };
  const logKeys = Object.keys(dailyLogs).sort();
  if (logKeys.length > 180) {
    for (const k of logKeys.slice(0, logKeys.length - 180)) {
      delete dailyLogs[k];
    }
  }

  return {
    ...progress,
    xp: progress.xp + Math.max(0, xpDelta),
    todayXp: nextLog.xpEarned,
    streak,
    longestStreak,
    lastActiveDate: today,
    dailyLogs,
  };
}

export function reviewCardSm2(
  existing: SrsCardState | undefined,
  quality: 1 | 3 | 5,
): SrsCardState {
  const now = Date.now();
  let easeFactor = existing?.easeFactor ?? 2.5;
  let intervalDays = existing?.intervalDays ?? 0;
  let repetitions = existing?.repetitions ?? 0;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = Math.max(1.3, +(easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2));
  const nextReviewAt = quality < 3 ? now + 10 * 60 * 1000 : now + intervalDays * 24 * 60 * 60 * 1000;

  return {
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt,
    lastQuality: quality,
  };
}

export function addMistakeUnique(mistakes: MistakeItem[], item: MistakeItem): MistakeItem[] {
  const key = `${item.languageId}::${item.originalText.trim()}::${item.correctNative.trim()}`;
  const filtered = mistakes.filter(
    (m) => `${m.languageId}::${m.originalText.trim()}::${m.correctNative.trim()}` !== key,
  );
  return [item, ...filtered].slice(0, 80);
}

export function mergeUserProgress(local: UserProgress, remote: Partial<UserProgress>): UserProgress {
  const today = getTodayKey();
  const base = createInitialProgress();
  const r = { ...base, ...remote };

  const cards: Record<string, SrsCardState> = { ...local.cards };
  for (const [id, remoteCard] of Object.entries(r.cards || {})) {
    const localCard = cards[id];
    if (!localCard || (remoteCard?.nextReviewAt ?? 0) >= (localCard.nextReviewAt ?? 0)) {
      cards[id] = remoteCard;
    }
  }

  const completedLessonIds = Array.from(
    new Set([...(local.completedLessonIds || []), ...(r.completedLessonIds || [])]),
  ).slice(0, 450);

  const completedQuizIds = Array.from(
    new Set([...(local.completedQuizIds || []), ...(r.completedQuizIds || [])]),
  ).slice(0, 1200);

  const claimedGiftDates = Array.from(
    new Set([...(local.claimedGiftDates || []), ...(r.claimedGiftDates || [])]),
  ).slice(0, 365);

  const mistakeMap = new Map<string, MistakeItem>();
  for (const m of [...(local.mistakes || []), ...(r.mistakes || [])]) {
    if (!m || !m.correctNative) continue;
    const key = `${m.languageId}::${(m.originalText || '').trim()}::${m.correctNative.trim()}`;
    const prev = mistakeMap.get(key);
    if (!prev || m.createdAt >= prev.createdAt) {
      mistakeMap.set(key, m);
    }
  }
  const mistakes = Array.from(mistakeMap.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 80);

  const testMap = new Map<string, TestAttemptRecord>();
  for (const t of [...(local.testHistory || []), ...(r.testHistory || [])]) {
    if (!t || !t.id) continue;
    testMap.set(t.id, t);
  }
  const testHistory = Array.from(testMap.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 120);

  const dailyLogs: Record<string, DailyActivityLog> = { ...(local.dailyLogs || {}) };
  for (const [dateKey, rLog] of Object.entries(r.dailyLogs || {})) {
    const lLog = dailyLogs[dateKey] ?? createEmptyDailyLog();
    dailyLogs[dateKey] = {
      xpEarned: Math.max(lLog.xpEarned || 0, rLog?.xpEarned || 0),
      lessonsDone: Math.max(lLog.lessonsDone || 0, rLog?.lessonsDone || 0),
      testsDone: Math.max(lLog.testsDone || 0, rLog?.testsDone || 0),
      voiceDone: Math.max(lLog.voiceDone || 0, rLog?.voiceDone || 0),
      cardsDone: Math.max(lLog.cardsDone || 0, rLog?.cardsDone || 0),
    };
  }
  const sortedLogKeys = Object.keys(dailyLogs).sort();
  if (sortedLogKeys.length > 180) {
    for (const k of sortedLogKeys.slice(0, sortedLogKeys.length - 180)) {
      delete dailyLogs[k];
    }
  }

  const unlockedTrophies: Record<string, number> = { ...(local.unlockedTrophies || {}) };
  for (const [tId, ts] of Object.entries(r.unlockedTrophies || {})) {
    if (typeof ts !== 'number') continue;
    if (!unlockedTrophies[tId] || ts < unlockedTrophies[tId]) {
      unlockedTrophies[tId] = ts;
    }
  }

  const lastActiveDate = [local.lastActiveDate, r.lastActiveDate]
    .filter((d): d is string => Boolean(d))
    .sort()
    .pop() ?? null;

  return {
    xp: Math.max(local.xp || 0, r.xp || 0),
    streak: Math.max(local.streak || 0, r.streak || 0),
    longestStreak: Math.max(local.longestStreak || 0, r.longestStreak || 0, local.streak || 0, r.streak || 0),
    lastActiveDate,
    cards,
    completedQuizIds,
    completedLessonIds,
    mistakes,
    lastLocation: local.lastLocation ?? r.lastLocation,
    dailyGoalXp: Math.max(local.dailyGoalXp || 50, r.dailyGoalXp || 50),
    todayXp: dailyLogs[today]?.xpEarned ?? Math.max(local.todayXp || 0, r.todayXp || 0),
    voiceSessionsCount: Math.max(local.voiceSessionsCount || 0, r.voiceSessionsCount || 0),
    testHistory,
    dailyLogs,
    unlockedTrophies,
    claimedGiftDates,
  };
}
