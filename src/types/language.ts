export type LanguageCategory = 'eighth_schedule' | 'associate_official' | 'tribal_regional';

export type LanguageFamily =
  | 'ইন্দো-আর্য'
  | 'দ্রাবিড়'
  | 'অস্ট্রো-এশিয়াটিক'
  | 'তিব্বতি-বর্মী'
  | 'জার্মানিক';

export type IndianRegion =
  | 'উত্তর ভারত'
  | 'দক্ষিণ ভারত'
  | 'পূর্ব ভারত'
  | 'উত্তর-পূর্ব ভারত'
  | 'পশ্চিম ভারত'
  | 'মধ্য ভারত'
  | 'সর্বভারতীয়';

export type VoiceSupportLevel = 'full' | 'moderate' | 'weak' | 'none';
export type LearningLevel = 'script' | 'words' | 'sentences' | 'conversation';
export type RolePlayScenarioId = 'market' | 'travel' | 'doctor' | 'introductions';
export type CurriculumTab = 'grammar' | 'phrases';

export type GrammarTopicId =
  | 'sounds'
  | 'script'
  | 'nouns'
  | 'gender'
  | 'number'
  | 'pronouns'
  | 'cases'
  | 'verbs'
  | 'tenses'
  | 'sentence_building';

export type PhraseTopicId =
  | 'greetings'
  | 'family'
  | 'numbers'
  | 'market'
  | 'food'
  | 'travel'
  | 'health'
  | 'work';

export type TopicId = GrammarTopicId | PhraseTopicId;
export type TestQuestionType = 'multiple_choice' | 'matching' | 'fill_blank' | 'listening' | 'speaking';

export interface LessonLine {
  id: string;
  nativeText: string;
  pronunciationBn: string;
  meaningBn: string;
  noteBn?: string;
}

export interface ConversationTurn {
  id: string;
  speaker: 'teacher' | 'learner';
  speakerLabelBn: string;
  nativeText: string;
  pronunciationBn: string;
  meaningBn: string;
}

export interface TeacherLesson {
  id: string;
  languageId: string;
  tab: CurriculumTab;
  topicId: TopicId;
  order: number;
  titleBn: string;
  subtitleBn: string;
  teacherExplanationBn: string;
  examples: LessonLine[];
  dialogue?: ConversationTurn[];
  recapBn: string;
  verified: boolean;
  noticeBn?: string;
  generated?: boolean;
}

export interface MatchingPair {
  id: string;
  nativeText: string;
  pronunciationBn: string;
  meaningBn: string;
}

export interface LessonTestQuestion {
  id: string;
  type: TestQuestionType;
  promptBn: string;
  nativePrompt?: string;
  pronunciationBn?: string;
  options?: string[];
  correctAnswer?: string;
  matchingPairs?: MatchingPair[];
  fillSentenceBefore?: string;
  fillSentenceAfter?: string;
  targetNative?: string;
  explanationBn: string;
}

export interface LessonItem {
  id: string;
  nativeText: string;
  pronunciationBn: string;
  meaningBn: string;
  noteBn?: string;
  category?: string;
}

export interface RolePlayScenario {
  id: RolePlayScenarioId;
  titleBn: string;
  descriptionBn: string;
  locationBn: string;
  turns: ConversationTurn[];
}

export interface QuizQuestion {
  id: string;
  promptBn: string;
  targetNative?: string;
  pronunciationBn?: string;
  options: string[];
  correctIndex: number;
  explanationBn: string;
}

export interface LanguageEntry {
  id: string;
  nameBn: string;
  englishName: string;
  nativeName: string;
  category: LanguageCategory;
  categoryLabelBn: string;
  family: LanguageFamily;
  region: IndianRegion;
  scriptNameBn: string;
  speechLangCode: string;
  ttsSupported: boolean;
  liveSupported: boolean;
  voiceSupport: VoiceSupportLevel;
  contentStatus: 'complete' | 'starter_unverified';
  summaryBn: string;
  unverifiedNoticeBn?: string;
  lessons: Record<LearningLevel, LessonItem[]>;
  scenarios: RolePlayScenario[];
  quizzes: QuizQuestion[];
}

export interface VoiceThreePart {
  nativeText: string;
  pronunciationBn: string;
  meaningBn: string;
}

export interface VoiceCorrection {
  hasMistake: boolean;
  originalText: string;
  correctNative: string;
  correctPronunciationBn: string;
  correctMeaningBn: string;
  reasonBn: string;
}

export interface MistakeItem {
  id: string;
  languageId: string;
  source: 'voice' | 'test';
  originalText: string;
  correctNative: string;
  correctPronunciationBn: string;
  correctMeaningBn: string;
  reasonBn: string;
  createdAt: number;
}

export interface TopicMeta {
  id: TopicId;
  tab: CurriculumTab;
  order: number;
  titleBn: string;
  subtitleBn: string;
}

export interface GeneratedLessonPack {
  lesson: TeacherLesson;
  tests: LessonTestQuestion[];
}

export interface VoiceLaunchContext {
  topicTitleBn?: string;
  step?: 'listen' | 'repeat' | 'qa' | 'roleplay';
  scenarioId?: RolePlayScenarioId;
  expectedWords?: string[];
  targetPhrase?: string;
}

export interface TestAttemptRecord {
  id: string;
  languageId: string;
  tab: CurriculumTab;
  topicId: TopicId;
  topicTitleBn: string;
  score: number;
  total: number;
  percent: number;
  xpEarned: number;
  timestamp: number;
}

export interface DailyActivityLog {
  xpEarned: number;
  lessonsDone: number;
  testsDone: number;
  voiceDone: number;
  cardsDone: number;
}

export interface SrsCardState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: number;
  lastQuality: number;
}

export interface UserProgress {
  xp: number;
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  cards: Record<string, SrsCardState>;
  completedQuizIds: string[];
  completedLessonIds: string[];
  mistakes: MistakeItem[];
  lastLocation?: {
    languageId: string;
    tab: CurriculumTab;
    topicId: TopicId;
  };
  dailyGoalXp: number;
  todayXp: number;
  voiceSessionsCount: number;
  testHistory: TestAttemptRecord[];
  dailyLogs: Record<string, DailyActivityLog>;
  unlockedTrophies: Record<string, number>;
  claimedGiftDates: string[];
}

export interface AuthUserProfile {
  id: string;
  displayName: string;
  username?: string;
  email?: string;
  role: 'user' | 'admin';
  provider: 'google' | 'custom';
  defaultLanguageId?: string;
  active?: boolean;
}
