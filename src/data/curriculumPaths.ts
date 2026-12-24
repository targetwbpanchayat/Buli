import type {
  CurriculumTab,
  GeneratedLessonPack,
  LanguageEntry,
  LessonTestQuestion,
  TeacherLesson,
  TopicId,
  TopicMeta,
} from '../types/language';
import { ENGLISH_TOPICS } from './curriculum/englishTopics';
import { HINDI_TOPICS } from './curriculum/hindiTopics';
import { SANSKRIT_TOPICS } from './curriculum/sanskritTopics';

export const GENERATED_LESSONS_STORAGE_KEY = 'buli_generated_lessons_v1';

export const GRAMMAR_TOPICS: TopicMeta[] = [
  { id: 'sounds', tab: 'grammar', order: 1, titleBn: 'ধ্বনি ও উচ্চারণ', subtitleBn: 'স্বর ও ব্যঞ্জন ধ্বনির সঠিক উচ্চারণ' },
  { id: 'script', tab: 'grammar', order: 2, titleBn: 'লিপি ও বর্ণমালা', subtitleBn: 'বর্ণ চেনা, মাত্রা ও যুক্তাক্ষর' },
  { id: 'nouns', tab: 'grammar', order: 3, titleBn: 'বিশেষ্য (Nouns)', subtitleBn: 'ব্যক্তি, বস্তু ও স্থানের নামপদ' },
  { id: 'gender', tab: 'grammar', order: 4, titleBn: 'লিঙ্গ (Gender)', subtitleBn: 'পুংলিঙ্গ, স্ত্রীলিঙ্গ বা ক্লীবলিঙ্গের নিয়ম' },
  { id: 'number', tab: 'grammar', order: 5, titleBn: 'বচন (Number)', subtitleBn: 'একবচন ও বহুবচন গঠনের নিয়ম' },
  { id: 'pronouns', tab: 'grammar', order: 6, titleBn: 'সর্বনাম (Pronouns)', subtitleBn: 'আমি, তুমি, আপনি, সে ও সম্মানসূচক রূপ' },
  { id: 'cases', tab: 'grammar', order: 7, titleBn: 'কারক ও বিভক্তি', subtitleBn: 'নে, কো, সে / বিভক্তি ও অব্যয়ের ব্যবহার' },
  { id: 'verbs', tab: 'grammar', order: 8, titleBn: 'ক্রিয়া (Verbs)', subtitleBn: 'মূল ধাতু ও সাধারণ কাজের ক্রিয়াপদ' },
  { id: 'tenses', tab: 'grammar', order: 9, titleBn: 'কাল (Tenses)', subtitleBn: 'বর্তমান, অতীত ও ভবিষ্যৎ কাল' },
  { id: 'sentence_building', tab: 'grammar', order: 10, titleBn: 'বাক্য গঠন', subtitleBn: 'প্রশ্নবোধক, না-বাচক ও পূর্ণাঙ্গ বাক্য' },
];

export const PHRASE_TOPICS: TopicMeta[] = [
  { id: 'greetings', tab: 'phrases', order: 1, titleBn: 'অভিবাদন ও পরিচিতি', subtitleBn: 'নমস্কার, নাম বলা ও কুশল জিজ্ঞাসা' },
  { id: 'family', tab: 'phrases', order: 2, titleBn: 'পরিবার ও সম্পর্ক', subtitleBn: 'মা-বাবা, ভাই-বোন ও বাড়ির কথা' },
  { id: 'numbers', tab: 'phrases', order: 3, titleBn: 'সংখ্যা ও সময়', subtitleBn: '১–১০, দাম ও ঘড়ির সময় বলা' },
  { id: 'market', tab: 'phrases', order: 4, titleBn: 'বাজার ও কেনাকাটা', subtitleBn: 'দামদর, ওজন ও রসিদ চাওয়া' },
  { id: 'food', tab: 'phrases', order: 5, titleBn: 'খাবার ও জল', subtitleBn: 'খাবার অর্ডার, স্বাদ ও পছন্দ বলা' },
  { id: 'travel', tab: 'phrases', order: 6, titleBn: 'ভ্রমণ ও পথনির্দেশ', subtitleBn: 'স্টেশন, ভাড়া ও রাস্তা জিজ্ঞাসা' },
  { id: 'health', tab: 'phrases', order: 7, titleBn: 'স্বাস্থ্য ও ডাক্তার', subtitleBn: 'জ্বর, ব্যথা ও ওষুধের নিয়ম বোঝা' },
  { id: 'work', tab: 'phrases', order: 8, titleBn: 'কর্মক্ষেত্র ও পড়াশোনা', subtitleBn: 'অফিস, সহকর্মী ও বিনয়ী অনুরোধ' },
];

export const ALL_TOPICS: TopicMeta[] = [...GRAMMAR_TOPICS, ...PHRASE_TOPICS];

export function getTopicMeta(tab: CurriculumTab, topicId: TopicId): TopicMeta {
  const list = tab === 'grammar' ? GRAMMAR_TOPICS : PHRASE_TOPICS;
  return list.find((t) => t.id === topicId) ?? list[0];
}

export function getTopicsByTab(tab: CurriculumTab): TopicMeta[] {
  return tab === 'grammar' ? GRAMMAR_TOPICS : PHRASE_TOPICS;
}

export function lessonStorageKey(languageId: string, tab: CurriculumTab, topicId: TopicId): string {
  return `${languageId}::${tab}::${topicId}`;
}

export function loadSavedLessonPacks(): Record<string, GeneratedLessonPack> {
  try {
    const raw = localStorage.getItem(GENERATED_LESSONS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, GeneratedLessonPack>;
  } catch {
    return {};
  }
}

export function saveLessonPack(
  languageId: string,
  tab: CurriculumTab,
  topicId: TopicId,
  pack: GeneratedLessonPack,
): void {
  try {
    const all = loadSavedLessonPacks();
    all[lessonStorageKey(languageId, tab, topicId)] = pack;
    localStorage.setItem(GENERATED_LESSONS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (i * 7 + 3) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildTestsFromLesson(lesson: TeacherLesson): LessonTestQuestion[] {
  const ex = lesson.examples.filter((item) => item.nativeText && item.meaningBn && item.pronunciationBn !== 'যাচাই করা হয়নি');
  if (ex.length === 0) return [];

  const questions: LessonTestQuestion[] = [];
  const meanings = Array.from(new Set(ex.map((e) => e.meaningBn)));

  // 1. Multiple choice
  const q1 = ex[0];
  const distractors1 = meanings.filter((m) => m !== q1.meaningBn).slice(0, 3);
  while (distractors1.length < 3) {
    distractors1.push(['অন্যান্য অর্থ', 'ভিন্ন বাক্য', 'পরিচিত শব্দ'][distractors1.length] || 'ভিন্ন অর্থ');
  }
  questions.push({
    id: `${lesson.id}_mc`,
    type: 'multiple_choice',
    promptBn: `"${q1.nativeText}" (${q1.pronunciationBn}) — এর সঠিক বাংলা অর্থ কী?`,
    nativePrompt: q1.nativeText,
    pronunciationBn: q1.pronunciationBn,
    options: shuffle([q1.meaningBn, ...distractors1]),
    correctAnswer: q1.meaningBn,
    explanationBn: `"${q1.nativeText}" (${q1.pronunciationBn}) শব্দের অর্থ হলো "${q1.meaningBn}"।`,
  });

  // 2. Matching (3 unique pairs)
  if (ex.length >= 3) {
    const pairs = ex.slice(0, 3).map((item, idx) => ({
      id: `${lesson.id}_pair_${idx}`,
      nativeText: item.nativeText,
      pronunciationBn: item.pronunciationBn,
      meaningBn: item.meaningBn,
    }));
    questions.push({
      id: `${lesson.id}_match`,
      type: 'matching',
      promptBn: 'বামদিকের শব্দের সাথে ডানদিকের সঠিক বাংলা অর্থ মেলান:',
      matchingPairs: pairs,
      explanationBn: 'প্রতিটি মূল শব্দের উচ্চারণ ও বাংলা অর্থ মনে রাখলে দ্রুত কথোপকথনে সাহায্য করে।',
    });
  }

  // 3. Fill in the blank (multi-word example)
  const multiWord = ex.find((e) => e.nativeText.trim().split(/\s+/).length >= 2);
  if (multiWord) {
    const words = multiWord.nativeText.trim().split(/\s+/);
    const lastRaw = words[words.length - 1];
    const cleanLast = lastRaw.replace(/[।.?!,]+$/g, '');
    const punct = lastRaw.slice(cleanLast.length);
    const before = words.slice(0, -1).join(' ');
    const otherWords = ex
      .flatMap((e) => e.nativeText.trim().split(/\s+/))
      .map((w) => w.replace(/[।.?!,]+$/g, ''))
      .filter((w) => w && w !== cleanLast);
    const uniqueOthers = Array.from(new Set(otherWords)).slice(0, 3);
    questions.push({
      id: `${lesson.id}_fill`,
      type: 'fill_blank',
      promptBn: `শূন্যস্থান পূরণ করুন (অর্থ: "${multiWord.meaningBn}"):`,
      fillSentenceBefore: before,
      fillSentenceAfter: punct,
      options: shuffle([cleanLast, ...uniqueOthers]),
      correctAnswer: cleanLast,
      pronunciationBn: multiWord.pronunciationBn,
      explanationBn: `সম্পূর্ণ বাক্যটি হলো: "${multiWord.nativeText}" (${multiWord.pronunciationBn})।`,
    });
  }

  // 4. Listening
  const qListen = ex[Math.min(1, ex.length - 1)];
  const distractorsL = meanings.filter((m) => m !== qListen.meaningBn).slice(0, 3);
  while (distractorsL.length < 3) {
    distractorsL.push(['অন্য অর্থ', 'ভিন্ন উত্তর', 'সাধারণ বাক্য'][distractorsL.length] || 'ভিন্ন উত্তর');
  }
  questions.push({
    id: `${lesson.id}_listen`,
    type: 'listening',
    promptBn: 'অডিওটি মনোযোগ দিয়ে শুনুন এবং সঠিক বাংলা অর্থটি বেছে নিন:',
    nativePrompt: qListen.nativeText,
    pronunciationBn: qListen.pronunciationBn,
    options: shuffle([qListen.meaningBn, ...distractorsL]),
    correctAnswer: qListen.meaningBn,
    explanationBn: `অডিওতে বলা হয়েছিল "${qListen.nativeText}" (${qListen.pronunciationBn}), যার অর্থ "${qListen.meaningBn}"।`,
  });

  // 5. Speaking
  const qSpeak = ex[Math.min(2, ex.length - 1)];
  questions.push({
    id: `${lesson.id}_speak`,
    type: 'speaking',
    promptBn: `মাইকে স্পষ্টভাবে বলুন (অর্থ: "${qSpeak.meaningBn}"):`,
    targetNative: qSpeak.nativeText,
    pronunciationBn: qSpeak.pronunciationBn,
    correctAnswer: qSpeak.nativeText,
    explanationBn: `লক্ষ্য বাক্য: "${qSpeak.nativeText}" — উচ্চারণ: ${qSpeak.pronunciationBn}।`,
  });

  return questions;
}

export function buildLocalFallbackLesson(
  language: LanguageEntry,
  tab: CurriculumTab,
  topicId: TopicId,
): GeneratedLessonPack {
  // 1. Check saved expanded packs in localStorage
  const savedAll = loadSavedLessonPacks();
  const saved = savedAll[lessonStorageKey(language.id, tab, topicId)];
  if (saved?.lesson?.examples?.length) {
    return saved;
  }

  const meta = getTopicMeta(tab, topicId);

  // 2. Check curated verified packs for Hindi, Sanskrit, English
  const curatedMap =
    language.id === 'hindi'
      ? HINDI_TOPICS
      : language.id === 'sanskrit'
        ? SANSKRIT_TOPICS
        : language.id === 'english'
          ? ENGLISH_TOPICS
          : null;

  if (curatedMap && curatedMap[topicId]) {
    const seed = curatedMap[topicId];
    const lesson: TeacherLesson = {
      ...seed,
      id: `${language.id}_${tab}_${topicId}`,
      languageId: language.id,
      topicId,
      verified: true,
    };
    return { lesson, tests: buildTestsFromLesson(lesson) };
  }

  // 3. Honest scaffold for unverified languages (never inventing words)
  const fallbackItems = [
    ...language.lessons.script,
    ...language.lessons.words,
    ...language.lessons.sentences,
    ...language.lessons.conversation,
  ].slice(0, 4);

  const lesson: TeacherLesson = {
    id: `${language.id}_${tab}_${topicId}`,
    languageId: language.id,
    tab,
    topicId,
    order: meta.order,
    titleBn: meta.titleBn,
    subtitleBn: meta.subtitleBn,
    teacherExplanationBn: `${language.nameBn} (${language.nativeName}) ভাষার "${meta.titleBn}" পাঠটি এখনো বিশেষজ্ঞের দ্বারা যাচাই করা হয়নি। ভুল তথ্য এড়াতে আমরা কোনো বানানো শব্দ দেখাই না। আপনি চাইলে নিচের "নতুন পাঠ" বাটনে ক্লিক করে এআই খসড়া দেখতে পারেন (তবে সেটিও যাচাই করা হয়নি হিসেবে চিহ্নিত থাকবে)।`,
    examples: fallbackItems.map((it) => ({
      id: it.id,
      nativeText: it.nativeText,
      pronunciationBn: it.pronunciationBn,
      meaningBn: it.meaningBn,
      noteBn: it.noteBn,
    })),
    recapBn: 'যাচাইকৃত উদাহরণ যুক্ত হলে এই পাঠে পূর্ণাঙ্গ পরীক্ষা ও কথোপকথন চালু হবে।',
    verified: false,
    noticeBn: language.unverifiedNoticeBn || 'এই ভাষার উদাহরণগুলো এখনো যাচাই করা হয়নি।',
  };

  return { lesson, tests: buildTestsFromLesson(lesson) };
}
