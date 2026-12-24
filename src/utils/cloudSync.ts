import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import type { UserProgress } from '../types/language';
import { getDailyAchievementSummary } from './achievements';
import { getTodayKey } from './bengali';

export interface CloudUserSummary {
  uid: string;
  displayName: string;
  username?: string;
  role: 'user' | 'admin';
  selectedLanguageId?: string;
  totalXp?: number;
  streak?: number;
  trophyCount?: number;
  updatedAt?: unknown;
}

function clampInt(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeCardMap(cards: UserProgress['cards']): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const entries = Object.entries(cards || {}).slice(0, 600);
  for (const [k, v] of entries) {
    if (!v || typeof v !== 'object') continue;
    out[k.slice(0, 120)] = {
      easeFactor: typeof v.easeFactor === 'number' ? Math.max(1.3, Math.min(5, v.easeFactor)) : 2.5,
      intervalDays: clampInt(v.intervalDays, 0, 3650, 0),
      repetitions: clampInt(v.repetitions, 0, 1000, 0),
      nextReviewAt: clampInt(v.nextReviewAt, 0, 9999999999999, Date.now()),
      lastQuality: clampInt(v.lastQuality, 0, 5, 3),
    };
  }
  return out;
}

function sanitizeDailyLogs(logs: UserProgress['dailyLogs']): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const keys = Object.keys(logs || {}).sort().slice(-180);
  for (const k of keys) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    const v = logs[k];
    if (!v || typeof v !== 'object') continue;
    out[k] = {
      xpEarned: clampInt(v.xpEarned, 0, 100000, 0),
      lessonsDone: clampInt(v.lessonsDone, 0, 1000, 0),
      testsDone: clampInt(v.testsDone, 0, 1000, 0),
      voiceDone: clampInt(v.voiceDone, 0, 1000, 0),
      cardsDone: clampInt(v.cardsDone, 0, 1000, 0),
    };
  }
  return out;
}

export async function pullCloudProgress(uid: string): Promise<Partial<UserProgress> | null> {
  const path = `users/${uid}/progress/main`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'progress', 'main'));
    if (!snap.exists()) return null;
    return snap.data() as Partial<UserProgress>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function pushCloudProgress(params: {
  uid: string;
  displayName: string;
  email?: string | null;
  emailVerified?: boolean;
  linkedUsername?: string;
  selectedLanguageId: string;
  progress: UserProgress;
}): Promise<void> {
  const { uid, displayName, email, emailVerified, linkedUsername, selectedLanguageId, progress } = params;
  if (!uid || !emailVerified) return;

  const isAdminEmail = Boolean(email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  const progressRef = doc(db, 'users', uid, 'progress', 'main');
  const daily = getDailyAchievementSummary(progress);
  const today = getTodayKey();
  const dailyRef = doc(db, 'users', uid, 'dailyAchievements', today);

  try {
    const existingUser = await getDoc(userRef);
    const existingPrivate = await getDoc(privateRef);
    const existingProgress = await getDoc(progressRef);
    const existingDaily = await getDoc(dailyRef);

    const batch = writeBatch(db);
    const safeLang = /^[a-zA-Z0-9_-]+$/.test(selectedLanguageId) ? selectedLanguageId : 'hindi';
    const safeName = (displayName || 'শিক্ষার্থী').trim().slice(0, 120) || 'শিক্ষার্থী';
    const trophyCount = Object.keys(progress.unlockedTrophies || {}).length;
    const todayLog = progress.dailyLogs[today] ?? {
      xpEarned: 0,
      lessonsDone: 0,
      testsDone: 0,
      voiceDone: 0,
      cardsDone: 0,
    };

    if (!existingUser.exists()) {
      batch.set(userRef, {
        uid,
        displayName: safeName,
        ...(linkedUsername ? { username: linkedUsername.slice(0, 64) } : {}),
        role: isAdminEmail ? 'admin' : 'user',
        selectedLanguageId: safeLang,
        totalXp: clampInt(progress.xp, 0, 10000000, 0),
        streak: clampInt(progress.streak, 0, 100000, 0),
        trophyCount: clampInt(trophyCount, 0, 100, 0),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        displayName: safeName,
        ...(linkedUsername ? { username: linkedUsername.slice(0, 64) } : {}),
        selectedLanguageId: safeLang,
        totalXp: clampInt(progress.xp, 0, 10000000, 0),
        streak: clampInt(progress.streak, 0, 100000, 0),
        trophyCount: clampInt(trophyCount, 0, 100, 0),
        updatedAt: serverTimestamp(),
      });
    }

    if (!existingPrivate.exists()) {
      batch.set(privateRef, {
        uid,
        ...(email ? { email: email.slice(0, 200) } : {}),
        ...(linkedUsername ? { linkedUsername: linkedUsername.slice(0, 64) } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(privateRef, {
        ...(email ? { email: email.slice(0, 200) } : {}),
        ...(linkedUsername ? { linkedUsername: linkedUsername.slice(0, 64) } : {}),
        updatedAt: serverTimestamp(),
      });
    }

    const progressPayload = {
      uid,
      xp: clampInt(progress.xp, 0, 10000000, 0),
      streak: clampInt(progress.streak, 0, 100000, 0),
      longestStreak: clampInt(progress.longestStreak, 0, 100000, 0),
      lastActiveDate: progress.lastActiveDate ? String(progress.lastActiveDate).slice(0, 16) : null,
      dailyGoalXp: clampInt(progress.dailyGoalXp, 10, 2000, 50),
      todayXp: clampInt(progress.todayXp, 0, 100000, 0),
      voiceSessionsCount: clampInt(progress.voiceSessionsCount, 0, 1000000, 0),
      selectedLanguageId: safeLang,
      completedLessonIds: (progress.completedLessonIds || []).slice(0, 450).map((s) => String(s).slice(0, 120)),
      completedQuizIds: (progress.completedQuizIds || []).slice(0, 1200).map((s) => String(s).slice(0, 120)),
      cards: sanitizeCardMap(progress.cards),
      mistakes: (progress.mistakes || []).slice(0, 80),
      testHistory: (progress.testHistory || []).slice(0, 120),
      dailyLogs: sanitizeDailyLogs(progress.dailyLogs),
      unlockedTrophies: progress.unlockedTrophies || {},
      claimedGiftDates: (progress.claimedGiftDates || []).slice(0, 365).map((s) => String(s).slice(0, 16)),
      lastLocation: progress.lastLocation ?? null,
      updatedAt: serverTimestamp(),
    };

    if (!existingProgress.exists()) {
      batch.set(progressRef, progressPayload);
    } else {
      const { uid: _u, ...updateFields } = progressPayload;
      batch.update(progressRef, updateFields);
    }

    const dailyPayload = {
      uid,
      dateKey: today,
      xpEarned: clampInt(todayLog.xpEarned, 0, 100000, 0),
      lessonsDone: clampInt(todayLog.lessonsDone, 0, 1000, 0),
      testsDone: clampInt(todayLog.testsDone, 0, 1000, 0),
      voiceDone: clampInt(todayLog.voiceDone, 0, 1000, 0),
      giftClaimed: daily.giftClaimed,
      giftBonusXp: daily.giftClaimed ? clampInt(daily.giftBonusXp, 0, 500, 0) : 0,
      updatedAt: serverTimestamp(),
    };

    if (!existingDaily.exists()) {
      batch.set(dailyRef, dailyPayload);
    } else {
      const { uid: _du, dateKey: _dk, ...updateDaily } = dailyPayload;
      batch.update(dailyRef, updateDaily);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/progress/main`);
  }
}

export async function listCloudUsers(): Promise<CloudUserSummary[]> {
  try {
    const q = query(collection(db, 'users'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudUserSummary);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}
