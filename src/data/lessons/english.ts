import type { LearningLevel, LessonItem, QuizQuestion, RolePlayScenario } from '../../types/language';

export const ENGLISH_LESSONS: Record<LearningLevel, LessonItem[]> = {
  script: [
    { id: 'en_s1', nativeText: 'A / a', pronunciationBn: 'এই / অ্যা', meaningBn: 'ইংরেজি প্রথম বর্ণ (স্বরবর্ণ)' },
    { id: 'en_s2', nativeText: 'E / e', pronunciationBn: 'ঈ / এ', meaningBn: 'স্বরবর্ণ E' },
    { id: 'en_s3', nativeText: 'TH (think)', pronunciationBn: 'থ (থিঙ্ক)', meaningBn: 'জিহ্বার ডগা দাঁতের মাঝে রেখে থ ধ্বনি' },
    { id: 'en_s4', nativeText: 'V (very)', pronunciationBn: 'ভ (ভেরি)', meaningBn: 'উপরের দাঁত ও নিচের ঠোঁটের ভ ধ্বনি' },
    { id: 'en_s5', nativeText: 'W (water)', pronunciationBn: 'ওয় (ওয়াটার)', meaningBn: 'ঠোঁট গোল করে ওয় ধ্বনি' },
    { id: 'en_s6', nativeText: 'Z (zoo)', pronunciationBn: 'জ় (জ়ু)', meaningBn: 'মৌমাছির গুঞ্জনের মতো জ় ধ্বনি' },
  ],
  words: [
    { id: 'en_w1', nativeText: 'Hello', pronunciationBn: 'হ্যালো', meaningBn: 'নমস্কার / হ্যালো' },
    { id: 'en_w2', nativeText: 'Thank you', pronunciationBn: 'থ্যাঙ্ক ইউ', meaningBn: 'ধন্যবাদ' },
    { id: 'en_w3', nativeText: 'Water', pronunciationBn: 'ওয়াটার', meaningBn: 'জল' },
    { id: 'en_w4', nativeText: 'Book', pronunciationBn: 'বুক', meaningBn: 'বই' },
    { id: 'en_w5', nativeText: 'Friend', pronunciationBn: 'ফ্রেন্ড', meaningBn: 'বন্ধু' },
    { id: 'en_w6', nativeText: 'Market', pronunciationBn: 'মার্কেট', meaningBn: 'বাজার' },
    { id: 'en_w7', nativeText: 'Please', pronunciationBn: 'প্লিজ়', meaningBn: 'দয়া করে' },
    { id: 'en_w8', nativeText: 'Sorry', pronunciationBn: 'সরি', meaningBn: 'দুঃখিত / মাফ করবেন' },
  ],
  sentences: [
    { id: 'en_sen1', nativeText: 'My name is Ananya.', pronunciationBn: 'মাই নেম ইজ় অনন্যা।', meaningBn: 'আমার নাম অনন্যা।' },
    { id: 'en_sen2', nativeText: 'How are you today?', pronunciationBn: 'হাউ আর ইউ টুডে?', meaningBn: 'আজ আপনি কেমন আছেন?' },
    { id: 'en_sen3', nativeText: 'I am doing well.', pronunciationBn: 'আই অ্যাম ডুয়িং ওয়েল।', meaningBn: 'আমি ভালো আছি।' },
    { id: 'en_sen4', nativeText: 'Please speak slowly.', pronunciationBn: 'প্লিজ় স্পিক স্লোলি।', meaningBn: 'দয়া করে ধীরে বলুন।' },
    { id: 'en_sen5', nativeText: 'How much is this?', pronunciationBn: 'হাউ মাচ ইজ় দিস?', meaningBn: 'এটার দাম কত?' },
    { id: 'en_sen6', nativeText: 'Could you help me?', pronunciationBn: 'কুড ইউ হেল্প মি?', meaningBn: 'আপনি কি আমাকে সাহায্য করতে পারেন?' },
  ],
  conversation: [
    { id: 'en_c1', nativeText: 'I am from Kolkata.', pronunciationBn: 'আই অ্যাম ফ্রম কলকাতা।', meaningBn: 'আমি কলকাতা থেকে এসেছি।' },
    { id: 'en_c2', nativeText: 'I am learning spoken English.', pronunciationBn: 'আই অ্যাম লার্নিং স্পোকেন ইংলিশ।', meaningBn: 'আমি কথ্য ইংরেজি শিখছি।' },
    { id: 'en_c3', nativeText: 'Where is the station?', pronunciationBn: 'হোয়্যার ইজ় দ্য স্টেশন?', meaningBn: 'স্টেশন কোথায়?' },
    { id: 'en_c4', nativeText: 'See you again soon.', pronunciationBn: 'সি ইউ এগেইন সুন।', meaningBn: 'শিগগির আবার দেখা হবে।' },
  ],
};

export const ENGLISH_SCENARIOS: RolePlayScenario[] = [
  {
    id: 'introductions',
    titleBn: 'পরিচিতি',
    descriptionBn: 'ইংরেজিতে আত্মপরিচয় ও কুশল বিনিময়',
    locationBn: 'প্রথম সাক্ষাৎ',
    turns: [
      { id: 'en_i1', speaker: 'teacher', speakerLabelBn: 'শিক্ষক', nativeText: 'Hello! What is your name?', pronunciationBn: 'হ্যালো! হোয়াট ইজ় ইয়োর নেম?', meaningBn: 'হ্যালো! আপনার নাম কী?' },
      { id: 'en_i2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'Hello! My name is Suman.', pronunciationBn: 'হ্যালো! মাই নেম ইজ় সুমন।', meaningBn: 'হ্যালো! আমার নাম সুমন।' },
      { id: 'en_i3', speaker: 'teacher', speakerLabelBn: 'শিক্ষক', nativeText: 'Nice to meet you. Where are you from?', pronunciationBn: 'নাইস টু মিট ইউ। হোয়্যার আর ইউ ফ্রম?', meaningBn: 'পরিচিত হয়ে ভালো লাগল। আপনি কোথা থেকে?' },
      { id: 'en_i4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'I am from Kolkata.', pronunciationBn: 'আই অ্যাম ফ্রম কলকাতা।', meaningBn: 'আমি কলকাতা থেকে এসেছি।' },
    ],
  },
  {
    id: 'market',
    titleBn: 'বাজার',
    descriptionBn: 'দোকানে দাম জিজ্ঞাসা ও কেনাকাটা',
    locationBn: 'শপিং / বাজার',
    turns: [
      { id: 'en_m1', speaker: 'teacher', speakerLabelBn: 'দোকানদার', nativeText: 'Good morning! How can I help you?', pronunciationBn: 'গুড মর্নিং! হাউ ক্যান আই হেল্প ইউ?', meaningBn: 'সুপ্রভাত! কীভাবে সাহায্য করতে পারি?' },
      { id: 'en_m2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'How much is one kilo of apples?', pronunciationBn: 'হাউ মাচ ইজ় ওয়ান কিলো অফ অ্যাপলস?', meaningBn: 'এক কেজি আপেলের দাম কত?' },
      { id: 'en_m3', speaker: 'teacher', speakerLabelBn: 'দোকানদার', nativeText: 'It is one hundred and twenty rupees.', pronunciationBn: 'ইট ইজ় ওয়ান হান্ড্রেড অ্যান্ড টোয়েন্টি রুপিজ়।', meaningBn: 'এটি একশো কুড়ি টাকা।' },
      { id: 'en_m4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'Please give me one kilo and a bill.', pronunciationBn: 'প্লিজ় গিভ মি ওয়ান কিলো অ্যান্ড আ বিল।', meaningBn: 'দয়া করে এক কেজি ও একটি রসিদ দিন।' },
    ],
  },
  {
    id: 'travel',
    titleBn: 'ভ্রমণ',
    descriptionBn: 'পথনির্দেশ ও টিকিট জিজ্ঞাসা',
    locationBn: 'স্টেশন',
    turns: [
      { id: 'en_t1', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'Excuse me, where is the ticket counter?', pronunciationBn: 'এক্সকিউজ় মি, হোয়্যার ইজ় দ্য টিকিট কাউন্টার?', meaningBn: 'শুনুন, টিকিট কাউন্টার কোথায়?' },
      { id: 'en_t2', speaker: 'teacher', speakerLabelBn: 'কর্মী', nativeText: 'Go straight and turn right.', pronunciationBn: 'গো স্ট্রেট অ্যান্ড টার্ন রাইট।', meaningBn: 'সোজা গিয়ে ডানদিকে ঘুরুন।' },
      { id: 'en_t3', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'When does the next train leave?', pronunciationBn: 'হোয়েন ডাজ় দ্য নেক্সট ট্রেন লিভ?', meaningBn: 'পরবর্তী ট্রেন কখন ছাড়বে?' },
      { id: 'en_t4', speaker: 'teacher', speakerLabelBn: 'কর্মী', nativeText: 'In fifteen minutes from platform two.', pronunciationBn: 'ইন ফিফটিন মিনিটস ফ্রম প্ল্যাটফর্ম টু।', meaningBn: '১৫ মিনিট পর ২ নম্বর প্ল্যাটফর্ম থেকে।' },
    ],
  },
  {
    id: 'doctor',
    titleBn: 'ডাক্তার',
    descriptionBn: 'ডাক্তারের কাছে সমস্যা বলা ও ওষুধ বোঝা',
    locationBn: 'ক্লিনিক',
    turns: [
      { id: 'en_d1', speaker: 'teacher', speakerLabelBn: 'ডাক্তার', nativeText: 'What seems to be the problem?', pronunciationBn: 'হোয়াট সিমস টু বি দ্য প্রবলেম?', meaningBn: 'আপনার কী সমস্যা হচ্ছে?' },
      { id: 'en_d2', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'I have had a fever since yesterday.', pronunciationBn: 'আই হ্যাভ হ্যাড আ ফিভার সিন্স ইয়েস্টারডে।', meaningBn: 'আমার গতকাল থেকে জ্বর হয়েছে।' },
      { id: 'en_d3', speaker: 'teacher', speakerLabelBn: 'ডাক্তার', nativeText: 'Take this medicine twice a day after meals.', pronunciationBn: 'টেক দিস মেডিসিন টোয়াইস আ ডে আফটার মিলস।', meaningBn: 'খাবারের পর দিনে দুবার এই ওষুধ খান।' },
      { id: 'en_d4', speaker: 'learner', speakerLabelBn: 'আপনি', nativeText: 'Thank you very much, doctor.', pronunciationBn: 'থ্যাঙ্ক ইউ ভেরি মাচ, ডক্টর।', meaningBn: 'অনেক ধন্যবাদ, ডাক্তারবাবু।' },
    ],
  },
];

export const ENGLISH_QUIZZES: QuizQuestion[] = [
  {
    id: 'en_q1',
    promptBn: '"দয়া করে ধীরে বলুন" — ইংরেজিতে কীভাবে বলবেন?',
    options: ['Please speak slowly.', 'See you soon.', 'Where is the station?', 'I am fine.'],
    correctIndex: 0,
    explanationBn: 'ধীরে বলতে অনুরোধ করতে "Please speak slowly." বলা হয়।',
  },
  {
    id: 'en_q2',
    promptBn: '"Could you help me?" — এর বাংলা অর্থ কী?',
    targetNative: 'Could you help me?',
    pronunciationBn: 'কুড ইউ হেল্প মি?',
    options: ['আপনি কি আমাকে সাহায্য করতে পারেন?', 'এটার দাম কত?', 'আপনার নাম কী?', 'আমি কলকাতা থেকে এসেছি।'],
    correctIndex: 0,
    explanationBn: 'বিনয়ীভাবে সাহায্য চাইতে "Could you help me?" ব্যবহার করা হয়।',
  },
];
