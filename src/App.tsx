import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { BookOpen, Globe2, Home, Layers, Mic, UserCircle2 } from 'lucide-react';
import { AccountHub } from './components/AccountHub';
import { BuliLogo } from './components/BuliLogo';
import { Dashboard } from './components/Dashboard';
import { LanguageDirectory } from './components/LanguageDirectory';
import { LessonWorkspace } from './components/LessonWorkspace';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PracticeArena } from './components/PracticeArena';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VoiceAssistant } from './components/VoiceAssistant';
import { DEFAULT_LANGUAGE_ID, getLanguageById, LANGUAGES } from './data/languages';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import type {
  AuthUserProfile,
  CurriculumTab,
  MistakeItem,
  TestAttemptRecord,
  TopicId,
  UserProgress,
  VoiceLaunchContext,
} from './types/language';
import { evaluateTrophies } from './utils/achievements';
import { getTodayKey, toBnNumber } from './utils/bengali';
import { pullCloudProgress, pushCloudProgress } from './utils/cloudSync';
import {
  addMistakeUnique,
  applyStreakAndDailyXp,
  loadProgress,
  mergeUserProgress,
  reviewCardSm2,
  saveProgress,
} from './utils/srs';

const SELECTED_LANG_KEY = 'bharat_bhasha_selected_lang_v1';

type AppTab = 'home' | 'voice' | 'lessons' | 'practice' | 'languages' | 'account';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] p-6">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-stone-200 p-6 text-center space-y-3">
            <h1 className="font-display text-lg font-bold text-stone-900">সাময়িক সমস্যা হয়েছে</h1>
            <p className="text-sm text-stone-600">পেজটি পুনরায় লোড করলে ঠিক হয়ে যাবে।</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold cursor-pointer"
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function BuliApp() {
  const [selectedLanguageId, setSelectedLanguageId] = useState<string>(() => {
    try {
      return localStorage.getItem(SELECTED_LANG_KEY) || DEFAULT_LANGUAGE_ID;
    } catch {
      return DEFAULT_LANGUAGE_ID;
    }
  });
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [lessonTab, setLessonTab] = useState<CurriculumTab>('grammar');
  const [lessonTopicId, setLessonTopicId] = useState<TopicId>('sounds');
  const [practiceInitMode, setPracticeInitMode] = useState<'grammar_test' | 'phrase_test' | 'mistakes' | 'flashcards'>('grammar_test');
  const [practiceInitTopicId, setPracticeInitTopicId] = useState<TopicId | undefined>(undefined);
  const [accountInitSubTab, setAccountInitSubTab] = useState<'report' | 'trophies' | 'auth' | 'admin'>('report');
  const [voiceLaunchCtx, setVoiceLaunchCtx] = useState<VoiceLaunchContext | null>(null);

  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [toast, setToast] = useState<string | null>(null);

  // Auth & Cloud sync (customToken kept strictly in React memory)
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(null);
  const [firebaseUserVerified, setFirebaseUserVerified] = useState(false);
  const [customToken, setCustomToken] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [hydratedRemote, setHydratedRemote] = useState(false);
  const syncTimerRef = useRef<number | null>(null);

  const language = useMemo(() => getLanguageById(selectedLanguageId), [selectedLanguageId]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Persist selected language & progress locally
  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_LANG_KEY, selectedLanguageId);
    } catch {
      // Ignore
    }
  }, [selectedLanguageId]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (!customToken) {
          setCurrentUser(null);
          setFirebaseUserVerified(false);
          setHydratedRemote(false);
          setSyncStatus('idle');
        }
        return;
      }

      const isAdminEmail = Boolean(
        fbUser.emailVerified && fbUser.email && fbUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
      );
      setFirebaseUserVerified(fbUser.emailVerified);
      setCurrentUser({
        id: fbUser.uid,
        displayName: fbUser.displayName || 'শিক্ষার্থী',
        email: fbUser.email || undefined,
        role: isAdminEmail ? 'admin' : 'user',
        provider: 'google',
      });

      try {
        setSyncStatus('syncing');
        const remote = await pullCloudProgress(fbUser.uid);
        if (remote) {
          setProgress((prev) => {
            const merged = mergeUserProgress(prev, remote);
            merged.unlockedTrophies = evaluateTrophies(merged);
            return merged;
          });
        }
        setHydratedRemote(true);
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
        setHydratedRemote(true);
      }
    });
    return unsubscribe;
  }, [customToken]);

  const performSync = useCallback(
    async (nextProgress: UserProgress, langId: string) => {
      if (!currentUser) return;
      if (currentUser.provider === 'google' && firebaseUserVerified) {
        setSyncStatus('syncing');
        try {
          await pushCloudProgress({
            uid: currentUser.id,
            displayName: currentUser.displayName,
            email: currentUser.email,
            emailVerified: true,
            selectedLanguageId: langId,
            progress: nextProgress,
          });
          setSyncStatus('synced');
        } catch {
          setSyncStatus('error');
        }
      } else if (currentUser.provider === 'custom' && customToken) {
        setSyncStatus('syncing');
        try {
          const resp = await fetch('/api/auth/progress', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customToken}`,
            },
            body: JSON.stringify({ progress: nextProgress, selectedLanguageId: langId }),
          });
          setSyncStatus(resp.ok ? 'synced' : 'error');
        } catch {
          setSyncStatus('error');
        }
      }
    },
    [currentUser, firebaseUserVerified, customToken],
  );

  // Debounced 1.5s auto-sync after remote hydration
  useEffect(() => {
    if (!currentUser || !hydratedRemote) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void performSync(progress, selectedLanguageId);
    }, 1500);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [progress, selectedLanguageId, currentUser, hydratedRemote, performSync]);

  // Helper to update progress and evaluate trophies
  const updateProgress = useCallback((fn: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = fn(prev);
      return {
        ...next,
        unlockedTrophies: evaluateTrophies(next),
      };
    });
  }, []);

  const handleCompleteLesson = (lessonId: string, xpBonus = 10) => {
    updateProgress((prev) => {
      const already = prev.completedLessonIds.includes(lessonId);
      const completedLessonIds = already
        ? prev.completedLessonIds
        : [lessonId, ...prev.completedLessonIds].slice(0, 450);
      const next = applyStreakAndDailyXp(
        { ...prev, completedLessonIds },
        already ? 0 : xpBonus,
        already ? undefined : { lessonsDone: 1 },
      );
      return next;
    });
    showToast(xpBonus > 0 ? `পাঠ সম্পন্ন হয়েছে! (+${toBnNumber(xpBonus)} XP)` : 'পাঠ সম্পন্ন চিহ্নিত আছে।');
  };

  const handleRecordTestResult = (record: TestAttemptRecord, lessonId: string, passed: boolean) => {
    updateProgress((prev) => {
      const testHistory = [record, ...prev.testHistory].slice(0, 120);
      const completedLessonIds =
        passed && !prev.completedLessonIds.includes(lessonId)
          ? [lessonId, ...prev.completedLessonIds].slice(0, 450)
          : prev.completedLessonIds;
      return applyStreakAndDailyXp(
        { ...prev, testHistory, completedLessonIds },
        record.xpEarned,
        { testsDone: 1, lessonsDone: passed && !prev.completedLessonIds.includes(lessonId) ? 1 : 0 },
      );
    });
    showToast(`পরীক্ষা সম্পন্ন! (+${toBnNumber(record.xpEarned)} XP)`);
  };

  const handleAddMistake = (item: MistakeItem) => {
    updateProgress((prev) => ({
      ...prev,
      mistakes: addMistakeUnique(prev.mistakes, item),
    }));
  };

  const handlePracticeMistake = (mistakeId: string) => {
    updateProgress((prev) =>
      applyStreakAndDailyXp(
        { ...prev, mistakes: prev.mistakes.filter((m) => m.id !== mistakeId) },
        8,
      ),
    );
    showToast('ভুল অনুশীলন সম্পন্ন! (+৮ XP)');
  };

  const handleDeleteMistake = (mistakeId: string) => {
    updateProgress((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
    }));
  };

  const handleReviewFlashcard = (cardId: string, quality: 1 | 3 | 5, xp: number) => {
    updateProgress((prev) =>
      applyStreakAndDailyXp(
        {
          ...prev,
          cards: { ...prev.cards, [cardId]: reviewCardSm2(prev.cards[cardId], quality) },
        },
        xp,
        { cardsDone: 1 },
      ),
    );
  };

  const handleRecordVoicePractice = useCallback(() => {
    updateProgress((prev) =>
      applyStreakAndDailyXp(
        { ...prev, voiceSessionsCount: (prev.voiceSessionsCount || 0) + 1 },
        5,
        { voiceDone: 1 },
      ),
    );
  }, [updateProgress]);

  const handleClaimDailyGift = (bonusXp: number) => {
    const today = getTodayKey();
    updateProgress((prev) => {
      if (prev.claimedGiftDates.includes(today)) return prev;
      return applyStreakAndDailyXp(
        { ...prev, claimedGiftDates: [today, ...prev.claimedGiftDates].slice(0, 365) },
        bonusXp,
      );
    });
    showToast(`অভিনন্দন! দৈনিক গিফট বোনাস +${toBnNumber(bonusXp)} XP যুক্ত হয়েছে!`);
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Google অ্যাকাউন্টে লগইন সম্পন্ন হয়েছে।');
    } catch {
      showToast('Google লগইন বাতিল বা ব্যর্থ হয়েছে।');
    }
  };

  const handleSignOut = async () => {
    if (currentUser?.provider === 'google') {
      await signOut(auth).catch(() => undefined);
    }
    setCustomToken(null);
    setCurrentUser(null);
    setFirebaseUserVerified(false);
    setHydratedRemote(false);
    setSyncStatus('idle');
    showToast('লগআউট সম্পন্ন হয়েছে।');
  };

  const handleCustomLoginSuccess = (
    token: string,
    user: AuthUserProfile,
    remoteProgress: Partial<UserProgress>,
  ) => {
    setCustomToken(token);
    setCurrentUser(user);
    setProgress((prev) => {
      const merged = mergeUserProgress(prev, remoteProgress);
      merged.unlockedTrophies = evaluateTrophies(merged);
      return merged;
    });
    setHydratedRemote(true);
    setSyncStatus('synced');
  };

  const desktopNavItems: Array<{ id: AppTab; label: string }> = [
    { id: 'home', label: 'হোম' },
    { id: 'voice', label: 'ভয়েস চ্যাট' },
    { id: 'lessons', label: 'পাঠ্যক্রম' },
    { id: 'practice', label: 'অনুশীলন' },
    { id: 'languages', label: 'ভাষা সম্ভার' },
    { id: 'account', label: 'অ্যাকাউন্ট ও রিপোর্ট' },
  ];

  const isGoogleAdmin = Boolean(
    currentUser?.provider === 'google' &&
      firebaseUserVerified &&
      currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-12 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-stone-200 px-2.5 sm:px-4">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <BuliLogo className="w-6 h-6" />
            <span className="font-display font-bold text-base text-stone-900">বুলি</span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {desktopNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs lg:text-sm font-semibold transition cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#0F4C5C] text-white'
                    : 'text-stone-700 hover:bg-[#F3F1EC]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selectedLanguageId}
              onChange={(e) => setSelectedLanguageId(e.target.value)}
              aria-label="ভাষা নির্বাচন"
              className="max-w-[130px] sm:max-w-[180px] text-xs font-semibold bg-white border border-stone-200 rounded-lg px-2 py-1 text-stone-800"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nameBn} ({l.nativeName})
                </option>
              ))}
            </select>

            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold tabular-nums">
              <span className="text-[#EA580C]">🔥 {toBnNumber(progress.streak)}</span>
              <span className="text-stone-300">·</span>
              <span className="text-[#0F4C5C]">🏆 {toBnNumber(progress.xp)}</span>
            </span>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => {
                setAccountInitSubTab(currentUser ? 'report' : 'auth');
                setActiveTab('account');
              }}
              aria-label="অ্যাকাউন্ট ও রিপোর্ট"
              className={`p-1.5 rounded-lg cursor-pointer ${
                activeTab === 'account'
                  ? 'bg-[#0F4C5C]/10 text-[#0F4C5C]'
                  : currentUser
                    ? 'text-emerald-700 hover:bg-emerald-50'
                    : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <UserCircle2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={
          activeTab === 'voice'
            ? 'flex-1 max-w-4xl w-full mx-auto px-2 sm:px-4 pt-2 pb-16 md:pb-3'
            : 'flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 pt-3 pb-20 md:pb-10'
        }
      >
        {activeTab === 'home' && (
          <Dashboard
            language={language}
            progress={progress}
            currentUser={currentUser}
            onContinueLesson={(tab, topicId) => {
              setLessonTab(tab);
              setLessonTopicId(topicId);
              setActiveTab('lessons');
            }}
            onOpenVoice={() => setActiveTab('voice')}
            onOpenLanguages={() => setActiveTab('languages')}
            onOpenMistakes={() => {
              setPracticeInitMode('mistakes');
              setActiveTab('practice');
            }}
            onOpenAccount={(sub) => {
              setAccountInitSubTab(sub);
              setActiveTab('account');
            }}
            onClaimDailyGift={handleClaimDailyGift}
          />
        )}

        {activeTab === 'voice' && (
          <VoiceAssistant
            language={language}
            launchContext={voiceLaunchCtx}
            onSaveMistake={handleAddMistake}
            onRecordVoicePractice={handleRecordVoicePractice}
          />
        )}

        {activeTab === 'lessons' && (
          <LessonWorkspace
            language={language}
            progress={progress}
            activeTab={lessonTab}
            activeTopicId={lessonTopicId}
            onChangeTopic={(tab, topicId) => {
              setLessonTab(tab);
              setLessonTopicId(topicId);
            }}
            onCompleteLesson={handleCompleteLesson}
            onStartTest={(tab, topicId) => {
              setPracticeInitMode(tab === 'phrases' ? 'phrase_test' : 'grammar_test');
              setPracticeInitTopicId(topicId);
              setActiveTab('practice');
            }}
            onPracticeVoice={(ctx) => {
              setVoiceLaunchCtx(ctx);
              setActiveTab('voice');
            }}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeArena
            key={`${practiceInitMode}_${practiceInitTopicId || 'default'}`}
            language={language}
            progress={progress}
            initialMode={practiceInitMode}
            initialTopicId={practiceInitTopicId}
            onRecordTestResult={handleRecordTestResult}
            onAddMistake={handleAddMistake}
            onPracticeMistake={handlePracticeMistake}
            onDeleteMistake={handleDeleteMistake}
            onReviewFlashcard={handleReviewFlashcard}
          />
        )}

        {activeTab === 'languages' && (
          <LanguageDirectory
            selectedLanguageId={selectedLanguageId}
            onSelectLanguage={(id) => {
              setSelectedLanguageId(id);
              showToast(`${getLanguageById(id).nameBn} নির্বাচিত হয়েছে।`);
              setActiveTab('home');
            }}
          />
        )}

        {activeTab === 'account' && (
          <AccountHub
            initialSubTab={accountInitSubTab}
            currentUser={currentUser}
            customToken={customToken}
            isGoogleAdmin={isGoogleAdmin}
            progress={progress}
            syncStatus={syncStatus}
            onManualSync={() => void performSync(progress, selectedLanguageId)}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onCustomLoginSuccess={handleCustomLoginSuccess}
            onClaimDailyGift={handleClaimDailyGift}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-5 pb-safe">
        {[
          { id: 'home', label: 'হোম', icon: Home },
          { id: 'voice', label: 'ভয়েস', icon: Mic },
          { id: 'lessons', label: 'পাঠ', icon: BookOpen },
          { id: 'practice', label: 'অনুশীলন', icon: Layers },
          { id: 'languages', label: 'ভাষা', icon: Globe2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as AppTab)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer ${
                active ? 'text-[#0F4C5C]' : 'text-stone-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Offline Connectivity Notice */}
      <OfflineIndicator />

      {/* Bengali Toast */}
      {toast && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BuliApp />
    </ErrorBoundary>
  );
}
