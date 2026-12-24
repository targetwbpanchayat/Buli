import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Mic,
  MicOff,
  Pencil,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { buildLocalFallbackLesson } from '../data/curriculumPaths';
import type {
  LanguageEntry,
  MistakeItem,
  RolePlayScenarioId,
  TopicId,
  VoiceCorrection,
  VoiceLaunchContext,
  VoiceThreePart,
} from '../types/language';
import { playSpeech, stopAllAudio } from '../utils/audioCache';
import { sanitizeBengaliPronunciation, sanitizeBengaliText } from '../utils/bengali';

interface ChatMessage {
  id: string;
  role: 'tutor' | 'user';
  threePart: VoiceThreePart;
  feedbackBn?: string;
  correction?: VoiceCorrection;
  suggestions?: VoiceThreePart[];
}

interface VoiceAssistantProps {
  language: LanguageEntry;
  launchContext?: VoiceLaunchContext | null;
  onSaveMistake: (item: MistakeItem) => void;
  onRecordVoicePractice: () => void;
}

const STEP_BUTTONS: Array<{ id: 'listen' | 'repeat' | 'qa' | 'roleplay'; label: string }> = [
  { id: 'listen', label: 'শুনুন' },
  { id: 'repeat', label: 'বলুন' },
  { id: 'qa', label: 'প্রশ্নোত্তর' },
  { id: 'roleplay', label: 'রোল-প্লে' },
];

const SCENARIO_BUTTONS: Array<{ id: RolePlayScenarioId; label: string }> = [
  { id: 'introductions', label: 'পরিচিতি' },
  { id: 'market', label: 'বাজার' },
  { id: 'travel', label: 'ভ্রমণ' },
  { id: 'doctor', label: 'ডাক্তার' },
];

function pcmFloatToBase64(input: Float32Array): string {
  const int16 = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToFloat32Pcm(b64: string): Float32Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  language,
  launchContext,
  onSaveMistake,
  onRecordVoicePractice,
}) => {
  const [step, setStep] = useState<'listen' | 'repeat' | 'qa' | 'roleplay'>(
    launchContext?.step ?? 'qa',
  );
  const [scenarioId, setScenarioId] = useState<RolePlayScenarioId>(
    launchContext?.scenarioId ?? 'introductions',
  );
  const [slowMode, setSlowMode] = useState(false);
  const [voiceMode, setVoiceMode] = useState<'live' | 'ptt' | 'browser_fallback'>('live');
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usedPhrases, setUsedPhrases] = useState<string[]>([]);
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Live streaming state
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'active'>('idle');
  const [liveUserPreview, setLiveUserPreview] = useState('');
  const [liveTutorPreview, setLiveTutorPreview] = useState('');

  // PTT & Browser Speech state
  const [isRecordingPtt, setIsRecordingPtt] = useState(false);
  const [isListeningBrowser, setIsListeningBrowser] = useState(false);

  // Edit user message state
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const inCtxRef = useRef<AudioContext | null>(null);
  const outCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const procRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef(0);
  const liveUserBufRef = useRef('');
  const liveTutorBufRef = useRef('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const pttChunksRef = useRef<Blob[]>([]);
  const pttStartRef = useRef(0);

  const topicTitleBn = launchContext?.topicTitleBn || (step === 'roleplay' ? SCENARIO_BUTTONS.find((s) => s.id === scenarioId)?.label || 'রোল-প্লে' : 'কথোপকথন');

  // Build contextual suggestions matching active scenario + curated lesson phrases + rotation
  const buildContextualSuggestions = useCallback(
    (avoidList: string[]): VoiceThreePart[] => {
      const avoid = new Set(avoidList.map((t) => t.trim().toLowerCase()));
      const pool: VoiceThreePart[] = [];

      const scenario = language.scenarios.find((s) => s.id === scenarioId);
      if (step === 'roleplay' && scenario) {
        for (const turn of scenario.turns) {
          if (turn.pronunciationBn !== 'যাচাই করা হয়নি') {
            pool.push({
              nativeText: turn.nativeText,
              pronunciationBn: turn.pronunciationBn,
              meaningBn: turn.meaningBn,
            });
          }
        }
      }

      const topicMap: Record<RolePlayScenarioId, TopicId> = {
        introductions: 'greetings',
        market: 'market',
        travel: 'travel',
        doctor: 'health',
      };
      const lessonPack = buildLocalFallbackLesson(language, 'phrases', topicMap[scenarioId]);
      for (const ex of lessonPack.lesson.examples) {
        if (ex.pronunciationBn !== 'যাচাই করা হয়নি') {
          pool.push({
            nativeText: ex.nativeText,
            pronunciationBn: ex.pronunciationBn,
            meaningBn: ex.meaningBn,
          });
        }
      }

      for (const sen of language.lessons.sentences) {
        if (sen.pronunciationBn !== 'যাচাই করা হয়নি') {
          pool.push({
            nativeText: sen.nativeText,
            pronunciationBn: sen.pronunciationBn,
            meaningBn: sen.meaningBn,
          });
        }
      }

      const unique: VoiceThreePart[] = [];
      const seen = new Set<string>();
      for (const item of pool) {
        const key = item.nativeText.trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        unique.push(item);
      }

      const unused = unique.filter((u) => !avoid.has(u.nativeText.trim().toLowerCase()));
      const picked = (unused.length >= 2 ? unused : unique).slice(0, 3);
      return picked;
    },
    [language, scenarioId, step],
  );

  // Welcome message on language change
  useEffect(() => {
    stopAllVoice();
    const initialSuggestions = buildContextualSuggestions([]);
    const starter = language.scenarios.find((s) => s.id === scenarioId)?.turns[0];
    const hasVerified = language.contentStatus === 'complete' && starter;
    setMessages([
      {
        id: `welcome_${language.id}`,
        role: 'tutor',
        threePart: hasVerified
          ? {
              nativeText: starter.nativeText,
              pronunciationBn: starter.pronunciationBn,
              meaningBn: starter.meaningBn,
            }
          : {
              nativeText: `নমস্কার! আজ আমরা ${language.nameBn} অনুশীলন করব।`,
              pronunciationBn: language.contentStatus === 'complete' ? 'স্বাগতম' : 'যাচাই করা হয়নি',
              meaningBn:
                language.contentStatus === 'complete'
                  ? 'মাইকে বলুন অথবা নিচের যেকোনো বাক্য ট্যাপ করুন।'
                  : 'এই ভাষার উদাহরণ এখনো যাচাই করা হয়নি। আপনি লিখে অনুশীলন করতে পারেন।',
            },
        suggestions: initialSuggestions,
      },
    ]);
    setUsedPhrases([]);
    setQuotaMessage(null);
  }, [language.id]);

  // Update contextual suggestions on step/scenario change
  useEffect(() => {
    if (messages.length === 0) return;
    setMessages((prev) => {
      const copy = [...prev];
      const last = copy[copy.length - 1];
      if (last?.role === 'tutor') {
        copy[copy.length - 1] = {
          ...last,
          suggestions: buildContextualSuggestions(usedPhrases),
        };
      }
      return copy;
    });
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'updateContext',
          languageNameBn: language.nameBn,
          nativeName: language.nativeName,
          englishName: language.englishName,
          topicTitleBn,
          step,
          scenarioId,
          slowMode,
          expectedWords: launchContext?.expectedWords,
          targetPhrase: launchContext?.targetPhrase,
        }),
      );
    }
  }, [step, scenarioId, slowMode]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveUserPreview, liveTutorPreview, isAnalyzing]);

  const stopLiveSession = useCallback(() => {
    if (procRef.current) {
      try {
        procRef.current.disconnect();
      } catch {
        // Ignore
      }
      procRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (inCtxRef.current) {
      inCtxRef.current.close().catch(() => undefined);
      inCtxRef.current = null;
    }
    if (outCtxRef.current) {
      outCtxRef.current.close().catch(() => undefined);
      outCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    nextPlayTimeRef.current = 0;
    liveUserBufRef.current = '';
    liveTutorBufRef.current = '';
    setLiveUserPreview('');
    setLiveTutorPreview('');
    setLiveStatus('idle');
  }, []);

  const stopAllVoice = useCallback(() => {
    stopLiveSession();
    stopAllAudio();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setIsRecordingPtt(false);
    setIsListeningBrowser(false);
  }, [stopLiveSession]);

  useEffect(() => {
    return () => {
      stopAllVoice();
    };
  }, [stopAllVoice]);

  const playQueuedPcm = (base64: string) => {
    if (!outCtxRef.current) return;
    const ctx = outCtxRef.current;
    const samples = base64ToFloat32Pcm(base64);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.02, nextPlayTimeRef.current);
    src.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;
  };

  const startLiveSession = async () => {
    if (liveStatus === 'active' || liveStatus === 'connecting') {
      stopLiveSession();
      return;
    }
    stopAllAudio();
    setLiveStatus('connecting');
    setQuotaMessage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/live`);
      wsRef.current = ws;

      const inCtx = new AudioContext({ sampleRate: 16000 });
      const outCtx = new AudioContext({ sampleRate: 24000 });
      inCtxRef.current = inCtx;
      outCtxRef.current = outCtx;
      nextPlayTimeRef.current = outCtx.currentTime;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            languageNameBn: language.nameBn,
            nativeName: language.nativeName,
            englishName: language.englishName,
            topicTitleBn,
            step,
            scenarioId,
            slowMode,
            expectedWords: launchContext?.expectedWords,
            targetPhrase: launchContext?.targetPhrase,
          }),
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as Record<string, unknown>;
          if (msg.type === 'ready') {
            setLiveStatus('active');
            onRecordVoicePractice();
            const source = inCtx.createMediaStreamSource(stream);
            const proc = inCtx.createScriptProcessor(4096, 1, 1);
            procRef.current = proc;
            source.connect(proc);
            proc.connect(inCtx.destination);
            proc.onaudioprocess = (ev) => {
              if (ws.readyState === WebSocket.OPEN) {
                const b64 = pcmFloatToBase64(ev.inputBuffer.getChannelData(0));
                ws.send(JSON.stringify({ type: 'audio', data: b64 }));
              }
            };
          } else if (msg.type === 'audio' && typeof msg.data === 'string') {
            playQueuedPcm(msg.data);
          } else if (msg.type === 'inputTranscript' && typeof msg.text === 'string') {
            liveUserBufRef.current += msg.text;
            setLiveUserPreview(liveUserBufRef.current);
          } else if (msg.type === 'outputTranscript' && typeof msg.text === 'string') {
            liveTutorBufRef.current += msg.text;
            setLiveTutorPreview(liveTutorBufRef.current);
          } else if (msg.type === 'interrupted') {
            nextPlayTimeRef.current = outCtx.currentTime;
          } else if (msg.type === 'turnComplete') {
            const uText = liveUserBufRef.current.trim();
            const tText = liveTutorBufRef.current.trim();
            const nextUsed = uText ? [...usedPhrases, uText] : usedPhrases;
            if (uText) setUsedPhrases(nextUsed);
            if (uText || tText) {
              setMessages((prev) => [
                ...prev,
                ...(uText
                  ? [
                      {
                        id: `lu_${Date.now()}`,
                        role: 'user' as const,
                        threePart: { nativeText: uText, pronunciationBn: '', meaningBn: '' },
                      },
                    ]
                  : []),
                ...(tText
                  ? [
                      {
                        id: `lt_${Date.now() + 1}`,
                        role: 'tutor' as const,
                        threePart: {
                          nativeText: sanitizeBengaliText(tText),
                          pronunciationBn: '',
                          meaningBn: 'লাইভ শিক্ষকের উত্তর',
                        },
                        suggestions: buildContextualSuggestions(nextUsed),
                      },
                    ]
                  : []),
              ]);
            }
            liveUserBufRef.current = '';
            liveTutorBufRef.current = '';
            setLiveUserPreview('');
            setLiveTutorPreview('');
          } else if (msg.type === 'error') {
            const messageBn = String(msg.messageBn || 'লাইভ ভয়েস সংযোগে সমস্যা হয়েছে।');
            setQuotaMessage(messageBn);
            if (msg.code === 'QUOTA_EXCEEDED' || msg.code === 'MISSING_KEY' || msg.code === 'NOT_FOUND') {
              setVoiceMode('browser_fallback');
            }
            stopLiveSession();
          } else if (msg.type === 'closed') {
            stopLiveSession();
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        setQuotaMessage('লাইভ ভয়েস সংযোগ করা যায়নি। ধরে রেখে বলুন বা লিখে অনুশীলন করুন।');
        stopLiveSession();
      };
    } catch {
      setQuotaMessage('মাইক্রোফোন অনুমতি পাওয়া যায়নি। নিচে লিখে অনুশীলন করুন।');
      stopLiveSession();
    }
  };

  const applyTutorPayload = (
    data: {
      unclear?: boolean;
      unclearPromptBn?: string;
      heardText?: string;
      userThreePart?: VoiceThreePart;
      correction?: VoiceCorrection;
      feedbackBn?: string;
      replyNative?: string;
      replyPronunciationBn?: string;
      replyMeaningBn?: string;
      suggestions?: VoiceThreePart[];
    },
    fallbackUserText: string,
  ) => {
    const userNative = data.userThreePart?.nativeText || data.heardText || fallbackUserText;
    const nextUsed = [...usedPhrases, userNative];
    setUsedPhrases(nextUsed);

    const correction = data.correction?.hasMistake
      ? {
          ...data.correction,
          correctPronunciationBn: sanitizeBengaliPronunciation(data.correction.correctPronunciationBn),
          correctMeaningBn: sanitizeBengaliText(data.correction.correctMeaningBn),
          reasonBn: sanitizeBengaliText(data.correction.reasonBn),
        }
      : undefined;

    if (correction) {
      onSaveMistake({
        id: `m_voice_${Date.now()}`,
        languageId: language.id,
        source: 'voice',
        originalText: correction.originalText || userNative,
        correctNative: correction.correctNative,
        correctPronunciationBn: correction.correctPronunciationBn,
        correctMeaningBn: correction.correctMeaningBn,
        reasonBn: correction.reasonBn,
        createdAt: Date.now(),
      });
    }

    const aiSuggestions = Array.isArray(data.suggestions) && data.suggestions.length >= 2
      ? data.suggestions.slice(0, 3).map((s) => ({
          nativeText: s.nativeText,
          pronunciationBn: sanitizeBengaliPronunciation(s.pronunciationBn),
          meaningBn: sanitizeBengaliText(s.meaningBn),
        }))
      : buildContextualSuggestions(nextUsed);

    const tutorText = data.unclear
      ? data.unclearPromptBn || 'দুঃখিত, স্পষ্ট বুঝতে পারিনি—দয়া করে আরেকবার বলবেন?'
      : data.replyNative || '';

    setMessages((prev) => [
      ...prev,
      {
        id: `u_${Date.now()}`,
        role: 'user',
        threePart: {
          nativeText: userNative,
          pronunciationBn: sanitizeBengaliPronunciation(data.userThreePart?.pronunciationBn || ''),
          meaningBn: sanitizeBengaliText(data.userThreePart?.meaningBn || ''),
        },
        correction,
      },
      {
        id: `t_${Date.now() + 1}`,
        role: 'tutor',
        threePart: {
          nativeText: tutorText,
          pronunciationBn: sanitizeBengaliPronunciation(data.replyPronunciationBn || ''),
          meaningBn: sanitizeBengaliText(data.replyMeaningBn || data.feedbackBn || ''),
        },
        feedbackBn: data.feedbackBn ? sanitizeBengaliText(data.feedbackBn) : undefined,
        suggestions: aiSuggestions,
      },
    ]);

    if (tutorText) {
      void playSpeech({
        text: tutorText,
        languageCode: data.unclear ? 'bn-IN' : language.speechLangCode,
        languageNameBn: data.unclear ? 'বাংলা' : language.nameBn,
        slow: slowMode,
      });
    }
  };

  const sendTextToTutor = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    setInputText('');
    setIsAnalyzing(true);
    onRecordVoicePractice();

    try {
      const history = messages.slice(-4).map((m) => ({
        role: m.role,
        text: m.threePart.nativeText,
      }));
      const resp = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userText: clean,
          languageNameBn: language.nameBn,
          nativeName: language.nativeName,
          englishName: language.englishName,
          topicTitleBn,
          step,
          scenarioId,
          slowMode,
          history,
          expectedWords: launchContext?.expectedWords,
          targetPhrase: launchContext?.targetPhrase,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setQuotaMessage(data.messageBn || 'শিক্ষকের সাথে সংযোগে সমস্যা হয়েছে।');
        if (resp.status === 429 || resp.status === 403) {
          setVoiceMode('browser_fallback');
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `u_off_${Date.now()}`,
            role: 'user',
            threePart: { nativeText: clean, pronunciationBn: '', meaningBn: '' },
          },
          {
            id: `t_off_${Date.now() + 1}`,
            role: 'tutor',
            threePart: {
              nativeText: 'এআই সার্ভার সাময়িকভাবে ব্যস্ত। নিচের প্রস্তাবিত বাক্যগুলো ট্যাপ করে শুনতে পারেন।',
              pronunciationBn: '',
              meaningBn: data.messageBn || '',
            },
            suggestions: buildContextualSuggestions([...usedPhrases, clean]),
          },
        ]);
        return;
      }
      applyTutorPayload(data, clean);
    } catch {
      setQuotaMessage('নেটওয়ার্ক সংযোগে সমস্যা হয়েছে।');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Push-to-Talk (MediaRecorder -> POST /api/tutor-audio)
  const startPtt = async () => {
    if (isRecordingPtt) return;
    stopAllAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4';
      const rec = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = rec;
      pttChunksRef.current = [];
      pttStartRef.current = Date.now();
      setIsRecordingPtt(true);

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) pttChunksRef.current.push(ev.data);
      };

      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecordingPtt(false);
        const duration = Date.now() - pttStartRef.current;
        const blob = new Blob(pttChunksRef.current, { type: mimeType });
        if (duration < 250 || blob.size < 800) {
          setQuotaMessage('রেকর্ডিং খুব ছোট ছিল। একটু ধরে রেখে স্পষ্ট করে বলুন।');
          return;
        }
        setIsAnalyzing(true);
        onRecordVoicePractice();
        try {
          const buf = await blob.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
          const audioBase64 = btoa(binary);
          const history = messages.slice(-4).map((m) => ({ role: m.role, text: m.threePart.nativeText }));
          const resp = await fetch('/api/tutor-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType,
              languageNameBn: language.nameBn,
              nativeName: language.nativeName,
              englishName: language.englishName,
              topicTitleBn,
              step,
              scenarioId,
              slowMode,
              history,
              expectedWords: launchContext?.expectedWords,
              targetPhrase: launchContext?.targetPhrase,
            }),
          });
          const data = await resp.json();
          if (!resp.ok) {
            setQuotaMessage(data.messageBn || 'অডিও বিশ্লেষণ করা যায়নি।');
            if (resp.status === 429 || resp.status === 403) setVoiceMode('browser_fallback');
            return;
          }
          applyTutorPayload(data, data.heardText || '');
        } catch {
          setQuotaMessage('অডিও পাঠাতে সমস্যা হয়েছে।');
        } finally {
          setIsAnalyzing(false);
        }
      };

      rec.start();
    } catch {
      setQuotaMessage('মাইক্রোফোন চালু করা যায়নি।');
      setIsRecordingPtt(false);
    }
  };

  const stopPtt = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  // Web Speech API fallback (maps sa-IN -> hi-IN)
  const startBrowserSpeech = () => {
    const SpeechRec =
      (window as unknown as Record<string, new () => { lang: string; interimResults: boolean; onresult: (e: unknown) => void; onerror: () => void; onend: () => void; start: () => void }>).SpeechRecognition ||
      (window as unknown as Record<string, new () => { lang: string; interimResults: boolean; onresult: (e: unknown) => void; onerror: () => void; onend: () => void; start: () => void }>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setQuotaMessage('এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়। নিচে লিখে অনুশীলন করুন।');
      return;
    }
    stopAllAudio();
    const rec = new SpeechRec();
    rec.lang = language.speechLangCode === 'sa-IN' ? 'hi-IN' : language.speechLangCode;
    rec.interimResults = false;
    setIsListeningBrowser(true);
    rec.onresult = (ev: unknown) => {
      const e = ev as { results?: ArrayLike<ArrayLike<{ transcript?: string }>> };
      const text = e.results?.[0]?.[0]?.transcript || '';
      if (text) void sendTextToTutor(text);
    };
    rec.onerror = () => setIsListeningBrowser(false);
    rec.onend = () => setIsListeningBrowser(false);
    try {
      rec.start();
    } catch {
      setIsListeningBrowser(false);
    }
  };

  const lastMessage = messages[messages.length - 1];
  const activeSuggestions = useMemo(() => {
    if (lastMessage?.role === 'tutor' && lastMessage.suggestions?.length) {
      return lastMessage.suggestions.slice(0, 3);
    }
    return buildContextualSuggestions(usedPhrases);
  }, [lastMessage, buildContextualSuggestions, usedPhrases]);

  return (
    <div className="h-[calc(100dvh-116px)] md:h-[calc(100dvh-76px)] flex flex-col bg-white rounded-2xl border border-stone-200 overflow-hidden">
      {/* Fixed Header */}
      <header className="shrink-0 border-b border-stone-200 bg-[#FAF9F6] px-3 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-sm sm:text-base font-bold text-stone-900 truncate">
            {language.nameBn} ভয়েস · {topicTitleBn}
          </h1>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSlowMode((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                slowMode ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              ধীরে
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllVoice();
                setVoiceMode((prev) => (prev === 'live' ? 'ptt' : 'live'));
              }}
              className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-[#0F4C5C] cursor-pointer"
            >
              {voiceMode === 'live' ? 'লাইভ মোড' : voiceMode === 'ptt' ? 'ধরে রেখে' : 'এআই ভয়েস'}
            </button>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto">
          {STEP_BUTTONS.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setStep(btn.id)}
              className={`shrink-0 px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                step === btn.id
                  ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                  : 'bg-white text-stone-700 border-stone-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {step === 'roleplay' && (
          <div className="flex gap-1.5 overflow-x-auto pt-0.5">
            {SCENARIO_BUTTONS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  scenarioId === sc.id
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : 'bg-[#F3F1EC] text-stone-700 border-stone-200'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        )}

        {quotaMessage && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs text-amber-950 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
            <span>{quotaMessage}</span>
          </div>
        )}
      </header>

      {/* Scrollable Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-[#FAF9F6]/40">
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-2">
            {msg.role === 'tutor' ? (
              <div className="max-w-[92%] sm:max-w-[82%] rounded-2xl rounded-tl-sm bg-white border border-stone-200 p-3.5 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#0F4C5C]">বুলি শিক্ষক</p>
                <p className="text-base font-semibold text-stone-900" style={{ fontFamily: 'var(--font-devanagari)' }}>
                  {msg.threePart.nativeText}
                </p>
                {msg.threePart.pronunciationBn && (
                  <p className="text-xs sm:text-sm text-[#0F4C5C]">উচ্চারণ: {msg.threePart.pronunciationBn}</p>
                )}
                {msg.threePart.meaningBn && (
                  <p className="text-xs sm:text-sm text-stone-700">অর্থ: {msg.threePart.meaningBn}</p>
                )}
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      playSpeech({
                        text: msg.threePart.nativeText,
                        languageCode: language.speechLangCode,
                        languageNameBn: language.nameBn,
                        slow: false,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3F1EC] text-xs font-semibold text-stone-800 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    শুনুন
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playSpeech({
                        text: msg.threePart.nativeText,
                        languageCode: language.speechLangCode,
                        languageNameBn: language.nameBn,
                        slow: true,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3F1EC] text-xs font-semibold text-stone-800 cursor-pointer"
                  >
                    ধীরে
                  </button>
                </div>
              </div>
            ) : (
              <div className="ml-auto max-w-[92%] sm:max-w-[82%] space-y-2">
                <div className="rounded-2xl rounded-tr-sm bg-[#0F4C5C] text-white p-3.5 space-y-1">
                  <p className="text-[11px] font-medium text-white/80">আপনি বলেছেন:</p>
                  {editingMsgId === msg.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg text-stone-900 text-sm bg-white"
                      />
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const txt = editingText.trim();
                            setEditingMsgId(null);
                            if (txt) void sendTextToTutor(txt);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#EA580C] text-xs font-semibold text-white cursor-pointer"
                        >
                          আবার পাঠান
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMsgId(null)}
                          className="px-2.5 py-1 rounded-lg bg-white/20 text-xs font-semibold text-white cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-base font-semibold" style={{ fontFamily: 'var(--font-devanagari)' }}>
                        {msg.threePart.nativeText}
                      </p>
                      {msg.threePart.pronunciationBn && (
                        <p className="text-xs text-white/90">উচ্চারণ: {msg.threePart.pronunciationBn}</p>
                      )}
                      {msg.threePart.meaningBn && (
                        <p className="text-xs text-white/85">অর্থ: {msg.threePart.meaningBn}</p>
                      )}
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditingText(msg.threePart.nativeText);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 underline cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          সম্পাদনা
                        </button>
                        <button
                          type="button"
                          onClick={() => void sendTextToTutor(msg.threePart.nativeText)}
                          className="text-[11px] font-semibold text-white/90 underline cursor-pointer"
                        >
                          আবার বলুন
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Transparent Correction Card */}
                {msg.correction?.hasMistake && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs sm:text-sm text-amber-950 space-y-1">
                    <p className="font-semibold text-amber-800">
                      সংশোধন (আমার ভুল-এ সংরক্ষিত)
                    </p>
                    <p>আপনি বলেছিলেন: {msg.correction.originalText}</p>
                    <p className="font-semibold" style={{ fontFamily: 'var(--font-devanagari)' }}>
                      সঠিক বাক্য: {msg.correction.correctNative}
                    </p>
                    <p>উচ্চারণ: {msg.correction.correctPronunciationBn}</p>
                    <p>অর্থ: {msg.correction.correctMeaningBn}</p>
                    <p>কারণ: {msg.correction.reasonBn}</p>
                    <button
                      type="button"
                      onClick={() =>
                        playSpeech({
                          text: msg.correction!.correctNative,
                          languageCode: language.speechLangCode,
                          languageNameBn: language.nameBn,
                          slow: true,
                        })
                      }
                      className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-xs font-semibold text-amber-900 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      ধীরে শুনুন ও আবার বলুন
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Contextual Next Suggestions */}
        {activeSuggestions.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <p className="text-xs font-semibold text-stone-600">এরপর বলতে পারেন:</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {activeSuggestions.map((sug, idx) => (
                <button
                  key={`${sug.nativeText}_${idx}`}
                  type="button"
                  onClick={() => void sendTextToTutor(sug.nativeText)}
                  className="text-left rounded-xl border border-stone-200 bg-white hover:border-[#0F4C5C] p-2.5 transition cursor-pointer"
                >
                  <p className="text-sm font-semibold text-stone-900" style={{ fontFamily: 'var(--font-devanagari)' }}>
                    {sug.nativeText}
                  </p>
                  <p className="text-[11px] text-[#0F4C5C]">{sug.pronunciationBn}</p>
                  <p className="text-[11px] text-stone-600">{sug.meaningBn}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {liveUserPreview && (
          <div className="ml-auto max-w-[85%] rounded-xl bg-[#0F4C5C]/10 border border-[#0F4C5C]/20 px-3 py-2 text-xs sm:text-sm text-[#0F4C5C]">
            আপনি বলছেন: {liveUserPreview}
          </div>
        )}
        {liveTutorPreview && (
          <div className="max-w-[85%] rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs sm:text-sm text-emerald-950">
            শিক্ষক বলছেন: {liveTutorPreview}
          </div>
        )}
        {isAnalyzing && (
          <div className="text-xs font-semibold text-stone-500 px-1">বিশ্লেষণ চলছে...</div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Fixed Bottom Controls */}
      <footer className="shrink-0 border-t border-stone-200 bg-white p-2.5 sm:p-3 space-y-2">
        <div className="flex gap-2">
          {!language.liveSupported && voiceMode === 'live' ? (
            <button
              type="button"
              onClick={() => setVoiceMode('browser_fallback')}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-stone-100 text-stone-700 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <MicOff className="w-4 h-4" />
              ভয়েস অনুপলব্ধ · নিচে লিখে অনুশীলন করুন
            </button>
          ) : voiceMode === 'browser_fallback' ? (
            <button
              type="button"
              onClick={startBrowserSpeech}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-white text-xs sm:text-sm font-semibold cursor-pointer ${
                isListeningBrowser ? 'bg-[#EA580C]' : 'bg-[#0F4C5C]'
              }`}
            >
              <Mic className="w-4 h-4" />
              {isListeningBrowser ? 'শোনা হচ্ছে...' : 'ব্রাউজার মাইকে বলুন'}
            </button>
          ) : voiceMode === 'ptt' ? (
            <button
              type="button"
              onMouseDown={startPtt}
              onMouseUp={stopPtt}
              onTouchStart={startPtt}
              onTouchEnd={stopPtt}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-white text-xs sm:text-sm font-semibold cursor-pointer select-none ${
                isRecordingPtt ? 'bg-[#EA580C]' : 'bg-[#0F4C5C]'
              }`}
            >
              <Mic className="w-4 h-4" />
              {isRecordingPtt ? 'বলুন... (শেষ হলে ছেড়ে দিন)' : 'ধরে রেখে বলুন (Push-to-Talk)'}
            </button>
          ) : (
            <button
              type="button"
              onClick={startLiveSession}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-white text-xs sm:text-sm font-semibold cursor-pointer ${
                liveStatus === 'active'
                  ? 'bg-emerald-700'
                  : liveStatus === 'connecting'
                    ? 'bg-amber-600'
                    : 'bg-[#0F4C5C] hover:bg-[#0B3A47]'
              }`}
            >
              <Mic className="w-4 h-4" />
              {liveStatus === 'active'
                ? 'লাইভ চলছে (কথা বলুন)'
                : liveStatus === 'connecting'
                  ? 'সংযোগ হচ্ছে...'
                  : 'মাইক চালু করুন (কন্টিনিউয়াস)'}
            </button>
          )}

          <button
            type="button"
            onClick={stopAllVoice}
            className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-stone-800 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" />
            থামান
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendTextToTutor(inputText);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`${language.nameBn} বা বাংলায় লিখুন...`}
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isAnalyzing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:opacity-95 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            পাঠান
          </button>
        </form>
      </footer>
    </div>
  );
};
