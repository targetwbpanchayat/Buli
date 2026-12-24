import type { LearningLevel, LessonItem, QuizQuestion, RolePlayScenario } from '../../types/language';

export const HINDI_LESSONS: Record<LearningLevel, LessonItem[]> = {
  script: [
    { id: 'hi_s1', nativeText: 'अ', pronunciationBn: 'অ', meaningBn: 'স্বরবর্ণ অ (হ্রস্ব)', noteBn: 'বাংলা অ-এর চেয়ে একটু চাপা উচ্চারণ' },
    { id: 'hi_s2', nativeText: 'आ', pronunciationBn: 'আ', meaningBn: 'স্বরবর্ণ আ (দীর্ঘ)' },
    { id: 'hi_s3', nativeText: 'इ', pronunciationBn: 'ই', meaningBn: 'হ্রস্ব ই-কার (ि)' },
    { id: 'hi_s4', nativeText: 'ई', pronunciationBn: 'ঈ', meaningBn: 'দীর্ঘ ঈ-কার (ी)' },
    { id: 'hi_s5', nativeText: 'क', pronunciationBn: 'ক', meaningBn: 'ক-বর্গের প্রথম ব্যঞ্জনবর্ণ' },
    { id: 'hi_s6', nativeText: 'ख', pronunciationBn: 'খ', meaningBn: 'মহাপ্রাণ খ ধ্বনি' },
    { id: 'hi_s7', nativeText: 'न', pronunciationBn: 'ন', meaningBn: 'দন্ত্য ন ধ্বনি' },
    { id: 'hi_s8', nativeText: 'म', pronunciationBn: 'ম', meaningBn: 'ওষ্ঠ্য ম ধ্বনি' },
  ],
  words: [
    { id: 'hi_w1', nativeText: 'नमस्ते', pronunciationBn: 'নমস্তে', meaningBn: 'নমস্কার / হ্যালো' },
    { id: 'hi_w2', nativeText: 'धन्यवाद', pronunciationBn: 'ধন্যবাদ', meaningBn: 'ধন্যবাদ' },
    { id: 'hi_w3', nativeText: 'पानी', pronunciationBn: 'পানি', meaningBn: 'জল' },
    { id: 'hi_w4', nativeText: 'किताब', pronunciationBn: 'কিতাব', meaningBn: 'বই' },
    { id: 'hi_w5', nativeText: 'दोस्त', pronunciationBn: 'দোস্ত', meaningBn: 'বন্ধু' },
    { id: 'hi_w6', nativeText: 'घर', pronunciationBn: 'ঘর', meaningBn: 'বাড়ি' },
    { id: 'hi_w7', nativeText: 'बाज़ार', pronunciationBn: 'বাজার', meaningBn: 'বাজার' },
    { id: 'hi_w8', nativeText: 'अच्छा', pronunciationBn: 'আচ্ছা', meaningBn: 'ভালো / ঠিক আছে' },
  ],
  sentences: [
    { id: 'hi_sen1', nativeText: 'मेरा नाम अरिजीत है।', pronunciationBn: 'মেরা নাম অরিজিৎ হ্যায়।', meaningBn: 'আমার নাম অরিজিৎ।' },
    { id: 'hi_sen2', nativeText: 'आप कैसे हैं?', pronunciationBn: 'আপ ক্যায়সে হ্যায়ঁ?', meaningBn: 'আপনি কেমন আছেন?' },
    { id: 'hi_sen3', nativeText: 'मैं ठीक हूँ।', pronunciationBn: 'ম্যায় ঠিক হুঁ।', meaningBn: 'আমি ভালো আছি।' },
    { id: 'hi_sen4', nativeText: 'मुझे पानी चाहिए।', pronunciationBn: 'মুঝে পানি চাহিয়ে।', meaningBn: 'আমার জল চাই।' },
    { id: 'hi_sen5', nativeText: 'यह कितने का है?', pronunciationBn: 'ইয়ে কিতনে কা হ্যায়?', meaningBn: 'এটার দাম কত?' },
    { id: 'hi_sen6', nativeText: 'कृपया धीरे बोलिए।', pronunciationBn: 'কৃপয়া ধীরে বোলিয়ে।', meaningBn: 'দয়া করে ধীরে বলুন।' },
  ],
  conversation: [
    { id: 'hi_c1', nativeText: 'मैं कोलकाता से हूँ।', pronunciationBn: 'ম্যায় কলকাতা সে হুঁ।', meaningBn: 'আমি কলকাতা থেকে এসেছি।' },
    { id: 'hi_c2', nativeText: 'मैं हिंदी सीख रहा हूँ।', pronunciationBn: 'ম্যায় হিন্দি সিখ রহা হুঁ।', meaningBn: 'আমি হিন্দি শিখছি।' },
    { id: 'hi_c3', nativeText: 'स्टेशन कहाँ है?', pronunciationBn: 'স্টেশন কাঁহা হ্যায়?', meaningBn: 'স্টেশন কোথায়?' },
    { id: 'hi_c4', nativeText: 'फिर मिलेंगे।', pronunciationBn: 'ফির মিলেঙ্গে।', meaningBn: 'আবার দেখা হবে।' },
  ],
};

export const HINDI_SCENARIOS: RolePlayScenario[] = [
  {
    id: 'introductions',
    titleBn: 'পরিচিতি',
    descriptionBn: 'নাম বলা, কোথা থেকে এসেছেন ও কুশল জিজ্ঞাসা করা',
    locationBn: 'প্রথম সাক্ষাৎ',
    turns: [
      { id: 'hi_i1', speaker: 'teacher', speakerLabelBn: 'শিক্ষক', nativeText: 'नमस्ते! आपका नाम क्या है?', pronunciationBn: 'নমস্তে! আপকা নাম কিয়া হ্যায়?', meaningBn: 'নমস্কার! আপনার নাম কী?' },
      { id: 'hi_i2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'नमस्ते! मेरा नाम राहुल है।', pronunciationBn: 'নমস্তে! মেরা নাম রাহুল হ্যায়।', meaningBn: 'নমস্কার! আমার নাম রাহুল।' },
      { id: 'hi_i3', speaker: 'teacher', speakerLabelBn: 'শিক্ষক', nativeText: 'आप कहाँ से हैं?', pronunciationBn: 'আপ কাঁহা সে হ্যায়ঁ?', meaningBn: 'আপনি কোথা থেকে এসেছেন?' },
      { id: 'hi_i4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'मैं कोलकाता से हूँ। आप कैसे हैं?', pronunciationBn: 'ম্যায় কলকাতা সে হুঁ। আপ ক্যায়সে হ্যায়ঁ?', meaningBn: 'আমি কলকাতা থেকে এসেছি। আপনি কেমন আছেন?' },
    ],
  },
  {
    id: 'market',
    titleBn: 'বাজার',
    descriptionBn: 'দাম জিজ্ঞাসা, ওজন বলা ও একটু কম দাম চাওয়া',
    locationBn: 'সবজির বাজার',
    turns: [
      { id: 'hi_m1', speaker: 'teacher', speakerLabelBn: 'দোকানদার', nativeText: 'जी, आपको क्या चाहिए?', pronunciationBn: 'জি, আপকো কিয়া চাহিয়ে?', meaningBn: 'জী, আপনার কী চাই?' },
      { id: 'hi_m2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'भैया, सेब कितने का है?', pronunciationBn: 'ভাইয়া, সেব কিতনে কা হ্যায়?', meaningBn: 'দাদা, আপেল কত করে?' },
      { id: 'hi_m3', speaker: 'teacher', speakerLabelBn: 'দোকানদার', nativeText: 'एक सौ बीस रुपये किलो।', pronunciationBn: 'এক সৌ বিস রুপয়ে কিলো।', meaningBn: 'একশো কুড়ি টাকা কেজি।' },
      { id: 'hi_m4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'थोड़ा कम कीजिए, एक किलो दीजिए।', pronunciationBn: 'থোড়া কম কিজিয়ে, এক কিলো দিজিয়ে।', meaningBn: 'একটু কম করুন, এক কেজি দিন।' },
    ],
  },
  {
    id: 'travel',
    titleBn: 'ভ্রমণ',
    descriptionBn: 'স্টেশন, রাস্তা ও ভাড়া জিজ্ঞাসা করা',
    locationBn: 'রেলস্টেশন',
    turns: [
      { id: 'hi_t1', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'सुनिए, रेलवे स्टेशन कहाँ है?', pronunciationBn: 'সুনিয়ে, রেলওয়ে স্টেশন কাঁহা হ্যায়?', meaningBn: 'শুনুন, রেলস্টেশন কোথায়?' },
      { id: 'hi_t2', speaker: 'teacher', speakerLabelBn: 'পথচারী', nativeText: 'सीधे जाइए और दाएँ मुड़िए।', pronunciationBn: 'সিধে যাইয়ে অউর দায়েঁ মুড়িয়ে।', meaningBn: 'সোজা যান আর ডানদিকে ঘুরুন।' },
      { id: 'hi_t3', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'ऑटो का किराया कितना होगा?', pronunciationBn: 'অটো কা কিরায়া কিতনা হোগা?', meaningBn: 'অটোর ভাড়া কত হবে?' },
      { id: 'hi_t4', speaker: 'teacher', speakerLabelBn: 'পথচারী', nativeText: 'लगभग पचास रुपये लगेंगे।', pronunciationBn: 'লগভগ পচাস রুপয়ে লগেঙ্গে।', meaningBn: 'প্রায় পঞ্চাশ টাকা লাগবে।' },
    ],
  },
  {
    id: 'doctor',
    titleBn: 'ডাক্তার',
    descriptionBn: 'জ্বর, ব্যথা ও ওষুধের নিয়ম বোঝা',
    locationBn: 'ক্লিনিক',
    turns: [
      { id: 'hi_d1', speaker: 'teacher', speakerLabelBn: 'ডাক্তার', nativeText: 'बताइए, आपको क्या तकलीफ़ है?', pronunciationBn: 'বতাইয়ে, আপকো কিয়া তকলিফ হ্যায়?', meaningBn: 'বলুন, আপনার কী অসুবিধা হচ্ছে?' },
      { id: 'hi_d2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'मुझे कल से बुखार और सिरदर्द है।', pronunciationBn: 'মুঝে কল সে বুখার অউর সিরদর্দ হ্যায়।', meaningBn: 'আমার কাল থেকে জ্বর আর মাথাব্যথা।' },
      { id: 'hi_d3', speaker: 'teacher', speakerLabelBn: 'ডাক্তার', nativeText: 'यह दवा दिन में दो बार लीजिए।', pronunciationBn: 'ইয়ে দবা দিন মে দো বার লিজিয়ে।', meaningBn: 'এই ওষুধ দিনে দুবার নিন।' },
      { id: 'hi_d4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'धन्यवाद डॉक्टर साहब।', pronunciationBn: 'ধন্যবাদ ডাক্তার সাহেব।', meaningBn: 'ধন্যবাদ ডাক্তারবাবু।' },
    ],
  },
];

export const HINDI_QUIZZES: QuizQuestion[] = [
  {
    id: 'hi_q1',
    promptBn: '"धन्यवाद" শব্দের বাংলা অর্থ কী?',
    targetNative: 'धन्यवाद',
    pronunciationBn: 'ধন্যবাদ',
    options: ['ধন্যবাদ', 'নমস্কার', 'জল', 'বন্ধু'],
    correctIndex: 0,
    explanationBn: '"धन्यवाद" শব্দের অর্থ ধন্যবাদ।',
  },
  {
    id: 'hi_q2',
    promptBn: '"এটার দাম কত?" — হিন্দিতে কীভাবে বলবেন?',
    options: ['यह कितने का है?', 'आप कैसे हैं?', 'मैं ठीक हूँ।', 'स्टेशन कहाँ है?'],
    correctIndex: 0,
    explanationBn: 'দাম জিজ্ঞাসা করতে "यह कितने का है?" বলা হয়।',
  },
];
