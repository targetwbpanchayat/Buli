import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Flame,
  Mic,
  Target,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculumPaths';
import type { AuthUserProfile, CurriculumTab, LanguageEntry, TopicId, UserProgress } from '../types/language';
import { toBnNumber } from '../utils/bengali';
import { TrophyAndGiftsCard } from './TrophyAndGiftsCard';

interface DashboardProps {
  language: LanguageEntry;
  progress: UserProgress;
  currentUser: AuthUserProfile | null;
  onContinueLesson: (tab: CurriculumTab, topicId: TopicId) => void;
  onOpenVoice: () => void;
  onOpenLanguages: () => void;
  onOpenMistakes: () => void;
  onOpenAccount: (subTab: 'report' | 'trophies' | 'auth') => void;
  onClaimDailyGift: (bonusXp: number) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  language,
  progress,
  currentUser,
  onContinueLesson,
  onOpenVoice,
  onOpenLanguages,
  onOpenMistakes,
  onOpenAccount,
  onClaimDailyGift,
}) => {
  const completedForLang = ALL_TOPICS.filter((t) =>
    progress.completedLessonIds.includes(`${language.id}_${t.tab}_${t.id}`),
  ).length;
  const pct = Math.round((completedForLang / 18) * 100);
  const nextTopicMeta =
    ALL_TOPICS.find((t) => !progress.completedLessonIds.includes(`${language.id}_${t.tab}_${t.id}`)) ??
    ALL_TOPICS[0];

  const goal = progress.dailyGoalXp || 50;
  const dailyPct = Math.min(100, Math.round((progress.todayXp / goal) * 100));
  const langMistakesCount = progress.mistakes.filter((m) => m.languageId === language.id).length;

  return (
    <div className="space-y-4">
      {/* Main Continue Card */}
      <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0F4C5C]">
              বর্তমান ভাষা · {language.scriptNameBn}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 mt-0.5 leading-tight">
              {language.nameBn} ({language.nativeName})
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenLanguages}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-xs sm:text-sm font-semibold text-stone-800 transition cursor-pointer"
          >
            বদলান
          </button>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs sm:text-sm text-stone-600 mb-1.5 tabular-nums">
            <span>পাঠ অগ্রগতি: {toBnNumber(completedForLang)} / ১৮টি</span>
            <span className="font-semibold text-[#0F4C5C]">{toBnNumber(pct)}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#F3F1EC] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0F4C5C] to-[#0D9488] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => onContinueLesson(nextTopicMeta.tab, nextTopicMeta.id)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white font-semibold text-sm transition cursor-pointer"
          >
            <span className="truncate">চালিয়ে যান: {nextTopicMeta.titleBn}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={onOpenVoice}
            className="sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-stone-900 font-semibold text-sm transition cursor-pointer"
          >
            <Mic className="w-4 h-4 text-[#EA580C]" />
            ভয়েস চ্যাট
          </button>
        </div>
      </section>

      {/* 3-Column Metrics */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-xs text-stone-600">
            <Flame className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>স্ট্রিক</span>
          </div>
          <p className="font-display text-lg sm:text-2xl font-bold text-stone-900 mt-1 tabular-nums">
            {toBnNumber(progress.streak)} দিন
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-xs text-stone-600">
            <Trophy className="w-4 h-4 text-[#0F4C5C] shrink-0" />
            <span>মোট XP</span>
          </div>
          <p className="font-display text-lg sm:text-2xl font-bold text-stone-900 mt-1 tabular-nums">
            {toBnNumber(progress.xp)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-xs text-stone-600">
            <Target className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="truncate">আজকের লক্ষ্য</span>
          </div>
          <p className="font-display text-lg sm:text-2xl font-bold text-stone-900 mt-1 tabular-nums">
            {toBnNumber(dailyPct)}%
          </p>
        </div>
      </section>

      {/* Daily Achievements & Gift Box */}
      <TrophyAndGiftsCard
        progress={progress}
        compact
        onClaimDailyGift={onClaimDailyGift}
        onOpenAllTrophies={() => onOpenAccount('trophies')}
      />

      {/* Quick Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <section className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                currentUser ? 'bg-emerald-50 text-emerald-700' : 'bg-[#F3F1EC] text-[#0F4C5C]'
              }`}
            >
              {currentUser ? <BarChart3 className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="font-display font-semibold text-stone-900 text-sm sm:text-base truncate">
                {currentUser ? 'প্রোগ্রেস রিপোর্ট ও ট্রফি' : 'অ্যাকাউন্ট লগইন ও ক্লাউড সিঙ্ক'}
              </p>
              <p className="text-xs text-stone-600 truncate">
                {currentUser ? currentUser.displayName : 'সব ডিভাইসে অগ্রগতি সংরক্ষণ করুন'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenAccount(currentUser ? 'report' : 'auth')}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-xs sm:text-sm font-semibold text-[#0F4C5C] cursor-pointer"
          >
            {currentUser ? 'রিপোর্ট' : 'লগইন'}
          </button>
        </section>

        <section className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-semibold text-stone-900 text-sm sm:text-base tabular-nums">
                আমার ভুল ({toBnNumber(langMistakesCount)}টি)
              </p>
              <p className="text-xs text-stone-600 truncate">
                {langMistakesCount > 0 ? 'আগের ভুলগুলো আবার অনুশীলন করুন' : 'কোনো অমীমাংসিত ভুল নেই'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMistakes}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs sm:text-sm font-semibold text-amber-800 cursor-pointer"
          >
            অনুশীলন
          </button>
        </section>
      </div>
    </div>
  );
};
