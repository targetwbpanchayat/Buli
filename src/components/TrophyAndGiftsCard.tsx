import React from 'react';
import { Award, CheckCircle2, Circle, Gift, Lock, Sparkles, Trophy } from 'lucide-react';
import type { UserProgress } from '../types/language';
import { getDailyAchievementSummary, TROPHY_LIST } from '../utils/achievements';
import { toBnNumber } from '../utils/bengali';

interface TrophyAndGiftsCardProps {
  progress: UserProgress;
  compact?: boolean;
  onClaimDailyGift: (bonusXp: number) => void;
  onOpenAllTrophies?: () => void;
}

export const TrophyAndGiftsCard: React.FC<TrophyAndGiftsCardProps> = ({
  progress,
  compact = false,
  onClaimDailyGift,
  onOpenAllTrophies,
}) => {
  const daily = getDailyAchievementSummary(progress);
  const unlockedCount = TROPHY_LIST.filter((t) => Boolean(progress.unlockedTrophies?.[t.id])).length;

  return (
    <div className="space-y-4">
      <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#EA580C]" />
              আজকের লক্ষ্য ও গিফট
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-0.5 tabular-nums">
              সম্পন্ন: {toBnNumber(daily.completedCount)}/৪ · অর্জিত ট্রফি: {toBnNumber(unlockedCount)}/৮
            </p>
          </div>
          {compact && onOpenAllTrophies && (
            <button
              type="button"
              onClick={onOpenAllTrophies}
              className="text-xs font-semibold text-[#0F4C5C] hover:text-[#0B3A47] px-2.5 py-1.5 rounded-lg bg-[#F3F1EC] whitespace-nowrap cursor-pointer"
            >
              সব ট্রফি
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
          {daily.tasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-sm ${
                task.done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-[#FAF9F6] border-stone-200 text-stone-700'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {task.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-stone-400 shrink-0" />
                )}
                <span className="truncate">{task.labelBn}</span>
              </span>
              <span className="text-xs font-semibold tabular-nums shrink-0 opacity-80">
                {task.progressTextBn}
              </span>
            </div>
          ))}
        </div>

        {daily.giftClaimed ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>আজকের গিফট সংগ্রহ করা হয়েছে। আগামীকাল নতুন উপহার অপেক্ষা করছে!</span>
          </div>
        ) : daily.giftUnlocked ? (
          <button
            type="button"
            onClick={() => onClaimDailyGift(daily.giftBonusXp)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] text-white font-semibold text-sm hover:opacity-95 transition cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            আজকের গিফট বাক্স খুলুন (+{toBnNumber(daily.giftBonusXp)} XP)
          </button>
        ) : (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-sm text-amber-950 flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            <span>আজকের যেকোনো ১টি কাজ শেষ করলেই দৈনিক গিফট বাক্স আনলক হবে।</span>
          </div>
        )}
      </section>

      {!compact && (
        <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base sm:text-lg font-semibold text-stone-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#0F4C5C]" />
              ট্রফি ও অ্যাচিভমেন্ট সংগ্রহশালা
            </h3>
            <span className="text-xs font-semibold text-[#0F4C5C] bg-[#F3F1EC] px-2.5 py-1 rounded-full tabular-nums">
              {toBnNumber(unlockedCount)} / ৮ অর্জিত
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {TROPHY_LIST.map((trophy) => {
              const unlockedAt = progress.unlockedTrophies?.[trophy.id];
              const isUnlocked = Boolean(unlockedAt);
              return (
                <div
                  key={trophy.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isUnlocked
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-[#FAF9F6] border-stone-200 text-stone-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isUnlocked ? 'bg-[#0F4C5C] text-white' : 'bg-stone-200 text-stone-500'
                      }`}
                    >
                      {isUnlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold truncate ${isUnlocked ? 'text-stone-900' : 'text-stone-600'}`}>
                        {trophy.titleBn}
                      </p>
                      <p className="text-[11px] font-medium">
                        {isUnlocked ? 'অর্জিত হয়েছে' : 'লক আছে'}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-stone-600">{trophy.descBn}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
