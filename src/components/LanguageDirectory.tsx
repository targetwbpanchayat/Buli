import React, { useMemo, useState } from 'react';
import { CheckCircle2, Globe2, Mic, MicOff, Search, SlidersHorizontal, ShieldAlert } from 'lucide-react';
import { ALL_FAMILIES, ALL_REGIONS, LANGUAGES } from '../data/languages';
import type { IndianRegion, LanguageCategory, LanguageEntry, LanguageFamily } from '../types/language';
import { toBnNumber } from '../utils/bengali';

interface LanguageDirectoryProps {
  selectedLanguageId: string;
  onSelectLanguage: (id: string) => void;
}

function voiceBadge(level: LanguageEntry['voiceSupport']) {
  if (level === 'full') return { label: 'পূর্ণ ভয়েস', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  if (level === 'moderate') return { label: 'মাঝারি ভয়েস', cls: 'bg-sky-50 text-sky-800 border-sky-200' };
  if (level === 'weak') return { label: 'দুর্বল ভয়েস', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: 'ভয়েস নেই', cls: 'bg-stone-100 text-stone-600 border-stone-200' };
}

export const LanguageDirectory: React.FC<LanguageDirectoryProps> = ({
  selectedLanguageId,
  onSelectLanguage,
}) => {
  const [queryText, setQueryText] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | LanguageCategory>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | IndianRegion>('all');
  const [familyFilter, setFamilyFilter] = useState<'all' | LanguageFamily>('all');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return LANGUAGES.filter((lang) => {
      if (categoryFilter !== 'all' && lang.category !== categoryFilter) return false;
      if (regionFilter !== 'all' && lang.region !== regionFilter) return false;
      if (familyFilter !== 'all' && lang.family !== familyFilter) return false;
      if (!q) return true;
      return (
        lang.nameBn.toLowerCase().includes(q) ||
        lang.englishName.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q) ||
        lang.family.toLowerCase().includes(q)
      );
    });
  }, [queryText, categoryFilter, regionFilter, familyFilter]);

  const clearFilters = () => {
    setQueryText('');
    setCategoryFilter('all');
    setRegionFilter('all');
    setFamilyFilter('all');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
            <Globe2 className="w-6 h-6 text-[#0F4C5C]" />
            ভারতের ভাষা সম্ভার
          </h1>
          <span className="text-xs sm:text-sm font-semibold text-[#0F4C5C] bg-[#F3F1EC] px-3 py-1 rounded-full tabular-nums">
            {toBnNumber(filtered.length)}টি ভাষা
          </span>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="ভাষা, রাজ্য বা পরিবার..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
              showFilters
                ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                : 'bg-[#F3F1EC] text-stone-800 border-stone-200 hover:bg-stone-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            ফিল্টার
          </button>
        </div>

        {showFilters && (
          <div className="pt-2 border-t border-stone-200 space-y-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'সব (৩৫)' },
                { id: 'eighth_schedule', label: 'অষ্টম তফসিল (২২)' },
                { id: 'associate_official', label: 'ইংরেজি' },
                { id: 'tribal_regional', label: 'জনজাতি ও আঞ্চলিক (১২)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategoryFilter(item.id as 'all' | LanguageCategory)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    categoryFilter === item.id
                      ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                      : 'bg-[#FAF9F6] text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as 'all' | IndianRegion)}
                className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-sm"
              >
                <option value="all">সব অঞ্চল</option>
                {ALL_REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>

              <select
                value={familyFilter}
                onChange={(e) => setFamilyFilter(e.target.value as 'all' | LanguageFamily)}
                className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 text-sm"
              >
                <option value="all">সব ভাষা পরিবার</option>
                {ALL_FAMILIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-2 rounded-xl bg-[#F3F1EC] hover:bg-stone-200 text-sm font-semibold text-stone-700 cursor-pointer"
              >
                ফিল্টার মুছুন
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((lang) => {
          const isSelected = lang.id === selectedLanguageId;
          const vb = voiceBadge(lang.voiceSupport);
          const isVerified = lang.contentStatus === 'complete';
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => onSelectLanguage(lang.id)}
              className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                isSelected
                  ? 'bg-white border-[#0F4C5C] ring-2 ring-[#0F4C5C]/20'
                  : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold text-stone-900 truncate">
                    {lang.nameBn}
                  </p>
                  <p className="text-sm text-stone-600 truncate" style={{ fontFamily: 'var(--font-devanagari)' }}>
                    {lang.nativeName}
                  </p>
                </div>
                {isSelected && (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F4C5C] text-white text-[11px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    নির্বাচিত
                  </span>
                )}
              </div>

              <p className="text-xs text-stone-500 mt-2">
                {lang.family} · {lang.region} · {lang.scriptNameBn}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${vb.cls}`}>
                  {lang.voiceSupport === 'none' ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                  {vb.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {isVerified ? <CheckCircle2 className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                  {isVerified ? 'যাচাইকৃত' : 'যাচাই করা হয়নি'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
