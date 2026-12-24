import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="অ্যাপ ইনস্টল করুন"
        className="inline-flex items-center gap-1 rounded-lg bg-[#0F4C5C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B3B48] transition cursor-pointer shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">ইনস্টল</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="হোম স্ক্রিনে যোগ করুন"
          className="inline-flex items-center gap-1 rounded-lg border border-[#0F4C5C]/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F4C5C] hover:bg-[#0F4C5C]/5 transition cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">ইনস্টল</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-stone-200">
              <div className="flex items-start justify-between gap-2">
                <h3 id="ios-install-title" className="font-display text-base font-bold text-stone-900">
                  আইফোন বা আইপ্যাডে ইনস্টল করুন
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="বন্ধ করুন"
                  className="p-1 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-stone-700 list-decimal list-inside">
                <li>
                  Safari-এর নিচের বা উপরের <strong>Share</strong> বোতামে ট্যাপ করুন।
                </li>
                <li>
                  নিচে স্ক্রোল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                </li>
                <li>
                  উপরের <strong>Add</strong> বোতামে ট্যাপ করলেই হোম স্ক্রিনে &ldquo;বুলি&rdquo; যোগ হয়ে যাবে।
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-[#0F4C5C] py-2 text-sm font-semibold text-white hover:bg-[#0B3B48] transition cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
