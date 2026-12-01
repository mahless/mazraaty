import React, { useRef, useState } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { useBackHandler } from '../context/BackNavigationContext';
import { Database, CheckCircle2, AlertCircle, Trash2, FileCheck2, Link2, RefreshCw, Unlink } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';

export const Backup = () => {
  const {
    exportBackup,
    importBackup,
    resetData,
    linkedFileName,
    linkedFileNeedsPermission,
    fileSyncSupported,
    fileSyncError,
    lastFileSavedAt,
    linkNewBackupFile,
    linkExistingBackupFile,
    reconnectLinkedFile,
    unlinkBackupFile
  } = useFarmContext();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [resetDoneMsg, setResetDoneMsg] = useState(false);

  useBackHandler(showConfirmReset, () => setShowConfirmReset(false));

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        const success = importBackup(content);
        if (success) {
          setImportStatus('success');
          setTimeout(() => setImportStatus('idle'), 3000);
        } else {
          setImportStatus('error');
          setTimeout(() => setImportStatus('idle'), 3000);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleReset = () => {
    resetData();
    setShowConfirmReset(false);
    setResetDoneMsg(true);
    setTimeout(() => setResetDoneMsg(false), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Local File Auto-Overwrite Section */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center">
          <FileCheck2 className="w-5 h-5 ml-2 text-emerald-600" />
          ربط ملف محلي للحفظ التلقائي
        </h3>
        <p className="text-sm text-gray-600 mb-4 leading-relaxed">
          اربط ملفاً واحداً على جهازك؛ وسيقوم التطبيق بالكتابة فوقه تلقائياً بعد أي تعديل أو إضافة للبيانات بدون أي تدخل منك أو مزامنة سحابية.
        </p>

        {linkedFileName ? (
          <div className="space-y-3 py-2 border-r-4 border-r-emerald-600 pr-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-black text-emerald-900 text-sm">الملف المرتبط: {linkedFileName}</p>
                {lastFileSavedAt && !linkedFileNeedsPermission && (
                  <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                    آخر تحديث تلقائي: {format(parseISO(lastFileSavedAt), 'hh:mm:ss a', { locale: ar })}
                  </p>
                )}
              </div>
              <button
                onClick={unlinkBackupFile}
                className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-black hover:bg-red-100 transition flex items-center gap-1 shrink-0"
              >
                <Unlink className="w-3.5 h-3.5" />
                فك الربط
              </button>
            </div>

            {linkedFileNeedsPermission && (
              <button
                onClick={reconnectLinkedFile}
                className="w-full py-3 bg-amber-500 text-white rounded-xl font-black text-sm hover:bg-amber-600 transition flex items-center justify-center gap-2 active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                إعادة تفعيل صلاحية الكتابة التلقائية على الملف
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            <button
              onClick={linkNewBackupFile}
              disabled={!fileSyncSupported}
              className="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-base hover:bg-emerald-700 transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 disabled:opacity-50"
            >
              <Link2 className="w-5 h-5" />
              إنشاء وربط ملف حفظ تلقائي جديد
            </button>
            <button
              onClick={linkExistingBackupFile}
              disabled={!fileSyncSupported}
              className="w-full py-3 bg-white text-emerald-800 border border-emerald-300 rounded-2xl font-black text-sm hover:bg-emerald-50 transition flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              فتح وربط ملف بيانات موجود
            </button>
          </div>
        )}

        {fileSyncError && (
          <div className="mt-3 py-2 border-r-4 border-r-amber-500 pr-3 flex items-start gap-2 text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span className="text-xs font-bold leading-relaxed">{fileSyncError}</span>
          </div>
        )}
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center">
          <Database className="w-5 h-5 ml-2 text-indigo-600" />
          النسخ الاحتياطي اليدوي
        </h3>
        
        <p className="text-sm text-gray-600 mb-5 leading-relaxed">
          يمكنك حفظ نسخة يدوية من جميع بيانات مزرعتك (المحاصيل، الماشية، المخزن، والمالية) أو استعادتها في أي وقت.
        </p>

        <div className="grid grid-cols-1 gap-3">
          {/* Export Button */}
          <button 
            onClick={exportBackup}
            className="w-full py-4 bg-green-600 text-white rounded-2xl font-black text-lg hover:bg-green-700 transition flex items-center justify-center shadow-lg shadow-green-600/30 active:scale-95"
          >
            تنزيل نسخة احتياطية
          </button>

          {/* Import Button */}
          <div className="relative">
            <input 
              type="file" 
              accept=".json"
              onChange={handleFileChange}
              ref={fileInputRef}
              className="hidden"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 transition flex items-center justify-center shadow-lg shadow-indigo-600/30 active:scale-95"
            >
              استعادة من ملف
            </button>
          </div>
        </div>

        {/* Status Messages */}
        {importStatus === 'success' && (
          <div className="mt-4 py-2 border-r-4 border-r-green-600 pr-3 flex items-center gap-3 text-green-800 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <span className="font-bold">تم استعادة البيانات بنجاح!</span>
          </div>
        )}

        {importStatus === 'error' && (
          <div className="mt-4 py-2 border-r-4 border-r-red-600 pr-3 flex items-center gap-3 text-red-800 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span className="font-bold">فشل الاستيراد. تأكد من أن الملف صحيح.</span>
          </div>
        )}
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Danger Zone */}
      <div>
        <h3 className="text-lg font-bold text-red-800 mb-2 flex items-center">
          <Trash2 className="w-5 h-5 ml-2 text-red-600" />
          منطقة الخطر
        </h3>
        <p className="text-xs text-red-700 mb-4 font-bold">
          سيتم تصفير جميع المحاصيل والمواشي والمخزن والمالية نهائياً مع الإبقاء على الأساسيات والممارسات المعتمدة فقط.
        </p>

        {!showConfirmReset ? (
          <button 
            onClick={() => setShowConfirmReset(true)}
            className="w-full py-3 bg-white text-red-600 border-2 border-red-200 rounded-xl font-black text-base hover:bg-red-50 transition active:scale-95"
          >
            مسح جميع البيانات والبدء من جديد
          </button>
        ) : (
          <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <p className="text-sm font-black text-red-900 text-center">هل أنت متأكد؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="flex gap-2">
              <button 
                onClick={handleReset}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-black text-base shadow-lg shadow-red-600/20 active:scale-95"
              >
                نعم، صفّر البيانات
              </button>
              <button 
                onClick={() => setShowConfirmReset(false)}
                className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-xl font-black text-base active:scale-95"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {resetDoneMsg && (
          <div className="mt-4 py-2 border-r-4 border-r-green-600 pr-3 flex items-center gap-3 text-green-800 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <span className="font-bold text-sm">تم تصفير كافة السجلات والبدء من جديد مع الاحتفاظ بالممارسات المعتمدة!</span>
          </div>
        )}
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      <div className="border-r-4 border-r-amber-500 pr-3 py-1 flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-900 leading-relaxed font-medium">
          <strong>ملاحظة هامة:</strong> عند استيراد نسخة احتياطية، سيتم مسح البيانات الحالية واستبدالها ببيانات النسخة المستوردة. يرجى التأكد من حفظ نسخة من بياناتك الحالية إذا كانت هامة.
        </p>
      </div>
    </div>
  );
};
