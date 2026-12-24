import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Cloud,
  KeyRound,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculumPaths';
import { LANGUAGES } from '../data/languages';
import type { AuthUserProfile, UserProgress } from '../types/language';
import { formatShortBnDate, getLast7DayKeys, toBnNumber } from '../utils/bengali';
import { listCloudUsers, type CloudUserSummary } from '../utils/cloudSync';
import { TrophyAndGiftsCard } from './TrophyAndGiftsCard';

interface AccountHubProps {
  initialSubTab?: 'report' | 'trophies' | 'auth' | 'admin';
  currentUser: AuthUserProfile | null;
  customToken: string | null;
  isGoogleAdmin: boolean;
  progress: UserProgress;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  onManualSync: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCustomLoginSuccess: (token: string, user: AuthUserProfile, remoteProgress: Partial<UserProgress>) => void;
  onClaimDailyGift: (bonusXp: number) => void;
}

interface ManagedAccount {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  role: 'user' | 'admin';
  defaultLanguageId: string;
  active: boolean;
  xp: number;
  streak: number;
  lessonsCount: number;
  trophyCount: number;
}

export const AccountHub: React.FC<AccountHubProps> = ({
  initialSubTab = 'report',
  currentUser,
  customToken,
  isGoogleAdmin,
  progress,
  syncStatus,
  onManualSync,
  onGoogleSignIn,
  onSignOut,
  onCustomLoginSuccess,
  onClaimDailyGift,
}) => {
  const [subTab, setSubTab] = useState<'report' | 'trophies' | 'auth' | 'admin'>(initialSubTab);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auth status
  const [adminClaimRequired, setAdminClaimRequired] = useState(false);

  // Custom login & claim forms
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [claimDisplayName, setClaimDisplayName] = useState('অ্যাডমিন');
  const [claimUsername, setClaimUsername] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [linkEmailInput, setLinkEmailInput] = useState('');

  // Admin panel
  const [managedUsers, setManagedUsers] = useState<ManagedAccount[]>([]);
  const [cloudUsers, setCloudUsers] = useState<CloudUserSummary[]>([]);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newLangId, setNewLangId] = useState('hindi');
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { adminClaimRequired?: boolean } | null) => {
        if (d) setAdminClaimRequired(Boolean(d.adminClaimRequired));
      })
      .catch(() => undefined);
  }, []);

  const loadAdminLists = async () => {
    if (customToken && isAdmin) {
      try {
        const resp = await fetch('/api/admin/users', {
          headers: { Authorization: `Bearer ${customToken}` },
        });
        if (resp.ok) {
          const data = (await resp.json()) as { users: ManagedAccount[] };
          setManagedUsers(data.users || []);
        }
      } catch {
        // Ignore
      }
    }
    if (isGoogleAdmin) {
      try {
        const list = await listCloudUsers();
        setCloudUsers(list);
      } catch {
        // Ignore
      }
    }
  };

  useEffect(() => {
    if (subTab === 'admin' && isAdmin) {
      void loadAdminLists();
    }
  }, [subTab, isAdmin, customToken, isGoogleAdmin]);

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'লগইন ব্যর্থ হয়েছে।');
        return;
      }
      onCustomLoginSuccess(data.token, data.user, data.progress || {});
      setLoginPassword('');
      setNotice('সফলভাবে লগইন হয়েছে।');
    } catch {
      setErrorMsg('সার্ভারে সংযোগ করা যায়নি।');
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: claimDisplayName,
          username: claimUsername,
          password: claimPassword,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'অ্যাডমিন সেটআপ ব্যর্থ হয়েছে।');
        return;
      }
      setAdminClaimRequired(false);
      onCustomLoginSuccess(data.token, data.user, data.progress || {});
      setClaimPassword('');
      setNotice('অ্যাডমিন অ্যাকাউন্ট তৈরি ও লগইন সম্পন্ন হয়েছে!');
    } catch {
      setErrorMsg('সার্ভারে সংযোগ করা যায়নি।');
    }
  };

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customToken) return;
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await fetch('/api/auth/link-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customToken}`,
        },
        body: JSON.stringify({ email: linkEmailInput }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'ইমেইল যুক্ত করা যায়নি।');
        return;
      }
      setNotice(`ইমেইল (${data.email}) যুক্ত করা হয়েছে।`);
      setLinkEmailInput('');
    } catch {
      setErrorMsg('সার্ভারে সংযোগ করা যায়নি।');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customToken) return;
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customToken}`,
        },
        body: JSON.stringify({
          displayName: newName,
          username: newUsername,
          password: newPassword,
          email: newEmail,
          defaultLanguageId: newLangId,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'শিক্ষার্থী তৈরি করা যায়নি।');
        return;
      }
      setNewName('');
      setNewUsername('');
      setNewPassword('');
      setNewEmail('');
      setNotice('নতুন শিক্ষার্থীর অ্যাকাউন্ট তৈরি হয়েছে।');
      void loadAdminLists();
    } catch {
      setErrorMsg('সার্ভারে সংযোগ করা যায়নি।');
    }
  };

  const toggleUserActive = async (u: ManagedAccount) => {
    if (!customToken) return;
    await fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customToken}`,
      },
      body: JSON.stringify({ active: !u.active }),
    });
    void loadAdminLists();
  };

  const saveResetPassword = async (id: string) => {
    if (!customToken || resetPassword.length < 6) return;
    const resp = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customToken}`,
      },
      body: JSON.stringify({ password: resetPassword }),
    });
    if (resp.ok) {
      setResetUserId(null);
      setResetPassword('');
      setNotice('পাসওয়ার্ড পরিবর্তন করা হয়েছে।');
    }
  };

  const deleteManagedUser = async (id: string) => {
    if (!customToken) return;
    await fetch(`/api/admin/users/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${customToken}` },
    });
    void loadAdminLists();
  };

  // Report computations
  const avgScore =
    progress.testHistory.length > 0
      ? Math.round(progress.testHistory.reduce((acc, t) => acc + t.percent, 0) / progress.testHistory.length)
      : 0;
  const last7Keys = getLast7DayKeys();
  const maxXp7 = Math.max(50, ...last7Keys.map((k) => progress.dailyLogs[k]?.xpEarned ?? 0));

  const languageBreakdown = LANGUAGES.slice(0, 3).map((lang) => {
    const done = ALL_TOPICS.filter((t) => progress.completedLessonIds.includes(`${lang.id}_${t.tab}_${t.id}`)).length;
    return { lang, done, pct: Math.round((done / 18) * 100) };
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-stone-900">
            {currentUser ? currentUser.displayName : 'অ্যাকাউন্ট ও রিপোর্ট'}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            {currentUser
              ? `${currentUser.email || currentUser.username || ''} · ${syncStatus === 'syncing' ? 'সিঙ্ক হচ্ছে...' : syncStatus === 'synced' ? 'সিন্ক সম্পন্ন' : 'স্থানীয় সংরক্ষিত'}`
              : 'আপনার অগ্রগতি ও ট্রফি এই ডিভাইসে সংরক্ষিত আছে।'}
          </p>
        </div>
        {currentUser && (
          <button
            type="button"
            onClick={onManualSync}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-xs sm:text-sm font-semibold text-[#0F4C5C] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
            সিঙ্ক
          </button>
        )}
      </section>

      {/* Sub-tabs */}
      <div className={`grid gap-1.5 bg-[#F3F1EC] p-1.5 rounded-2xl ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {[
          { id: 'report', label: 'রিপোর্ট', icon: BarChart3 },
          { id: 'trophies', label: 'ট্রফি ও গিফট', icon: Trophy },
          { id: 'auth', label: 'লগইন/সিঙ্ক', icon: Cloud },
          ...(isAdmin ? [{ id: 'admin', label: 'অ্যাডমিন', icon: Shield }] : []),
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as 'report' | 'trophies' | 'auth' | 'admin')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                subTab === t.id ? 'bg-white text-[#0F4C5C] shadow-xs' : 'text-stone-600'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-sm text-amber-950">
          {errorMsg}
        </div>
      )}

      {/* Sub-tab 1: Report */}
      {subTab === 'report' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'মোট XP', value: toBnNumber(progress.xp) },
              { label: 'সর্বোচ্চ স্ট্রিক', value: `${toBnNumber(progress.longestStreak)} দিন` },
              { label: 'সম্পন্ন পাঠ', value: `${toBnNumber(progress.completedLessonIds.length)}টি` },
              { label: 'গড় পরীক্ষার স্কোর', value: `${toBnNumber(avgScore)}%` },
            ].map((m) => (
              <div key={m.label} className="bg-white rounded-2xl border border-stone-200 p-4">
                <p className="text-xs text-stone-600">{m.label}</p>
                <p className="font-display text-xl sm:text-2xl font-bold text-stone-900 mt-1 tabular-nums">
                  {m.value}
                </p>
              </div>
            ))}
          </div>

          <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
            <h2 className="font-display text-base font-semibold text-stone-900 mb-4">
              গত ৭ দিনের অনুশীলন
            </h2>
            <div className="grid grid-cols-7 gap-2 items-end h-36">
              {last7Keys.map((key) => {
                const xp = progress.dailyLogs[key]?.xpEarned ?? 0;
                const hPct = Math.max(6, Math.round((xp / maxXp7) * 100));
                return (
                  <div key={key} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[10px] font-semibold text-stone-500 tabular-nums">
                      {toBnNumber(xp)}
                    </span>
                    <div className="w-full max-w-10 rounded-t-lg bg-[#0F4C5C]/85" style={{ height: `${hPct}%` }} />
                    <span className="text-[10px] text-stone-600 tabular-nums">{formatShortBnDate(key)}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-stone-900">
              ভাষাভিত্তিক অগ্রগতি
            </h2>
            {languageBreakdown.map(({ lang, done, pct }) => (
              <div key={lang.id} className="space-y-1">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="font-medium text-stone-800">{lang.nameBn} ({lang.nativeName})</span>
                  <span className="tabular-nums text-stone-600">{toBnNumber(done)} / ১৮টি ({toBnNumber(pct)}%)</span>
                </div>
                <div className="h-2 rounded-full bg-[#F3F1EC] overflow-hidden">
                  <div className="h-full bg-[#0F4C5C]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </section>

          <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-2.5">
            <h2 className="font-display text-base font-semibold text-stone-900">
              সাম্প্রতিক পরীক্ষার ফলাফল
            </h2>
            {progress.testHistory.length === 0 ? (
              <p className="text-sm text-stone-600">এখনো কোনো পরীক্ষা দেওয়া হয়নি।</p>
            ) : (
              progress.testHistory.slice(0, 8).map((t) => (
                <div key={t.id} className="flex items-center justify-between text-sm border-b border-stone-100 last:border-0 pb-2">
                  <span className="text-stone-800 truncate">{t.topicTitleBn}</span>
                  <span className="font-semibold text-[#0F4C5C] tabular-nums shrink-0">
                    {toBnNumber(t.score)}/{toBnNumber(t.total)} ({toBnNumber(t.percent)}%)
                  </span>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* Sub-tab 2: Trophies & Gifts */}
      {subTab === 'trophies' && (
        <TrophyAndGiftsCard progress={progress} onClaimDailyGift={onClaimDailyGift} />
      )}

      {/* Sub-tab 3: Login / Sync */}
      {subTab === 'auth' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-stone-900">Google ক্লাউড সিঙ্ক</h2>
            {currentUser?.provider === 'google' ? (
              <div className="space-y-3">
                <p className="text-sm text-stone-700">লগইন আছেন: <span className="font-semibold">{currentUser.email}</span></p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-sm font-semibold text-stone-800 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  বের হন
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="w-full py-3 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-sm font-semibold cursor-pointer"
              >
                Google দিয়ে সিন্ক ও লগইন করুন
              </button>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            {currentUser?.provider === 'custom' ? (
              <div className="space-y-3">
                <h2 className="font-display text-base font-semibold text-stone-900">কাস্টম অ্যাকাউন্ট</h2>
                <p className="text-sm text-stone-700">ইউজার আইডি: <span className="font-semibold">{currentUser.username}</span></p>
                <form onSubmit={handleLinkEmail} className="space-y-2 pt-2 border-t border-stone-200">
                  <label className="block text-xs font-semibold text-stone-700">
                    আপনার ফোনের ইমেইল আইডি যুক্ত করুন:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={linkEmailInput}
                      onChange={(e) => setLinkEmailInput(e.target.value)}
                      placeholder="name@example.com"
                      className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                    />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold cursor-pointer">
                      যুক্ত করুন
                    </button>
                  </div>
                </form>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-sm font-semibold text-stone-800 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  বের হন
                </button>
              </div>
            ) : adminClaimRequired ? (
              <form onSubmit={handleClaimAdmin} className="space-y-3">
                <h2 className="font-display text-base font-semibold text-stone-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#EA580C]" />
                  প্রথমবার অ্যাডমিন অ্যাকাউন্ট সেটআপ
                </h2>
                <input
                  type="text"
                  value={claimDisplayName}
                  onChange={(e) => setClaimDisplayName(e.target.value)}
                  placeholder="অ্যাডমিনের নাম"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
                <input
                  type="text"
                  value={claimUsername}
                  onChange={(e) => setClaimUsername(e.target.value)}
                  placeholder="ইউজার আইডি (যেমন: admin)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <input
                  type="password"
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold cursor-pointer">
                  অ্যাডমিন অ্যাকাউন্ট তৈরি করুন
                </button>
              </form>
            ) : (
              <form onSubmit={handleCustomLogin} className="space-y-3">
                <h2 className="font-display text-base font-semibold text-stone-900">
                  ইউজার আইডি ও পাসওয়ার্ড দিয়ে লগইন
                </h2>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="ইউজার আইডি"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="পাসওয়ার্ড"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold cursor-pointer">
                  লগইন করুন
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {/* Sub-tab 4: Admin Panel */}
      {subTab === 'admin' && isAdmin && (
        <div className="space-y-4">
          {customToken && (
            <>
              <form onSubmit={handleCreateUser} className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
                <h2 className="font-display text-base font-semibold text-stone-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#0F4C5C]" />
                  নতুন শিক্ষার্থীর আইডি-পাসওয়ার্ড তৈরি করুন
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="শিক্ষার্থীর নাম" className="px-3 py-2 rounded-xl border border-stone-200 text-sm" required />
                  <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="ইউজার আইডি" className="px-3 py-2 rounded-xl border border-stone-200 text-sm" required />
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="পাসওয়ার্ড (৬+)" className="px-3 py-2 rounded-xl border border-stone-200 text-sm" required />
                  <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="ইমেইল (ঐচ্ছিক)" className="px-3 py-2 rounded-xl border border-stone-200 text-sm" />
                  <select value={newLangId} onChange={(e) => setNewLangId(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 text-sm">
                    {LANGUAGES.slice(0, 10).map((l) => (
                      <option key={l.id} value={l.id}>{l.nameBn}</option>
                    ))}
                  </select>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold cursor-pointer">
                    তৈরি করুন
                  </button>
                </div>
              </form>

              <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
                <h2 className="font-display text-base font-semibold text-stone-900">
                  পরিচালিত শিক্ষার্থী ({toBnNumber(managedUsers.length)})
                </h2>
                <div className="space-y-2">
                  {managedUsers.map((u) => (
                    <div key={u.id} className="rounded-xl border border-stone-200 p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          {u.displayName} <span className="text-xs font-normal text-stone-500">({u.username})</span>
                        </p>
                        <p className="text-xs text-stone-600 tabular-nums">
                          XP: {toBnNumber(u.xp)} · স্ট্রিক: {toBnNumber(u.streak)} · পাঠ: {toBnNumber(u.lessonsCount)} · ট্রফি: {toBnNumber(u.trophyCount)}
                        </p>
                      </div>
                      {u.role !== 'admin' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {resetUserId === u.id ? (
                            <div className="flex gap-1">
                              <input
                                type="password"
                                value={resetPassword}
                                onChange={(e) => setResetPassword(e.target.value)}
                                placeholder="নতুন পাসওয়ার্ড"
                                className="px-2 py-1 rounded-lg border border-stone-200 text-xs w-28"
                              />
                              <button
                                type="button"
                                onClick={() => void saveResetPassword(u.id)}
                                className="px-2 py-1 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold cursor-pointer"
                              >
                                সংরক্ষণ
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setResetUserId(u.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#F3F1EC] text-xs font-semibold text-stone-800 cursor-pointer"
                            >
                              পাসওয়ার্ড বদল
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void toggleUserActive(u)}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                              u.active
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-stone-100 text-stone-600 border-stone-200'
                            }`}
                          >
                            {u.active ? 'সক্রিয়' : 'বন্ধ'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteManagedUser(u.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label="মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {isGoogleAdmin && (
            <section className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-stone-900">
                ক্লাউডে সিন্ক হওয়া শিক্ষার্থী ({toBnNumber(cloudUsers.length)})
              </h2>
              {cloudUsers.length === 0 ? (
                <p className="text-sm text-stone-600">এখনো কোনো ক্লাউড শিক্ষার্থী পাওয়া যায়নি।</p>
              ) : (
                <div className="space-y-2">
                  {cloudUsers.map((cu) => (
                    <div key={cu.uid} className="rounded-xl border border-stone-200 p-3 flex items-center justify-between text-sm">
                      <span className="font-medium text-stone-900">{cu.displayName}</span>
                      <span className="text-xs text-stone-600 tabular-nums">
                        XP: {toBnNumber(cu.totalXp || 0)} · স্ট্রিক: {toBnNumber(cu.streak || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
