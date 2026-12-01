import React, { useState } from 'react';
import { Download, X, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useBackHandler } from '../context/BackNavigationContext';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  useBackHandler(showIOSGuide, () => setShowIOSGuide(false));

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-black text-white shadow-md shadow-green-600/20 hover:bg-green-700 transition active:scale-95"
        title="تثبيت التطبيق على جهازك"
      >
        <Download className="w-4 h-4" />
        <span>تثبيت</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-xl bg-green-50 border border-green-200 px-3 py-2 text-xs font-black text-green-800 hover:bg-green-100 transition active:scale-95"
          title="تثبيت على آيفون وآيباد"
        >
          <Download className="w-4 h-4" />
          <span>تثبيت</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" dir="rtl">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-gray-800">تثبيت التطبيق على آيفون / آيباد</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm font-bold text-gray-700 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span>1. افتح التطبيق في متصفح Safari واضغط على زر</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700">
                    <Share className="w-3.5 h-3.5" /> مشاركة
                  </span>
                </li>
                <li>2. مرر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong> (Add to Home Screen).</li>
                <li>3. اضغط <strong>إضافة</strong> ليظهر كتطبيق مستقل ويعمل بدون إنترنت.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-green-600 py-3 text-sm font-black text-white hover:bg-green-700 transition"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
