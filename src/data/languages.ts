import type {
  IndianRegion,
  LanguageCategory,
  LanguageEntry,
  LanguageFamily,
  RolePlayScenario,
  VoiceSupportLevel,
} from '../types/language';
import { ENGLISH_LESSONS, ENGLISH_QUIZZES, ENGLISH_SCENARIOS } from './lessons/english';
import { HINDI_LESSONS, HINDI_QUIZZES, HINDI_SCENARIOS } from './lessons/hindi';
import { SANSKRIT_LESSONS, SANSKRIT_QUIZZES, SANSKRIT_SCENARIOS } from './lessons/sanskrit';

export const DEFAULT_LANGUAGE_ID = 'hindi';

export const ALL_REGIONS: IndianRegion[] = [
  'উত্তর ভারত',
  'দক্ষিণ ভারত',
  'পূর্ব ভারত',
  'উত্তর-পূর্ব ভারত',
  'পশ্চিম ভারত',
  'মধ্য ভারত',
  'সর্বভারতীয়',
];

export const ALL_FAMILIES: LanguageFamily[] = [
  'ইন্দো-আর্য',
  'দ্রাবিড়',
  'অস্ট্রো-এশিয়াটিক',
  'তিব্বতি-বর্মী',
  'জার্মানিক',
];

function categoryLabelFor(cat: LanguageCategory, id: string): string {
  if (id === 'sanskrit') return 'অষ্টম তফসিলভুক্ত ধ্রুপদী ভাষা';
  if (id === 'english') return 'ভারতের সহযোগী সরকারি ভাষা';
  if (cat === 'eighth_schedule') return 'অষ্টম তফসিলভুক্ত ভাষা';
  if (cat === 'associate_official') return 'সহযোগী সরকারি ভাষা';
  return 'জনজাতি ও আঞ্চলিক ভাষা';
}

function buildScaffoldScenarios(id: string, nameBn: string): RolePlayScenario[] {
  const placeholder = (turnId: string, label: string, intent: string) => ({
    id: `${id}_${turnId}`,
    speaker: 'teacher' as const,
    speakerLabelBn: label,
    nativeText: `(${nameBn} — যাচাই করা হয়নি)`,
    pronunciationBn: 'যাচাই করা হয়নি',
    meaningBn: intent,
  });

  return [
    {
      id: 'introductions',
      titleBn: 'পরিচিতি',
      descriptionBn: `${nameBn} ভাষায় পরিচিতি (যাচাইকৃত সংলাপ যোগ হচ্ছে)`,
      locationBn: 'প্রথম সাক্ষাৎ',
      turns: [
        placeholder('i1', 'শিক্ষক', 'অভিবাদন ও নাম জিজ্ঞাসা করা'),
        placeholder('i2', 'আপনি', 'নিজের নাম ও কোথা থেকে এসেছেন তা বলা'),
      ],
    },
    {
      id: 'market',
      titleBn: 'বাজার',
      descriptionBn: `${nameBn} ভাষায় কেনাকাটা ও দামদর (যাচাই করা হয়নি)`,
      locationBn: 'স্থানীয় বাজার',
      turns: [
        placeholder('m1', 'দোকানদার', 'কী প্রয়োজন জিজ্ঞাসা করা'),
        placeholder('m2', 'আপনি', 'দাম জানতে চাওয়া'),
      ],
    },
    {
      id: 'travel',
      titleBn: 'ভ্রমণ',
      descriptionBn: `${nameBn} ভাষায় পথনির্দেশ (যাচাই করা হয়নি)`,
      locationBn: 'রাস্তা / স্টেশন',
      turns: [
        placeholder('t1', 'আপনি', 'গন্তব্য ও রাস্তা জিজ্ঞাসা করা'),
        placeholder('t2', 'পথচারী', 'দিকনির্দেশ বলা'),
      ],
    },
    {
      id: 'doctor',
      titleBn: 'ডাক্তার',
      descriptionBn: `${nameBn} ভাষায় স্বাস্থ্য পরামর্শ (যাচাই করা হয়নি)`,
      locationBn: 'ক্লিনিক',
      turns: [
        placeholder('d1', 'ডাক্তার', 'অসুবিধার কথা জানতে চাওয়া'),
        placeholder('d2', 'আপনি', 'জ্বর বা ব্যথার কথা জানানো'),
      ],
    },
  ];
}

function buildScaffoldLanguage(spec: {
  id: string;
  nameBn: string;
  englishName: string;
  nativeName: string;
  category: LanguageCategory;
  family: LanguageFamily;
  region: IndianRegion;
  scriptNameBn: string;
  speechLangCode: string;
  ttsSupported: boolean;
  liveSupported: boolean;
  voiceSupport: VoiceSupportLevel;
}): LanguageEntry {
  const notice = `এই ভাষার (${spec.nameBn}) নিজস্ব শব্দভাণ্ডার এখনো স্থানীয় ভাষাভাষী বিশেষজ্ঞের দ্বারা যাচাই করা হয়নি। ভুল তথ্য এড়াতে কোনো কাল্পনিক শব্দ যোগ করা হয়নি।`;
  const placeholderItem = (suffix: string, meaningBn: string) => ({
    id: `${spec.id}_${suffix}`,
    nativeText: `${spec.nativeName} — যাচাই করা হয়নি`,
    pronunciationBn: 'যাচাই করা হয়নি',
    meaningBn,
    noteBn: 'ভবিষ্যতে যাচাইকৃত উদাহরণ যুক্ত হবে',
  });

  return {
    id: spec.id,
    nameBn: spec.nameBn,
    englishName: spec.englishName,
    nativeName: spec.nativeName,
    category: spec.category,
    categoryLabelBn: categoryLabelFor(spec.category, spec.id),
    family: spec.family,
    region: spec.region,
    scriptNameBn: spec.scriptNameBn,
    speechLangCode: spec.speechLangCode,
    ttsSupported: spec.ttsSupported,
    liveSupported: spec.liveSupported,
    voiceSupport: spec.voiceSupport,
    contentStatus: 'starter_unverified',
    summaryBn: `${spec.nameBn} (${spec.nativeName}) — ${spec.region}-এর ${spec.family} পরিবারভুক্ত ভাষা।`,
    unverifiedNoticeBn: notice,
    lessons: {
      script: [placeholderItem('sc1', `${spec.scriptNameBn} লিপির পরিচিতি ও ধ্বনি (যাচাই করা হয়নি)`)],
      words: [placeholderItem('wd1', 'মৌলিক নিত্যপ্রয়োজনীয় শব্দ (যাচাই করা হয়নি)')],
      sentences: [placeholderItem('sn1', 'সহজ দৈনন্দিন বাক্য গঠন (যাচাই করা হয়নি)')],
      conversation: [placeholderItem('cv1', 'সাধারণ কথোপকথনের অনুশীলন (যাচাই করা হয়নি)')],
    },
    scenarios: buildScaffoldScenarios(spec.id, spec.nameBn),
    quizzes: [],
  };
}

export const LANGUAGES: LanguageEntry[] = [
  {
    id: 'hindi',
    nameBn: 'হিন্দি',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    category: 'eighth_schedule',
    categoryLabelBn: categoryLabelFor('eighth_schedule', 'hindi'),
    family: 'ইন্দো-আর্য',
    region: 'উত্তর ভারত',
    scriptNameBn: 'দেবনাগরী লিপি',
    speechLangCode: 'hi-IN',
    ttsSupported: true,
    liveSupported: true,
    voiceSupport: 'full',
    contentStatus: 'complete',
    summaryBn: 'ভারতের সর্বাধিক প্রচলিত সংযোগ ভাষা—ভ্রমণ, কর্মক্ষেত্র ও দৈনন্দিন আলাপে অত্যন্ত কার্যকর।',
    lessons: HINDI_LESSONS,
    scenarios: HINDI_SCENARIOS,
    quizzes: HINDI_QUIZZES,
  },
  {
    id: 'sanskrit',
    nameBn: 'সংস্কৃত',
    englishName: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    category: 'eighth_schedule',
    categoryLabelBn: categoryLabelFor('eighth_schedule', 'sanskrit'),
    family: 'ইন্দো-আর্য',
    region: 'সর্বভারতীয়',
    scriptNameBn: 'দেবনাগরী লিপি',
    speechLangCode: 'sa-IN',
    ttsSupported: true,
    liveSupported: true,
    voiceSupport: 'moderate',
    contentStatus: 'complete',
    summaryBn: 'ভারতের প্রাচীন ধ্রুপদী ভাষা—বাংলা ও বহু ভারতীয় ভাষার শব্দভাণ্ডারের মূল উৎস।',
    lessons: SANSKRIT_LESSONS,
    scenarios: SANSKRIT_SCENARIOS,
    quizzes: SANSKRIT_QUIZZES,
  },
  {
    id: 'english',
    nameBn: 'ইংরেজি',
    englishName: 'English',
    nativeName: 'English',
    category: 'associate_official',
    categoryLabelBn: categoryLabelFor('associate_official', 'english'),
    family: 'জার্মানিক',
    region: 'সর্বভারতীয়',
    scriptNameBn: 'লাতিন (রোমান) লিপি',
    speechLangCode: 'en-IN',
    ttsSupported: true,
    liveSupported: true,
    voiceSupport: 'full',
    contentStatus: 'complete',
    summaryBn: 'ভারতের সহযোগী সরকারি ভাষা—উচ্চশিক্ষা, প্রযুক্তি ও পেশাগত যোগাযোগের জন্য অপরিহার্য।',
    lessons: ENGLISH_LESSONS,
    scenarios: ENGLISH_SCENARIOS,
    quizzes: ENGLISH_QUIZZES,
  },
  buildScaffoldLanguage({ id: 'bengali', nameBn: 'বাংলা', englishName: 'Bengali', nativeName: 'বাংলা', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পূর্ব ভারত', scriptNameBn: 'বাংলা লিপি', speechLangCode: 'bn-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'full' }),
  buildScaffoldLanguage({ id: 'assamese', nameBn: 'অসমীয়া', englishName: 'Assamese', nativeName: 'অসমীয়া', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'অসমীয়া লিপি', speechLangCode: 'as-IN', ttsSupported: true, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'odia', nameBn: 'ওড়িয়া', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পূর্ব ভারত', scriptNameBn: 'ওড়িয়া লিপি', speechLangCode: 'or-IN', ttsSupported: true, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'maithili', nameBn: 'মৈথিলী', englishName: 'Maithili', nativeName: 'मैथिली', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পূর্ব ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'hi-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'santali', nameBn: 'সাঁওতালি', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', category: 'eighth_schedule', family: 'অস্ট্রো-এশিয়াটিক', region: 'পূর্ব ভারত', scriptNameBn: 'অল চিকি লিপি', speechLangCode: 'sat-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'bodo', nameBn: 'বড়ো', englishName: 'Bodo', nativeName: 'बड़ो', category: 'eighth_schedule', family: 'তিব্বতি-বর্মী', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'brx-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'manipuri', nameBn: 'মণিপুরি (মৈতৈ)', englishName: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', category: 'eighth_schedule', family: 'তিব্বতি-বর্মী', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'মৈতৈ মায়েক ও বাংলা লিপি', speechLangCode: 'mni-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'nepali', nameBn: 'নেপালি', englishName: 'Nepali', nativeName: 'नेपाली', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পূর্ব ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'ne-NP', ttsSupported: true, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'marathi', nameBn: 'মারাঠি', englishName: 'Marathi', nativeName: 'मराठी', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পশ্চিম ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'mr-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'gujarati', nameBn: 'গুজরাটি', englishName: 'Gujarati', nativeName: 'ગુજરાતી', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পশ্চিম ভারত', scriptNameBn: 'গুজরাটি লিপি', speechLangCode: 'gu-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'konkani', nameBn: 'কোঙ্কণী', englishName: 'Konkani', nativeName: 'कोंकणी', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পশ্চিম ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'kok-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'punjabi', nameBn: 'পাঞ্জাবি', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'উত্তর ভারত', scriptNameBn: 'গুরুমুখী লিপি', speechLangCode: 'pa-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'urdu', nameBn: 'উর্দু', englishName: 'Urdu', nativeName: 'اردو', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'উত্তর ভারত', scriptNameBn: 'ফারসি-আরবি (নাস্তালিক)', speechLangCode: 'ur-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'kashmiri', nameBn: 'কাশ্মীরি', englishName: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'উত্তর ভারত', scriptNameBn: 'আরবি-ফারসি ও দেবনাগরী', speechLangCode: 'ks-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'dogri', nameBn: 'ডোগরি', englishName: 'Dogri', nativeName: 'डोगरी', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'উত্তর ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'doi-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'sindhi', nameBn: 'সিন্ধি', englishName: 'Sindhi', nativeName: 'सिन्धी / سنڌي', category: 'eighth_schedule', family: 'ইন্দো-আর্য', region: 'পশ্চিম ভারত', scriptNameBn: 'দেবনাগরী ও আরবি-সিন্ধি', speechLangCode: 'sd-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'tamil', nameBn: 'তামিল', englishName: 'Tamil', nativeName: 'தமிழ்', category: 'eighth_schedule', family: 'দ্রাবিড়', region: 'দক্ষিণ ভারত', scriptNameBn: 'তামিল লিপি', speechLangCode: 'ta-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'telugu', nameBn: 'তেলুগু', englishName: 'Telugu', nativeName: 'తెలుగు', category: 'eighth_schedule', family: 'দ্রাবিড়', region: 'দক্ষিণ ভারত', scriptNameBn: 'তেলুগু লিপি', speechLangCode: 'te-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'kannada', nameBn: 'কন্নড়', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', category: 'eighth_schedule', family: 'দ্রাবিড়', region: 'দক্ষিণ ভারত', scriptNameBn: 'কন্নড় লিপি', speechLangCode: 'kn-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'malayalam', nameBn: 'মালায়ালম', englishName: 'Malayalam', nativeName: 'മലയാളം', category: 'eighth_schedule', family: 'দ্রাবিড়', region: 'দক্ষিণ ভারত', scriptNameBn: 'মালায়ালম লিপি', speechLangCode: 'ml-IN', ttsSupported: true, liveSupported: true, voiceSupport: 'moderate' }),
  buildScaffoldLanguage({ id: 'gondi', nameBn: 'গোন্ডি', englishName: 'Gondi', nativeName: 'गोंडी / కోయ', category: 'tribal_regional', family: 'দ্রাবিড়', region: 'মধ্য ভারত', scriptNameBn: 'দেবনাগরী ও গুনজালা', speechLangCode: 'gon-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'bhili', nameBn: 'ভিলি', englishName: 'Bhili', nativeName: 'भीली', category: 'tribal_regional', family: 'ইন্দো-আর্য', region: 'পশ্চিম ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'bhb-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'kurukh', nameBn: 'কুরুখ (ওরাওঁ)', englishName: 'Kurukh (Oraon)', nativeName: 'कुड़ुख़ / 𑴌𑴟𑴫𑴽', category: 'tribal_regional', family: 'দ্রাবিড়', region: 'পূর্ব ভারত', scriptNameBn: 'দেবনাগরী ও তোলং সিকি', speechLangCode: 'kru-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'mundari', nameBn: 'মুন্ডারি', englishName: 'Mundari', nativeName: 'मुंडारी / 𑴤𑴴𑴟𑴠𑴟𑴱𑴦𑴲', category: 'tribal_regional', family: 'অস্ট্রো-এশিয়াটিক', region: 'পূর্ব ভারত', scriptNameBn: 'দেবনাগরী ও মুন্ডারি বাণী', speechLangCode: 'unr-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'ho', nameBn: 'হো', englishName: 'Ho', nativeName: 'हो / 𑢹𑣉𑣉', category: 'tribal_regional', family: 'অস্ট্রো-এশিয়াটিক', region: 'পূর্ব ভারত', scriptNameBn: 'ওয়ারাং চিতি ও দেবনাগরী', speechLangCode: 'hoc-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'khasi', nameBn: 'খাসি', englishName: 'Khasi', nativeName: 'Ka Ktien Khasi', category: 'tribal_regional', family: 'অস্ট্রো-এশিয়াটিক', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'লাতিন (রোমান) লিপি', speechLangCode: 'kha-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'garo', nameBn: 'গারো (আ·চিক)', englishName: 'Garo (A·chik)', nativeName: 'A·chikku', category: 'tribal_regional', family: 'তিব্বতি-বর্মী', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'লাতিন (রোমান) লিপি', speechLangCode: 'grt-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'mizo', nameBn: 'মিজো', englishName: 'Mizo', nativeName: 'Mizo ṭawng', category: 'tribal_regional', family: 'তিব্বতি-বর্মী', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'লাতিন (রোমান) লিপি', speechLangCode: 'lus-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'kokborok', nameBn: 'ককবরক', englishName: 'Kokborok', nativeName: 'Kokborok', category: 'tribal_regional', family: 'তিব্বতি-বর্মী', region: 'উত্তর-পূর্ব ভারত', scriptNameBn: 'লাতিন ও বাংলা লিপি', speechLangCode: 'trp-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'tulu', nameBn: 'তুলু', englishName: 'Tulu', nativeName: 'ತುಳು', category: 'tribal_regional', family: 'দ্রাবিড়', region: 'দক্ষিণ ভারত', scriptNameBn: 'কন্নড় ও তিগালারি লিপি', speechLangCode: 'tcy-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
  buildScaffoldLanguage({ id: 'bhojpuri', nameBn: 'ভোজপুরি', englishName: 'Bhojpuri', nativeName: 'भोजपुरी', category: 'tribal_regional', family: 'ইন্দো-আর্য', region: 'পূর্ব ভারত', scriptNameBn: 'দেবনাগরী লিপি', speechLangCode: 'bho-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'weak' }),
  buildScaffoldLanguage({ id: 'rajbanshi', nameBn: 'রাজবংশী (কামতাপুরী)', englishName: 'Rajbanshi (Kamtapuri)', nativeName: 'রাজবংশী / কামতাপুরী', category: 'tribal_regional', family: 'ইন্দো-আর্য', region: 'পূর্ব ভারত', scriptNameBn: 'বাংলা লিপি', speechLangCode: 'rjs-IN', ttsSupported: false, liveSupported: false, voiceSupport: 'none' }),
];

export function getLanguageById(id: string): LanguageEntry {
  return LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];
}
