import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  Pencil,
  RotateCcw,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { buildLocalFallbackLesson, getTopicsByTab } from '../data/curriculumPaths';
import type {
  CurriculumTab,
  LanguageEntry,
  LessonTestQuestion,
  MistakeItem,
  TestAttemptRecord,
  TopicId,
  UserProgress,
} from '../types/language';
import { playSpeech } from '../utils/audioCache';
import { toBnNumber } from '../utils/bengali';

type ArenaMode = 'grammar_test' | 'phrase_test' | 'mistakes' | 'flashcards';

interface PracticeArenaProps {
  language: LanguageEntry;
  progress: UserProgress;
  initialMode?: ArenaMode;
  initialTopicId?: TopicId;
  onRecordTestResult: (record: TestAttemptRecord, lessonId: string, passed: boolean) => void;
  onAddMistake: (item: MistakeItem) => void;
  onPracticeMistake: (mistakeId: string) => void;
  onDeleteMistake: (mistakeId: string) => void;
  onReviewFlashcard: (cardId: string, quality: 1 | 3 | 5, xp: number) => void;
}

export const PracticeArena: React.FC<PracticeArenaProps> = ({
  language,
  progress,
  initialMode = 'grammar_test',
  initialTopicId,
  onRecordTestResult,
  onAddMistake,
  onPracticeMistake,
  onDeleteMistake,
  onReviewFlashcard,
}) => {
  const [mode, setMode] = useState<ArenaMode>(initialMode);
  const [selectedGrammarTopic, setSelectedGrammarTopic] = useState<TopicId>(
    initialMode === 'grammar_test' && initialTopicId ? initialTopicId : 'sounds',
  );
  const [selectedPhraseTopic, setSelectedPhraseTopic] = useState<TopicId>(
    initialMode === 'phrase_test' && initialTopicId ? initialTopicId : 'greetings',
  );

  // Test runner state
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(false);
  const [wrongDetails, setWrongDetails] = useState<Array<{ prompt: string; explanation: string }>>([]);
  const [finished, setFinished] = useState(false);
  const [fillInput, setFillInput] = useState('');

  // Matching state
  const [matchLeft, setMatchLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  // Speaking state
  const [spokenText, setSpokenText] = useState('');
  const [editingSpoken, setEditingSpoken] = useState(false);
  const [listeningMic, setListeningMic] = useState(false);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const activeTab: CurriculumTab = mode === 'phrase_test' ? 'phrases' : 'grammar';
  const activeTopicId: TopicId = mode === 'phrase_test' ? selectedPhraseTopic : selectedGrammarTopic;
  const topics = getTopicsByTab(activeTab);

  const pack = useMemo(
    () => buildLocalFallbackLesson(language, activeTab, activeTopicId),
    [language, activeTab, activeTopicId],
  );
  const questions = pack.tests;
  const currentQ: LessonTestQuestion | undefined = questions[qIdx];

  const langMistakes = useMemo(
    () => progress.mistakes.filter((m) => m.languageId === language.id),
    [progress.mistakes, language.id],
  );

  const flashcards = useMemo(
    () => [
      ...language.lessons.words,
      ...language.lessons.sentences,
      ...language.lessons.script,
    ],
    [language],
  );

  const dueCount = useMemo(() => {
    const now = Date.now();
    return flashcards.filter((c) => {
      const state = progress.cards[`${language.id}::${c.id}`];
      return !state || state.nextReviewAt <= now;
    }).length;
  }, [flashcards, progress.cards, language.id]);

  const activeCard = flashcards[cardIndex % Math.max(1, flashcards.length)];

  const resetTest = () => {
    setQIdx(0);
    setScore(0);
    setAnswered(false);
    setLastCorrect(false);
    setWrongDetails([]);
    setFinished(false);
    setFillInput('');
    setMatchLeft(null);
    setMatchedIds([]);
    setSpokenText('');
    setEditingSpoken(false);
  };

  const changeTopic = (id: TopicId) => {
    if (mode === 'phrase_test') setSelectedPhraseTopic(id);
    else setSelectedGrammarTopic(id);
    resetTest();
  };

  const markResult = (correct: boolean, userText: string) => {
    if (!currentQ || answered) return;
    setAnswered(true);
    setLastCorrect(correct);
    if (correct) {
      setScore((s) => s + 1);
    } else {
      setWrongDetails((prev) => [...prev, { prompt: currentQ.promptBn, explanation: currentQ.explanationBn }]);
      onAddMistake({
        id: `m_test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        languageId: language.id,
        source: 'test',
        originalText: userText || '(উত্তর দেওয়া হয়নি)',
        correctNative: currentQ.targetNative || currentQ.correctAnswer || '',
        correctPronunciationBn: currentQ.pronunciationBn || '',
        correctMeaningBn: currentQ.explanationBn,
        reasonBn: currentQ.explanationBn,
        createdAt: Date.now(),
      });
    }
  };

  const handleNext = () => {
    if (qIdx + 1 >= questions.length) {
      const total = questions.length;
      const percent = total > 0 ? Math.round((score / total) * 100) : 0;
      const xpEarned = percent >= 80 ? 25 : percent >= 50 ? 15 : 8;
      const passed = score >= Math.ceil(total / 2);
      onRecordTestResult(
        {
          id: `t_${Date.now()}`,
          languageId: language.id,
          tab: activeTab,
          topicId: activeTopicId,
          topicTitleBn: pack.lesson.titleBn,
          score,
          total,
          percent,
          xpEarned,
          timestamp: Date.now(),
        },
        pack.lesson.id,
        passed,
      );
      setFinished(true);
      return;
    }
    setQIdx((i) => i + 1);
    setAnswered(false);
    setLastCorrect(false);
    setFillInput('');
    setMatchLeft(null);
    setMatchedIds([]);
    setSpokenText('');
    setEditingSpoken(false);
  };

  const shuffledRightPairs = useMemo(() => {
    if (!currentQ?.matchingPairs) return [];
    const copy = [...currentQ.matchingPairs];
    return copy.reverse();
  }, [currentQ]);

  const startSpeakingMic = () => {
    const SpeechRecognitionCtor =
      (window as unknown as Record<string, new () => { lang: string; interimResults: boolean; onresult: (e: unknown) => void; onerror: () => void; onend: () => void; start: () => void }>).SpeechRecognition ||
      (window as unknown as Record<string, new () => { lang: string; interimResults: boolean; onresult: (e: unknown) => void; onerror: () => void; onend: () => void; start: () => void }>).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setEditingSpoken(true);
      return;
    }
    const rec = new SpeechRecognitionCtor();
    rec.lang = language.speechLangCode === 'sa-IN' ? 'hi-IN' : language.speechLangCode;
    rec.interimResults = false;
    setListeningMic(true);
    rec.onresult = (e: unknown) => {
      const ev = e as { results?: ArrayLike<ArrayLike<{ transcript?: string }>> };
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (text) setSpokenText(text);
    };
    rec.onerror = () => setListeningMic(false);
    rec.onend = () => setListeningMic(false);
    try {
      rec.start();
    } catch {
      setListeningMic(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 4-Way Top Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#F3F1EC] p-1.5 rounded-2xl">
        {[
          { id: 'grammar_test', label: 'ব্যাকরণ পরীক্ষা' },
          { id: 'phrase_test', label: 'প্রচলিত কথা পরীক্ষা' },
          { id: 'mistakes', label: `আমার ভুল (${toBnNumber(langMistakes.length)})` },
          { id: 'flashcards', label: 'ফ্ল্যাশকার্ড' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMode(item.id as ArenaMode);
              resetTest();
            }}
            className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
              mode === item.id ? 'bg-white text-[#0F4C5C] shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tests Mode */}
      {(mode === 'grammar_test' || mode === 'phrase_test') && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {topics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => changeTopic(t.id)}
                className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  activeTopicId === t.id
                    ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {toBnNumber(t.order)}. {t.titleBn}
              </button>
            ))}
          </div>

          <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 space-y-4">
            {questions.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <p className="font-display text-lg font-semibold text-stone-800">
                  এই ভাষার পরীক্ষা এখনো যাচাই করা হয়নি
                </p>
                <p className="text-sm text-stone-600">
                  প্রথমে পাঠ্যক্রম থেকে যাচাইকৃত ভাষা (হিন্দি, সংস্কৃত বা ইংরেজি) অনুশীলন করুন।
                </p>
              </div>
            ) : finished ? (
              <div className="space-y-4 text-center py-4">
                <h2 className="font-display text-2xl font-bold text-stone-900 tabular-nums">
                  ফলাফল: {toBnNumber(score)} / {toBnNumber(questions.length)}
                </h2>
                <p className="text-sm text-stone-600">
                  {score >= Math.ceil(questions.length / 2)
                    ? 'দারুণ করেছেন! এই পাঠটি সম্পন্ন হিসেবে চিহ্নিত হয়েছে।'
                    : 'ভালো চেষ্টা! ভুলগুলো দেখে আরেকবার অনুশীলন করুন।'}
                </p>
                {wrongDetails.length > 0 && (
                  <div className="text-left space-y-2 bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <p className="text-sm font-semibold text-amber-900">ভুল উত্তরগুলোর ব্যাখ্যা:</p>
                    {wrongDetails.map((wd, idx) => (
                      <div key={idx} className="text-xs sm:text-sm text-amber-950 border-t border-amber-200/70 pt-2">
                        <p className="font-medium">{wd.prompt}</p>
                        <p className="text-amber-800">{wd.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={resetTest}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  আবার চেষ্টা করুন
                </button>
              </div>
            ) : currentQ ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold text-stone-500 tabular-nums">
                  <span>{pack.lesson.titleBn}</span>
                  <span>প্রশ্ন {toBnNumber(qIdx + 1)} / {toBnNumber(questions.length)}</span>
                </div>

                <h2 className="font-display text-lg font-semibold text-stone-900">
                  {currentQ.promptBn}
                </h2>

                {/* Listening audio */}
                {currentQ.type === 'listening' && currentQ.nativePrompt && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => playSpeech({ text: currentQ.nativePrompt!, languageCode: language.speechLangCode, languageNameBn: language.nameBn, slow: false })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      শুনুন
                    </button>
                    <button
                      type="button"
                      onClick={() => playSpeech({ text: currentQ.nativePrompt!, languageCode: language.speechLangCode, languageNameBn: language.nameBn, slow: true })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F3F1EC] text-stone-800 text-sm font-semibold cursor-pointer"
                    >
                      ধীরে
                    </button>
                  </div>
                )}

                {/* Multiple choice & Listening */}
                {(currentQ.type === 'multiple_choice' || currentQ.type === 'listening') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(currentQ.options || []).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => markResult(opt === currentQ.correctAnswer, opt)}
                        className="text-left px-4 py-3 rounded-xl border border-stone-200 bg-[#FAF9F6] hover:bg-[#F3F1EC] text-sm font-medium text-stone-900 disabled:opacity-70 cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {/* Matching */}
                {currentQ.type === 'matching' && currentQ.matchingPairs && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      {currentQ.matchingPairs.map((pair) => {
                        const done = matchedIds.includes(pair.id);
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            disabled={done || answered}
                            onClick={() => setMatchLeft(pair.id)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border text-sm cursor-pointer ${
                              done
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : matchLeft === pair.id
                                  ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                                  : 'bg-[#FAF9F6] border-stone-200 text-stone-900'
                            }`}
                          >
                            <span className="block font-semibold">{pair.nativeText}</span>
                            <span className="block text-xs opacity-80">{pair.pronunciationBn}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      {shuffledRightPairs.map((pair) => {
                        const done = matchedIds.includes(pair.id);
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            disabled={done || answered || !matchLeft}
                            onClick={() => {
                              if (matchLeft === pair.id) {
                                const next = [...matchedIds, pair.id];
                                setMatchedIds(next);
                                setMatchLeft(null);
                                if (next.length === currentQ.matchingPairs!.length) {
                                  markResult(true, 'সবগুলো মিলেছে');
                                }
                              } else {
                                markResult(false, 'ভুল মিল');
                              }
                            }}
                            className={`w-full text-left px-3 py-3 rounded-xl border text-sm cursor-pointer ${
                              done
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50'
                            }`}
                          >
                            {pair.meaningBn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fill blank */}
                {currentQ.type === 'fill_blank' && (
                  <div className="space-y-3">
                    <p className="text-lg font-semibold text-stone-900 bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
                      {currentQ.fillSentenceBefore}{' '}
                      <span className="inline-block min-w-20 border-b-2 border-[#0F4C5C] text-[#0F4C5C] text-center px-2">
                        {fillInput || '_____'}
                      </span>{' '}
                      {currentQ.fillSentenceAfter}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(currentQ.options || []).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={answered}
                          onClick={() => {
                            setFillInput(opt);
                            markResult(opt === currentQ.correctAnswer, opt);
                          }}
                          className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-[#F3F1EC] text-sm font-semibold cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={fillInput}
                        disabled={answered}
                        onChange={(e) => setFillInput(e.target.value)}
                        placeholder="উত্তর লিখুন..."
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                      />
                      <button
                        type="button"
                        disabled={answered || !fillInput.trim()}
                        onClick={() =>
                          markResult(
                            fillInput.trim().toLowerCase() === (currentQ.correctAnswer || '').trim().toLowerCase(),
                            fillInput.trim(),
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        যাচাই
                      </button>
                    </div>
                  </div>
                )}

                {/* Speaking */}
                {currentQ.type === 'speaking' && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-4 space-y-1">
                      <p className="text-xl font-bold text-stone-900" style={{ fontFamily: 'var(--font-devanagari)' }}>
                        {currentQ.targetNative}
                      </p>
                      <p className="text-sm text-[#0F4C5C]">উচ্চারণ: {currentQ.pronunciationBn}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={startSpeakingMic}
                        disabled={answered}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        {listeningMic ? 'শোনা হচ্ছে...' : 'মাইকে বলুন'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          playSpeech({
                            text: currentQ.targetNative || '',
                            languageCode: language.speechLangCode,
                            languageNameBn: language.nameBn,
                            slow: true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F3F1EC] text-stone-800 text-sm font-semibold cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                        ধীরে শুনুন
                      </button>
                    </div>

                    {(spokenText || editingSpoken) && (
                      <div className="rounded-xl border border-stone-200 p-3 space-y-2">
                        {editingSpoken ? (
                          <input
                            type="text"
                            value={spokenText}
                            onChange={(e) => setSpokenText(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                            placeholder="আপনি যা বলেছেন লিখুন..."
                          />
                        ) : (
                          <p className="text-sm text-stone-800">আপনি বলেছেন: <span className="font-semibold">{spokenText}</span></p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSpoken((v) => !v)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F3F1EC] text-xs font-semibold cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSpokenText('');
                              startSpeakingMic();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#F3F1EC] text-xs font-semibold cursor-pointer"
                          >
                            আবার বলুন
                          </button>
                          <button
                            type="button"
                            disabled={answered || !spokenText.trim()}
                            onClick={() => {
                              const norm = (s: string) => s.toLowerCase().replace(/[।.?!,\s]+/g, '');
                              const ok = norm(spokenText).includes(norm(currentQ.targetNative || '').slice(0, 4)) || norm(spokenText) === norm(currentQ.pronunciationBn || '');
                              markResult(ok, spokenText);
                            }}
                            className="px-4 py-1.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            উত্তর জমা দিন
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Feedback */}
                {answered && (
                  <div
                    className={`rounded-xl border p-3.5 text-sm space-y-2 ${
                      lastCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <p className="font-semibold flex items-center gap-1.5">
                      {lastCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <XCircle className="w-4 h-4 text-amber-700" />}
                      {lastCorrect ? 'সঠিক উত্তর! (+১৫ XP)' : 'ভুল হয়েছে — ব্যাখ্যা:'}
                    </p>
                    <p>{currentQ.explanationBn}</p>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      {qIdx + 1 >= questions.length ? 'ফলাফল দেখুন' : 'পরবর্তী প্রশ্ন'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* My Mistakes Mode */}
      {mode === 'mistakes' && (
        <section className="space-y-3">
          {langMistakes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
              <p className="font-display text-lg font-semibold text-stone-900">কোনো সংরক্ষিত ভুল নেই</p>
              <p className="text-sm text-stone-600 mt-1">
                ভয়েস চ্যাট বা পরীক্ষায় কোনো ভুল হলে তা স্বয়ংক্রিয়ভাবে এখানে সংরক্ষিত হবে।
              </p>
            </div>
          ) : (
            langMistakes.map((m) => (
              <div key={m.id} className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-amber-800 font-semibold">
                      {m.source === 'voice' ? 'ভয়েস চ্যাট' : 'পরীক্ষা'} থেকে সংরক্ষিত
                    </p>
                    <p className="text-sm text-stone-600">আপনি বলেছিলেন: {m.originalText}</p>
                    <p className="text-base font-bold text-stone-900" style={{ fontFamily: 'var(--font-devanagari)' }}>
                      সঠিক বাক্য: {m.correctNative}
                    </p>
                    {m.correctPronunciationBn && (
                      <p className="text-sm text-[#0F4C5C]">উচ্চারণ: {m.correctPronunciationBn}</p>
                    )}
                    <p className="text-xs sm:text-sm text-stone-700">{m.reasonBn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMistake(m.id)}
                    aria-label="মুছে ফেলুন"
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      playSpeech({
                        text: m.correctNative,
                        languageCode: language.speechLangCode,
                        languageNameBn: language.nameBn,
                        slow: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F1EC] text-xs font-semibold text-stone-800 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    ধীরে শুনুন
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeMistake(m.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    অনুশীলন করেছি (+৮ XP)
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* SM-2 Flashcards Mode */}
      {mode === 'flashcards' && activeCard && (
        <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-8 text-center space-y-5">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500 tabular-nums">
            <span>বাকি কার্ড: {toBnNumber(dueCount)}টি</span>
            <span>কার্ড {toBnNumber((cardIndex % flashcards.length) + 1)} / {toBnNumber(flashcards.length)}</span>
          </div>

          <div className="py-6 space-y-3">
            <p className="text-3xl sm:text-4xl font-bold text-stone-900" style={{ fontFamily: 'var(--font-devanagari)' }}>
              {activeCard.nativeText}
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => playSpeech({ text: activeCard.nativeText, languageCode: language.speechLangCode, languageNameBn: language.nameBn, slow: false })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F1EC] text-xs font-semibold text-stone-800 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                শুনুন
              </button>
              <button
                type="button"
                onClick={() => playSpeech({ text: activeCard.nativeText, languageCode: language.speechLangCode, languageNameBn: language.nameBn, slow: true })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F1EC] text-xs font-semibold text-stone-800 cursor-pointer"
              >
                ধীরে
              </button>
            </div>
          </div>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-sm font-semibold cursor-pointer"
            >
              উত্তর দেখুন
            </button>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-4 space-y-1">
                <p className="text-base font-semibold text-[#0F4C5C]">উচ্চারণ: {activeCard.pronunciationBn}</p>
                <p className="text-lg font-bold text-stone-900">অর্থ: {activeCard.meaningBn}</p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onReviewFlashcard(`${language.id}::${activeCard.id}`, 1, 4);
                    setRevealed(false);
                    setCardIndex((i) => i + 1);
                  }}
                  className="py-2.5 px-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  আবার দেখব (+৪ XP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReviewFlashcard(`${language.id}::${activeCard.id}`, 3, 10);
                    setRevealed(false);
                    setCardIndex((i) => i + 1);
                  }}
                  className="py-2.5 px-2 rounded-xl bg-[#F3F1EC] border border-stone-200 text-stone-900 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  মনে আছে (+১০ XP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReviewFlashcard(`${language.id}::${activeCard.id}`, 5, 12);
                    setRevealed(false);
                    setCardIndex((i) => i + 1);
                  }}
                  className="py-2.5 px-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  খুব সহজ (+১২ XP)
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
