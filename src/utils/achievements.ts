import type { UserProgress } from '../types/language';
import { getTodayKey, toBnNumber } from './bengali';

export interface DailyTaskStatus {
  id: string;
  labelBn: string;
  done: boolean;
  progressTextBn: string;
}

export interface TrophyMeta {
  id: string;
  titleBn: string;
  descBn: string;
  check: (p: UserProgress) => boolean;
}

export const TROPHY_LIST: TrophyMeta[] = [
  {
    id: 'first_lesson',
    titleBn: 'প্রথম কদম',
    descBn: '১টি পাঠ সম্পন্ন করুন',
    check: (p) => p.completedLessonIds.length >= 1,
  },
  {
    id: 'speaker',
    titleBn: 'আত্মবিশ্বাসী কথক',
    descBn: '১টি ভয়েস অনুশীলন করুন',
    check: (p) => p.voiceSessionsCount >= 1,
  },
  {
    id: 'word_friend',
    titleBn: 'শব্দ বন্ধু',
    descBn: '১০টি ফ্ল্যাশকার্ড অনুশীলন করুন',
    check: (p) => Object.keys(p.cards).length >= 10,
  },
  {
    id: 'streak_3',
    titleBn: 'নিয়মিত শিক্ষার্থী',
    descBn: '৩ দিনের ধারাবাহিক স্ট্রিক',
    check: (p) => Math.max(p.streak, p.longestStreak) >= 3,
  },
  {
    id: 'streak_7',
    titleBn: 'সপ্তাহের তারকা',
    descBn: '৭ দিনের ধারাবাহিক স্ট্রিক',
    check: (p) => Math.max(p.streak, p.longestStreak) >= 7,
  },
  {
    id: 'test_winner',
    titleBn: 'পরীক্ষা বিজয়ী',
    descBn: 'যেকোনো পরীক্ষায় ৮০%+ স্কোর করুন',
    check: (p) => p.testHistory.some((t) => t.percent >= 80),
  },
  {
    id: 'scholar_500',
    titleBn: 'জ্ঞানসাধক',
    descBn: 'মোট ৫০০ XP অর্জন করুন',
    check: (p) => p.xp >= 500,
  },
  {
    id: 'daily_champion',
    titleBn: 'দৈনিক চ্যাম্পিয়ন',
    descBn: 'একদিনে ৪টি দৈনিক লক্ষ্য পূরণ করুন',
    check: (p) =>
      Object.values(p.dailyLogs).some(
        (log) =>
          log.lessonsDone >= 1 &&
          log.testsDone >= 1 &&
          log.voiceDone >= 1 &&
          log.xpEarned >= (p.dailyGoalXp || 50),
      ),
  },
];

export function evaluateTrophies(progress: UserProgress): Record<string, number> {
  const next = { ...(progress.unlockedTrophies || {}) };
  const now = Date.now();
  for (const trophy of TROPHY_LIST) {
    if (!next[trophy.id] && trophy.check(progress)) {
      next[trophy.id] = now;
    }
  }
  return next;
}

export function getDailyAchievementSummary(progress: UserProgress) {
  const today = getTodayKey();
  const log = progress.dailyLogs[today] ?? {
    xpEarned: 0,
    lessonsDone: 0,
    testsDone: 0,
    voiceDone: 0,
    cardsDone: 0,
  };
  const goal = progress.dailyGoalXp || 50;

  const tasks: DailyTaskStatus[] = [
    {
      id: 'lesson',
      labelBn: '১টি পাঠ সম্পন্ন করুন',
      done: log.lessonsDone >= 1,
      progressTextBn: `${toBnNumber(Math.min(1, log.lessonsDone))}/১`,
    },
    {
      id: 'test',
      labelBn: '১টি অনুশীলন পরীক্ষা দিন',
      done: log.testsDone >= 1,
      progressTextBn: `${toBnNumber(Math.min(1, log.testsDone))}/১`,
    },
    {
      id: 'voice',
      labelBn: '১টি ভয়েস অনুশীলন করুন',
      done: log.voiceDone >= 1,
      progressTextBn: `${toBnNumber(Math.min(1, log.voiceDone))}/১`,
    },
    {
      id: 'xp',
      labelBn: `দৈনিক ${toBnNumber(goal)} XP লক্ষ্য`,
      done: log.xpEarned >= goal,
      progressTextBn: `${toBnNumber(Math.min(goal, log.xpEarned))}/${toBnNumber(goal)}`,
    },
  ];

  const completedCount = tasks.filter((t) => t.done).length;
  const giftBonusXp = completedCount >= 4 ? 50 : completedCount >= 2 ? 35 : completedCount >= 1 ? 25 : 0;
  const giftUnlocked = completedCount >= 1;
  const giftClaimed = progress.claimedGiftDates.includes(today);

  return {
    today,
    tasks,
    completedCount,
    giftBonusXp,
    giftUnlocked,
    giftClaimed,
  };
}
