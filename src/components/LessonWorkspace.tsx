import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Mic,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import {
  buildLocalFallbackLesson,
  buildTestsFromLesson,
  getTopicMeta,
  getTopicsByTab,
  saveLessonPack,
} from '../data/curriculumPaths';
import type {
  CurriculumTab,
  GeneratedLessonPack,
  LanguageEntry,
  TeacherLesson,
  TopicId,
  UserProgress,
  VoiceLaunchContext,
} from '../types/language';
import { playSpeech, stopAllAudio } from '../utils/audioCache';
import { sanitizeBengaliPronunciation, sanitizeBengaliText, toBnNumber } from '../utils/bengali';

interface LessonWorkspaceProps {
  language: LanguageEntry;
  progress: UserProgress;
  activeTab: CurriculumTab;
  activeTopicId: TopicId;
  onChangeTopic: (tab: CurriculumTab, topicId: TopicId) => void;
  onCompleteLesson: (lessonId: string, xpBonus?: number) => void;
  onStartTest: (tab: CurriculumTab, topicId: TopicId) => void;
  onPracticeVoice: (ctx: VoiceLaunchContext) => void;
}

export const LessonWorkspace: React.FC<LessonWorkspaceProps> = ({
  language,
  progress,
  activeTab,
  activeTopicId,
  onChangeTopic,
  onCompleteLesson,
  onStartTest,
  onPracticeVoice,
}) => {
  const [pack, setPack] = useState<GeneratedLessonPack>(() =>
    buildLocalFallbackLesson(language, activeTab, activeTopicId),
  );
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [slowMode, setSlowMode] = useState(false);

  // Sequential lesson player state
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeReadId, setActiveReadId] = useState<string | null>(null);
  const playTokenRef = useRef(0);
  const pausedRef = useRef(false);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    stopPlayer();
    setStatusNote(null);
    setPack(buildLocalFallbackLesson(language, activeTab, activeTopicId));
  }, [language.id, activeTab, activeTopicId]);

  useEffect(() => {
    return () => {
      stopPlayer();
    };
  }, []);

  const stopPlayer = () => {
    playTokenRef.current += 1;
    pausedRef.current = false;
    setIsPlayingAll(false);
    setIsPaused(false);
    setActiveReadId(null);
    stopAllAudio();
  };

  const scrollToKey = (key: string) => {
    const el = itemRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const waitIfPaused = async (token: number) => {
    while (pausedRef.current && playTokenRef.current === token) {
      await new Promise((r) => setTimeout(r, 150));
    }
  };

  const togglePlayLesson = async () => {
    if (isPlayingAll) {
      if (isPaused) {
        pausedRef.current = false;
        setIsPaused(false);
      } else {
        pausedRef.current = true;
        setIsPaused(true);
        stopAllAudio();
      }
      return;
    }

    const token = ++playTokenRef.current;
    pausedRef.current = false;
    setIsPlayingAll(true);
    setIsPaused(false);

    const { lesson } = pack;
    const queue: Array<{ key: string; text: string; langCode: string; langName: string }> = [
      { key: 'intro', text: lesson.teacherExplanationBn, langCode: 'bn-IN', langName: 'বাংলা' },
    ];

    for (const ex of lesson.examples) {
      queue.push({ key: ex.id, text: ex.nativeText, langCode: language.speechLangCode, langName: language.nameBn });
      queue.push({ key: ex.id, text: `${ex.pronunciationBn}। অর্থ: ${ex.meaningBn}`, langCode: 'bn-IN', langName: 'বাংলা' });
    }
    for (const turn of lesson.dialogue || []) {
      queue.push({ key: turn.id, text: turn.nativeText, langCode: language.speechLangCode, langName: language.nameBn });
      queue.push({ key: turn.id, text: turn.meaningBn, langCode: 'bn-IN', langName: 'বাংলা' });
    }
    queue.push({ key: 'recap', text: lesson.recapBn, langCode: 'bn-IN', langName: 'বাংলা' });

    for (const step of queue) {
      await waitIfPaused(token);
      if (playTokenRef.current !== token) return;
      setActiveReadId(step.key);
      scrollToKey(step.key);
      await playSpeech({
        text: step.text,
        languageCode: step.langCode,
        languageNameBn: step.langName,
        slow: slowMode,
      });
      await waitIfPaused(token);
      if (playTokenRef.current !== token) return;
      await new Promise((r) => setTimeout(r, 180));
    }

    if (playTokenRef.current === token) {
      setIsPlayingAll(false);
      setIsPaused(false);
      setActiveReadId(null);
      onCompleteLesson(lesson.id, 3);
      setStatusNote('পুরো পাঠ শোনা সম্পন্ন হয়েছে! (+৩ XP)');
    }
  };

  const handleRegenerateLesson = async () => {
    stopPlayer();
    setLoadingLesson(true);
    setStatusNote(null);
    const meta = getTopicMeta(activeTab, activeTopicId);
    try {
      const resp = await fetch('/api/lesson/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageId: language.id,
          languageNameBn: language.nameBn,
          nativeName: language.nativeName,
          englishName: language.englishName,
          tab: activeTab,
          topicId: activeTopicId,
          topicTitleBn: meta.titleBn,
          topicSubtitleBn: meta.subtitleBn,
          order: meta.order,
          verified: language.contentStatus === 'complete',
          forceRefresh: true,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setStatusNote(data.messageBn || 'নতুন পাঠ তৈরি করা যায়নি।');
        return;
      }
      if (data.lesson) {
        const nextLesson: TeacherLesson = {
          ...data.lesson,
          examples: (data.lesson.examples || []).map((ex: TeacherLesson['examples'][number]) => ({
            ...ex,
            pronunciationBn: sanitizeBengaliPronunciation(ex.pronunciationBn),
            meaningBn: sanitizeBengaliText(ex.meaningBn),
          })),
        };
        const nextTests = Array.isArray(data.tests) && data.tests.length > 0 ? data.tests : buildTestsFromLesson(nextLesson);
        const nextPack: GeneratedLessonPack = { lesson: nextLesson, tests: nextTests };
        setPack(nextPack);
        saveLessonPack(language.id, activeTab, activeTopicId, nextPack);
        setStatusNote('নতুন পাঠ তৈরি ও সংরক্ষণ করা হয়েছে।');
      }
    } catch {
      setStatusNote('এআই সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। স্থানীয় পাঠ দেখানো হচ্ছে।');
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleMoreExamples = async () => {
    setLoadingMore(true);
    setStatusNote(null);
    try {
      const existingNativeTexts = pack.lesson.examples.slice(-80).map((e) => e.nativeText);
      const resp = await fetch('/api/lesson/more-examples', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageNameBn: language.nameBn,
          nativeName: language.nativeName,
          englishName: language.englishName,
          topicTitleBn: pack.lesson.titleBn,
          count: 10,
          existingNativeTexts,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setStatusNote(data.messageBn || 'আরও উদাহরণ আনা যায়নি।');
        return;
      }
      const additions = Array.isArray(data.examples) ? data.examples : [];
      if (additions.length === 0) {
        setStatusNote('নতুন অনন্য উদাহরণ পাওয়া যায়নি, আবার চেষ্টা করুন।');
        return;
      }
      const updatedLesson: TeacherLesson = {
        ...pack.lesson,
        examples: [
          ...pack.lesson.examples,
          ...additions.map((ex: TeacherLesson['examples'][number]) => ({
            ...ex,
            pronunciationBn: sanitizeBengaliPronunciation(ex.pronunciationBn),
            meaningBn: sanitizeBengaliText(ex.meaningBn),
          })),
        ],
        dialogue: [...(pack.lesson.dialogue || []), ...(Array.isArray(data.dialogueAdditions) ? data.dialogueAdditions : [])],
      };
      const updatedTests = [
        ...pack.tests,
        ...(Array.isArray(data.newTests) ? data.newTests : []),
      ];
      const updatedPack: GeneratedLessonPack = { lesson: updatedLesson, tests: updatedTests };
      setPack(updatedPack);
      saveLessonPack(language.id, activeTab, activeTopicId, updatedPack);
      setStatusNote(`আরও ${toBnNumber(additions.length)}টি নতুন উদাহরণ যুক্ত হয়েছে!`);
    } catch {
      setStatusNote('নতুন উদাহরণ তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setLoadingMore(false);
    }
  };

  const handlePlayLine = async (text: string, isTarget = true) => {
    stopPlayer();
    await playSpeech({
      text,
      languageCode: isTarget ? language.speechLangCode : 'bn-IN',
      languageNameBn: isTarget ? language.nameBn : 'বাংলা',
      slow: slowMode,
    });
  };

  const topics = getTopicsByTab(activeTab);
  const { lesson, tests } = pack;
  const isCompleted = progress.completedLessonIds.includes(lesson.id);

  return (
    <div className="space-y-4">
      {/* 2-Tab Switcher */}
      <div className="flex gap-2 bg-[#F3F1EC] p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => onChangeTopic('grammar', 'sounds')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === 'grammar' ? 'bg-white text-[#0F4C5C] shadow-xs' : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          ব্যাকরণ (১০)
        </button>
        <button
          type="button"
          onClick={() => onChangeTopic('phrases', 'greetings')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === 'phrases' ? 'bg-white text-[#0F4C5C] shadow-xs' : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          প্রচলিত কথা (৮)
        </button>
      </div>

      {/* Horizontal Step Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {topics.map((topic) => {
          const done = progress.completedLessonIds.includes(`${language.id}_${topic.tab}_${topic.id}`);
          const active = topic.id === activeTopicId;
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onChangeTopic(topic.tab, topic.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                  : done
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
              }`}
            >
              {done && <CheckCircle2 className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-emerald-700'}`} />}
              <span>{toBnNumber(topic.order)}. {topic.titleBn}</span>
            </button>
          );
        })}
      </div>

      {/* Main Lesson Card */}
      <article className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0F4C5C]">
              {language.nameBn} · {activeTab === 'grammar' ? 'ব্যাকরণ' : 'প্রচলিত কথা'} · পাঠ {toBnNumber(lesson.order)}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
              {lesson.titleBn}
            </h1>
            <p className="text-sm text-stone-600 mt-0.5">{lesson.subtitleBn}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold ${
              lesson.verified
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {lesson.verified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
            {lesson.verified ? 'যাচাইকৃত' : 'যাচাই করা হয়নি'}
          </span>
        </div>

        {/* Full Lesson Player Bar */}
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200">
          <button
            type="button"
            onClick={togglePlayLesson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {!isPlayingAll ? (
              <>
                <Play className="w-4 h-4" />
                পুরো পাঠ শুনুন
              </>
            ) : isPaused ? (
              <>
                <Play className="w-4 h-4" />
                চালান
              </>
            ) : (
              <>
                <Pause className="w-4 h-4" />
                বিরতি
              </>
            )}
          </button>

          {isPlayingAll && (
            <button
              type="button"
              onClick={stopPlayer}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              থামান
            </button>
          )}

          <button
            type="button"
            onClick={() => setSlowMode((v) => !v)}
            className={`px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer ${
              slowMode
                ? 'bg-amber-50 text-amber-900 border-amber-300'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            ধীরে (০.৭x)
          </button>

          <button
            type="button"
            onClick={handleRegenerateLesson}
            disabled={loadingLesson}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-700 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLesson ? 'animate-spin' : ''}`} />
            নতুন পাঠ
          </button>
        </div>

        {statusNote && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs sm:text-sm text-amber-950">
            {statusNote}
          </div>
        )}

        {lesson.noticeBn && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950">
            {lesson.noticeBn}
          </div>
        )}

        {/* Teacher Explanation */}
        <section
          ref={(el) => {
            itemRefs.current['intro'] = el as HTMLDivElement | null;
          }}
          className={`rounded-xl border p-4 bg-[#FAF9F6] transition ${
            activeReadId === 'intro' ? 'border-[#0F4C5C] ring-2 ring-[#0F4C5C]/25' : 'border-stone-200'
          }`}
        >
          <h2 className="font-display text-sm font-semibold text-[#0F4C5C] mb-1.5">
            শিক্ষকের ব্যাখ্যা
          </h2>
          <p className="text-sm sm:text-base text-stone-800 leading-relaxed">
            {lesson.teacherExplanationBn}
          </p>
        </section>

        {/* Examples */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-stone-900 tabular-nums">
              উদাহরণসমূহ ({toBnNumber(lesson.examples.length)}টি)
            </h2>
            <button
              type="button"
              onClick={handleMoreExamples}
              disabled={loadingMore}
              className="text-xs font-semibold text-[#0F4C5C] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              আরও ১০টি উদাহরণ
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lesson.examples.map((ex, idx) => (
              <div
                key={ex.id}
                ref={(el) => {
                  itemRefs.current[ex.id] = el;
                }}
                className={`rounded-xl border p-3.5 bg-white flex items-start justify-between gap-3 transition ${
                  activeReadId === ex.id ? 'border-[#0F4C5C] ring-2 ring-[#0F4C5C]/25' : 'border-stone-200'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-stone-400 tabular-nums">
                    #{toBnNumber(idx + 1)}
                  </p>
                  <p
                    className="text-lg font-semibold text-stone-900 leading-snug"
                    style={{ fontFamily: 'var(--font-devanagari)' }}
                  >
                    {ex.nativeText}
                  </p>
                  <p className="text-sm text-[#0F4C5C] font-medium">
                    উচ্চারণ: {ex.pronunciationBn}
                  </p>
                  <p className="text-sm text-stone-700">
                    অর্থ: {ex.meaningBn}
                  </p>
                  {ex.noteBn && (
                    <p className="text-xs text-stone-500 pt-0.5">{ex.noteBn}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handlePlayLine(ex.nativeText, true)}
                  aria-label="শুনুন"
                  className="shrink-0 w-9 h-9 rounded-lg bg-[#F3F1EC] hover:bg-stone-200 flex items-center justify-center text-[#0F4C5C] cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleMoreExamples}
            disabled={loadingMore}
            className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#0F4C5C]/40 bg-[#FAF9F6] hover:bg-[#F3F1EC] text-sm font-semibold text-[#0F4C5C] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {loadingMore
              ? 'নতুন উদাহরণ তৈরি হচ্ছে...'
              : `আরও ১০টি নতুন উদাহরণ তৈরি করুন (বর্তমানে ${toBnNumber(lesson.examples.length)}টি)`}
          </button>
        </section>

        {/* Dialogue */}
        {lesson.dialogue && lesson.dialogue.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="font-display text-base font-semibold text-stone-900">
              বাস্তব কথোপকথন ({lesson.titleBn})
            </h2>
            <div className="space-y-2">
              {lesson.dialogue.map((turn) => (
                <div
                  key={turn.id}
                  ref={(el) => {
                    itemRefs.current[turn.id] = el;
                  }}
                  className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                    activeReadId === turn.id
                      ? 'border-[#0F4C5C] ring-2 ring-[#0F4C5C]/25 bg-white'
                      : turn.speaker === 'teacher'
                        ? 'bg-[#FAF9F6] border-stone-200'
                        : 'bg-emerald-50/40 border-emerald-200/70'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-[11px] font-semibold text-[#0F4C5C]">
                      {turn.speakerLabelBn}
                    </span>
                    <p className="text-base font-semibold text-stone-900" style={{ fontFamily: 'var(--font-devanagari)' }}>
                      {turn.nativeText}
                    </p>
                    <p className="text-xs sm:text-sm text-[#0F4C5C]">উচ্চারণ: {turn.pronunciationBn}</p>
                    <p className="text-xs sm:text-sm text-stone-700">অর্থ: {turn.meaningBn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlayLine(turn.nativeText, true)}
                    className="shrink-0 w-9 h-9 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 flex items-center justify-center text-[#0F4C5C] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Recap */}
        <section
          ref={(el) => {
            itemRefs.current['recap'] = el as HTMLDivElement | null;
          }}
          className={`rounded-xl border p-4 bg-emerald-50 border-emerald-200 text-emerald-950 transition ${
            activeReadId === 'recap' ? 'ring-2 ring-[#0F4C5C]/30' : ''
          }`}
        >
          <h2 className="font-display text-sm font-semibold text-emerald-800 mb-1">
            সংক্ষিপ্ত সারসংক্ষেপ
          </h2>
          <p className="text-sm leading-relaxed">{lesson.recapBn}</p>
        </section>

        {/* Bottom 3 Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onStartTest(activeTab, activeTopicId)}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-sm font-semibold cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            এই পাঠের পরীক্ষা দিন ({toBnNumber(tests.length)}টি প্রশ্ন)
          </button>

          <button
            type="button"
            onClick={() =>
              onPracticeVoice({
                topicTitleBn: lesson.titleBn,
                step: 'qa',
                expectedWords: lesson.examples.slice(0, 8).map((e) => e.nativeText),
                targetPhrase: lesson.examples[0]?.nativeText,
              })
            }
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-stone-900 text-sm font-semibold cursor-pointer"
          >
            <Mic className="w-4 h-4 text-[#EA580C]" />
            ভয়েসে অনুশীলন
          </button>

          <button
            type="button"
            onClick={() => onCompleteLesson(lesson.id, isCompleted ? 0 : 10)}
            className={`inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-semibold cursor-pointer ${
              isCompleted
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCompleted ? 'পাঠ সম্পন্ন' : 'পাঠ সম্পন্ন চিহ্নিত'}
          </button>
        </div>
      </article>
    </div>
  );
};
