import type { LearningLevel, LessonItem, QuizQuestion, RolePlayScenario } from '../../types/language';

export const SANSKRIT_LESSONS: Record<LearningLevel, LessonItem[]> = {
  script: [
    { id: 'sa_s1', nativeText: 'अ', pronunciationBn: 'অ', meaningBn: 'হ্রস্ব স্বরবর্ণ অ' },
    { id: 'sa_s2', nativeText: 'आ', pronunciationBn: 'আ', meaningBn: 'দীর্ঘ স্বরবর্ণ আ' },
    { id: 'sa_s3', nativeText: 'ऋ', pronunciationBn: 'ঋ', meaningBn: 'সংস্কৃত স্বরবর্ণ ঋ' },
    { id: 'sa_s4', nativeText: 'क', pronunciationBn: 'ক', meaningBn: 'ক-বর্গের প্রথম বর্ণ' },
    { id: 'sa_s5', nativeText: 'म', pronunciationBn: 'ম', meaningBn: 'অনুনাসিক ওষ্ঠ্য বর্ণ ম' },
    { id: 'sa_s6', nativeText: 'स', pronunciationBn: 'স', meaningBn: 'দন্ত্য স' },
    { id: 'sa_s7', nativeText: 'ः', pronunciationBn: 'বিসর্গ (হ্)', meaningBn: 'শব্দের শেষে বিসর্গ ধ্বনি' },
    { id: 'sa_s8', nativeText: 'म्', pronunciationBn: 'ম্ (হলন্ত)', meaningBn: 'হলন্ত ম ধ্বনি' },
  ],
  words: [
    { id: 'sa_w1', nativeText: 'नमस्कारः', pronunciationBn: 'নমস্কারঃ', meaningBn: 'নমস্কার' },
    { id: 'sa_w2', nativeText: 'धन्यवादः', pronunciationBn: 'ধন্যবাদঃ', meaningBn: 'ধন্যবাদ' },
    { id: 'sa_w3', nativeText: 'जलम्', pronunciationBn: 'জলম্', meaningBn: 'জল' },
    { id: 'sa_w4', nativeText: 'पुस्तकम्', pronunciationBn: 'পুস্তকম্', meaningBn: 'বই' },
    { id: 'sa_w5', nativeText: 'मित्रम्', pronunciationBn: 'মিত্রম্', meaningBn: 'বন্ধু' },
    { id: 'sa_w6', nativeText: 'गृहम्', pronunciationBn: 'গৃহম্', meaningBn: 'বাড়ি' },
    { id: 'sa_w7', nativeText: 'आपणः', pronunciationBn: 'আপণঃ', meaningBn: 'বাজার / দোকান' },
    { id: 'sa_w8', nativeText: 'शुभम्', pronunciationBn: 'শুভম্', meaningBn: 'মঙ্গল / শুভ' },
  ],
  sentences: [
    { id: 'sa_sen1', nativeText: 'मम नाम सुदीपः।', pronunciationBn: 'মম নাম সুদীপঃ।', meaningBn: 'আমার নাম সুদীপ।' },
    { id: 'sa_sen2', nativeText: 'भवतः नाम किम्?', pronunciationBn: 'ভবতঃ নাম কিম্?', meaningBn: 'আপনার নাম কী? (পুংলিঙ্গ)' },
    { id: 'sa_sen3', nativeText: 'अहं कुशली अस्मि।', pronunciationBn: 'অহং কুশলী অস্মি।', meaningBn: 'আমি ভালো আছি।' },
    { id: 'sa_sen4', nativeText: 'मह्यं जलं ददातु।', pronunciationBn: 'মহ্যং জলং দদাতু।', meaningBn: 'আমাকে জল দিন।' },
    { id: 'sa_sen5', nativeText: 'एतस्य मूल्यं किम्?', pronunciationBn: 'এতস্য মূল্যং কিম্?', meaningBn: 'এটার দাম কত?' },
    { id: 'sa_sen6', nativeText: 'कृपया शनैः वदतु।', pronunciationBn: 'কৃপয়া শনৈঃ বদতু।', meaningBn: 'দয়া করে ধীরে বলুন।' },
  ],
  conversation: [
    { id: 'sa_c1', nativeText: 'अहं संस्कृतं पठामि।', pronunciationBn: 'অহং সংস্কৃতং পঠামি।', meaningBn: 'আমি সংস্কৃত পড়ছি।' },
    { id: 'sa_c2', nativeText: 'अহं वङ्गप्रदेशात् आगच्छामि।'.replace('হ', 'ह'), pronunciationBn: 'অহং বঙ্গপ্রদেশাৎ আগচ্ছামি।', meaningBn: 'আমি বাংলা থেকে এসেছি।' },
    { id: 'sa_c3', nativeText: 'मार्गः कुत्र अस्ति?', pronunciationBn: 'মার্গঃ কুত্র অস্তি?', meaningBn: 'রাস্তা কোথায়?' },
    { id: 'sa_c4', nativeText: 'पुनः मिलामः।', pronunciationBn: 'পুনঃ মিলামঃ।', meaningBn: 'আবার দেখা হবে।' },
  ],
};

export const SANSKRIT_SCENARIOS: RolePlayScenario[] = [
  {
    id: 'introductions',
    titleBn: 'পরিচিতি',
    descriptionBn: 'সংস্কৃতে নাম বলা ও কুশল বিনিময়',
    locationBn: 'প্রথম সাক্ষাৎ',
    turns: [
      { id: 'sa_i1', speaker: 'teacher', speakerLabelBn: 'শিক্ষক', nativeText: 'नमो नमः! भवतः नाम किम्?', pronunciationBn: 'নমো নমঃ! ভবতঃ নাম কিম্?', meaningBn: 'নমস্কার! আপনার নাম কী?' },
      { id: 'sa_i2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'नमो नमः! मम नाम अर्कः।', pronunciationBn: 'নমো নমঃ! মম নাম অর্কঃ।', meaningBn: 'নমস্কার! আমার নাম অর্ক।' },
      { id: 'sa_i3', speaker: 'teacher', speakerLabelBn: 'শিক্ষক', nativeText: 'भवान् कुतः आगतवान्?', pronunciationBn: 'ভবান্ কুতঃ আগতবান্?', meaningBn: 'আপনি কোথা থেকে এসেছেন?' },
      { id: 'sa_i4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'अहं कोलकातातः आगतवान्।', pronunciationBn: 'অহং কলকাতাতঃ আগতবান্।', meaningBn: 'আমি কলকাতা থেকে এসেছি।' },
    ],
  },
  {
    id: 'market',
    titleBn: 'বাজার',
    descriptionBn: 'সংস্কৃতে মূল্য জিজ্ঞাসা ও ক্রয়',
    locationBn: 'আপণঃ (বাজার)',
    turns: [
      { id: 'sa_m1', speaker: 'teacher', speakerLabelBn: 'বিক্রেতা', nativeText: 'आगच्छतु, किं आवश्यकम्?', pronunciationBn: 'আগচ্ছতু, কিং আবশ্যকম্?', meaningBn: 'আসুন, কী প্রয়োজন?' },
      { id: 'sa_m2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'एतस्य फलस्य मूल्यं किम्?', pronunciationBn: 'এতস্য ফলস্য মূল্যং কিম্?', meaningBn: 'এই ফলের দাম কত?' },
      { id: 'sa_m3', speaker: 'teacher', speakerLabelBn: 'বিক্রেতা', nativeText: 'पञ्चाशत् रूप्यकाणि।', pronunciationBn: 'পঞ্চাশৎ রূপ্যকাণি।', meaningBn: 'পঞ্চাশ টাকা।' },
      { id: 'sa_m4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'एकं किलो ददातु, धन्यवादः।', pronunciationBn: 'একং কিলো দদাতু, ধন্যবাদঃ।', meaningBn: 'এক কেজি দিন, ধন্যবাদ।' },
    ],
  },
  {
    id: 'travel',
    titleBn: 'ভ্রমণ',
    descriptionBn: 'পথ ও গন্তব্য জিজ্ঞাসা',
    locationBn: 'মার্গঃ (পথ)',
    turns: [
      { id: 'sa_t1', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'क्षम्यताम्, देवालयः कुत्र अस्ति?', pronunciationBn: 'ক্ষম্যতাম্, দেবালয়ঃ কুত্র অস্তি?', meaningBn: 'মাফ করবেন, মন্দির কোথায়?' },
      { id: 'sa_t2', speaker: 'teacher', speakerLabelBn: 'পথিক', nativeText: 'अग्रे गच्छतु, ततः वामतः।', pronunciationBn: 'অগ্রে গচ্ছতু, ততঃ বামতঃ।', meaningBn: 'সামনে যান, তারপর বামদিকে।' },
      { id: 'sa_t3', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'किं तत् दूरम् अस्ति?', pronunciationBn: 'কিং তৎ দূরম্ অস্তি?', meaningBn: 'ওটা কি দূরে?' },
      { id: 'sa_t4', speaker: 'teacher', speakerLabelBn: 'পথিক', nativeText: 'न, समीपे एव अस्ति।', pronunciationBn: 'ন, সমীপে এব অস্তি।', meaningBn: 'না, কাছেই আছে।' },
    ],
  },
  {
    id: 'doctor',
    titleBn: 'ডাক্তার',
    descriptionBn: 'স্বাস্থ্য ও ওষুধ সংক্রান্ত সহজ বাক্য',
    locationBn: 'চিকিৎসালয়ঃ',
    turns: [
      { id: 'sa_d1', speaker: 'teacher', speakerLabelBn: 'চিকিৎসক', nativeText: 'भवतः का समस्या अस्ति?', pronunciationBn: 'ভবতঃ কা সমস্যা অস্তি?', meaningBn: 'আপনার কী সমস্যা হচ্ছে?' },
      { id: 'sa_d2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'मम ज्वरः शिरोवेदना च अस्ति।', pronunciationBn: 'মম জ্বরঃ শিরোবেদনা চ অস্তি।', meaningBn: 'আমার জ্বর এবং মাথাব্যথা আছে।' },
      { id: 'sa_d3', speaker: 'teacher', speakerLabelBn: 'চিকিৎসক', nativeText: 'एतत् औषधं द्विवारं स्वीकरोतु।', pronunciationBn: 'এতৎ ঔষধং দ্বিবারং স্বীকরোতু।', meaningBn: 'এই ওষুধ দুবার গ্রহণ করুন।' },
      { id: 'sa_d4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'धन्यवादः, महोदय।', pronunciationBn: 'ধন্যবাদঃ, মহোদয়।', meaningBn: 'ধন্যবাদ, মহাশয়।' },
    ],
  },
];

export const SANSKRIT_QUIZZES: QuizQuestion[] = [
  {
    id: 'sa_q1',
    promptBn: '"पुस्तकम्" শব্দের অর্থ কী?',
    targetNative: 'पुस्तकम्',
    pronunciationBn: 'পুস্তকম্',
    options: ['বই', 'জল', 'বাড়ি', 'বন্ধু'],
    correctIndex: 0,
    explanationBn: '"पुस्तकम्" অর্থ বই।',
  },
  {
    id: 'sa_q2',
    promptBn: '"মম নাম সুদীপঃ।" — এর অর্থ কী?',
    options: ['আমার নাম সুদীপ।', 'আপনার নাম কী?', 'আমি ভালো আছি।', 'আবার দেখা হবে।'],
    correctIndex: 0,
    explanationBn: '"मम" অর্থ আমার, তাই "मम नाम सुदीपः" অর্থ আমার নাম সুদীপ।',
  },
];
