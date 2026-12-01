import React, { useState } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { useBackHandler } from '../context/BackNavigationContext';
import { Settings as SettingsIcon, Save, Edit3, Info, Scale, Trash2 } from 'lucide-react';
import { CropType } from '../types';

export const Settings = () => {
  const { state, updateCropMilestone, updateLivestockParams, updateFeedPrices, resetData } = useFarmContext();
  const [selectedCrop, setSelectedCrop] = useState<CropType>('wheat');
  const [targetQuantity, setTargetQuantity] = useState<number>(1000);
  const [showFormulaInfo, setShowFormulaInfo] = useState<boolean>(false);

  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [resetDoneMsg, setResetDoneMsg] = useState(false);

  useBackHandler(showConfirmReset, () => setShowConfirmReset(false));

  const handleReset = () => {
    resetData();
    setShowConfirmReset(false);
    setResetDoneMsg(true);
    setTimeout(() => setResetDoneMsg(false), 3500);
  };

  const activeCropBP = state.cropBestPractices.find(bp => bp.cropType === selectedCrop);

  const calcAmount = (basePerTon: number) => {
    const amount = (basePerTon / 1000) * targetQuantity;
    return parseFloat(amount.toFixed(1));
  };

  return (
    <div className="space-y-6">
      <div className="border-r-4 border-r-blue-500 pr-3 py-1 flex items-start gap-2.5">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-sm text-blue-900 leading-relaxed font-medium">
          البيانات الافتراضية هنا تعتمد على <strong>المتوسط العلمي المعتمد للتربة الطينية بالدلتا (محافظة المنوفية)</strong> وفق توصيات مركز البحوث الزراعية ومعهد بحوث الإنتاج الحيواني؛ فلا تعتمد على الحد الأقصى ولا الأدنى، ويمكنك تعديل أي رقم ليناسب أرضك وقطيعك.
        </p>
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Crop Settings */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
          <Edit3 className="w-5 h-5 ml-2 text-green-600" />
          تعديل مواعيد الزراعة والممارسات
        </h3>
        
        <div className="mb-4">
          <select 
            value={selectedCrop} 
            onChange={(e) => setSelectedCrop(e.target.value as CropType)}
            className="w-full p-2.5 rounded-lg bg-white focus:ring-2 focus:ring-green-500 outline-none font-bold text-gray-700"
          >
            {state.cropBestPractices.map(bp => (
              <option key={bp.cropType} value={bp.cropType}>{bp.nameAr}</option>
            ))}
          </select>
        </div>

        <div className="divide-y divide-emerald-100">
          {activeCropBP?.milestones.map(ms => (
            <div key={ms.id} className="flex items-center justify-between py-3 px-1">
              <div className="flex-1">
                <p className="font-bold text-sm text-gray-800">{ms.titleAr}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">بعد</span>
                <input 
                  type="number" 
                  value={ms.daysAfterSowing}
                  onChange={(e) => updateCropMilestone(selectedCrop, ms.id, parseInt(e.target.value) || 0)}
                  className="w-16 p-1 text-center rounded-md bg-white focus:ring-2 focus:ring-green-500 outline-none"
                />
                <span className="text-xs text-gray-500">يوم</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Livestock Settings */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
          <Edit3 className="w-5 h-5 ml-2 text-rose-600" />
          تعديل معايير الماشية
        </h3>
        
        <div className="divide-y divide-emerald-100">
          {state.livestock.map(animal => (
            <div key={animal.id} className="py-4 first:pt-1 space-y-3">
              <h4 className="font-bold text-gray-800 pb-1">{animal.nameAr}</h4>
              
              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-700">متوسط الوزن (كجم)</label>
                <input 
                  type="number" 
                  value={animal.averageWeightKg}
                  onChange={(e) => updateLivestockParams(animal.id, parseInt(e.target.value) || 0, animal.dailyDryMatterPercent)}
                  className="w-20 p-1 text-center rounded-md bg-white focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm text-gray-700">نسبة المادة الجافة يومياً (%)</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={parseFloat((animal.dailyDryMatterPercent * 100).toFixed(1))}
                  onChange={(e) => updateLivestockParams(animal.id, animal.averageWeightKg, (parseFloat(e.target.value) || 0) / 100)}
                  className="w-20 p-1 text-center rounded-md bg-white focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Feed Unit Prices */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center">
          <Scale className="w-5 h-5 ml-2 text-blue-600" />
          أسعار الأعلاف لحساب تكلفة الحلاب (ج.م / كجم)
        </h3>
        <p className="text-xs text-gray-500 mb-3">
          تُستخدم هذه الأسعار لحساب تكلفة العليقة اليومية وصافي ربح إنتاج اللبن في قسم المواشي.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: 'i1', label: 'برسيم أخضر' },
            { id: 'i2', label: 'سيلاج ذرة' },
            { id: 'i3', label: 'علف مركز' },
            { id: 'i4', label: 'تبن قمح' }
          ].map(item => (
            <div key={item.id} className="space-y-1">
              <label className="text-xs font-bold text-gray-700">{item.label}</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={state.feedPrices?.[item.id] ?? 0}
                onChange={(e) => updateFeedPrices({ [item.id]: parseFloat(e.target.value) || 0 })}
                className="w-full p-2 text-center rounded-lg bg-white font-bold text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Feed Formula Settings */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-bold text-gray-800 flex items-center">
            <Scale className="w-5 h-5 ml-2 text-amber-600" />
            تركيبة العلف المركز المتوازن (16% بروتين)
          </h3>
          <button 
            onClick={() => setShowFormulaInfo(!showFormulaInfo)} 
            className={`p-1.5 rounded-lg transition-colors ${showFormulaInfo ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'}`}
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-gray-600 mb-4 leading-relaxed">
          المتوسط المعتمد من معهد بحوث الإنتاج الحيواني (متوسط مناسب للتسمين والحلاب)، ويُقدم بجانب العلف المالئ الخشن (برسيم / سيلاج / تبن) مع إتاحة المياه النظيفة باستمرار.
        </p>

        {showFormulaInfo && (
          <div className="mb-4 border-r-4 border-r-amber-500 pr-3 py-1 text-sm text-gray-700 space-y-3 animate-in fade-in slide-in-from-top-2">
            <h4 className="font-bold text-amber-800">فوائد مكونات التركيبة (متوسط النسب):</h4>
            <ul className="list-disc list-inside space-y-1.5 text-xs">
              <li><strong>ذرة صفراء مجروشة (56%):</strong> المصدر الأساسي للطاقة والنشويات لرفع معدلات التحويل وإدرار اللبن.</li>
              <li><strong>ردة خشنة (21%):</strong> مصدر متوسط للطاقة والفوسفور وتضبط الألياف لمنع التلبك.</li>
              <li><strong>كسب فول صويا 44% (16.5%):</strong> يرفع البروتين الخام للتركيبة إلى ~16% لتناسب الحلاب والتسمين معاً.</li>
              <li><strong>مولاس (3%):</strong> نسبة معتدلة للطاقة السريعة وربط الغبار دون التسبب في إسهال.</li>
            </ul>
            <h4 className="font-bold text-amber-800 mt-3">الإضافات القياسية لكل طن:</h4>
            <ul className="list-disc list-inside space-y-1.5 text-xs">
              <li><strong>حجر جيري (15 كجم) وملح طعام (10 كجم):</strong> لتعويض نقص الكالسيوم والصوديوم في الحبوب.</li>
              <li><strong>بيكربونات صوديوم (5 كجم):</strong> لمعادلة حموضة الكرش ومنع اللكمة.</li>
              <li><strong>بريمكس أملاح وفيتامينات (3 كجم) ومضاد سموم (2 كجم):</strong> لدعم المناعة والوقاية من سموم التخزين.</li>
            </ul>
          </div>
        )}

        <div className="mb-4 flex items-center gap-3 py-2">
          <label className="text-sm font-bold text-gray-700 whitespace-nowrap">الكمية المطلوبة (كجم):</label>
          <input
            type="number"
            min="1"
            value={targetQuantity}
            onChange={(e) => setTargetQuantity(parseFloat(e.target.value) || 0)}
            className="w-full p-2 text-center rounded-lg bg-white focus:ring-2 focus:ring-amber-500 outline-none font-black text-amber-700 text-lg"
          />
        </div>

        <div className="divide-y divide-emerald-100">
          <div className="flex justify-between items-center py-3 px-1">
            <span className="font-bold text-sm text-gray-800">ذرة صفراء مجروشة</span>
            <span className="font-black text-amber-700">{calcAmount(560)} كجم</span>
          </div>
          <div className="flex justify-between items-center py-3 px-1">
            <span className="font-bold text-sm text-gray-800">ردة خشنة (نخالة قمح)</span>
            <span className="font-black text-amber-700">{calcAmount(210)} كجم</span>
          </div>
          <div className="flex justify-between items-center py-3 px-1">
            <div className="flex flex-col">
              <span className="font-bold text-sm text-gray-800">كسب فول صويا (44%)</span>
              <span className="text-[10px] text-gray-500">لضبط البروتين عند 16%</span>
            </div>
            <span className="font-black text-amber-700">{calcAmount(165)} كجم</span>
          </div>
          <div className="flex justify-between items-center py-3 px-1">
            <div className="flex flex-col">
              <span className="font-bold text-sm text-gray-800">مولاس</span>
              <span className="text-[10px] text-gray-500">للطاقة وربط الغبار</span>
            </div>
            <span className="font-black text-amber-700">{calcAmount(30)} كجم</span>
          </div>
          
          <div className="pt-4">
            <h4 className="text-sm font-bold text-gray-700 mb-2">إضافات هامة جداً:</h4>
            <div className="grid grid-cols-2 divide-y divide-x divide-x-reverse divide-emerald-100">
              <div className="p-2.5 text-center">
                <span className="block text-xs text-gray-600 mb-1">حجر جيري (بودرة بلاط)</span>
                <span className="font-bold text-sm text-gray-800">{calcAmount(15)} كجم</span>
              </div>
              <div className="p-2.5 text-center">
                <span className="block text-xs text-gray-600 mb-1">ملح طعام</span>
                <span className="font-bold text-sm text-gray-800">{calcAmount(10)} كجم</span>
              </div>
              <div className="p-2.5 text-center">
                <span className="block text-xs text-gray-600 mb-1">بيكربونات صوديوم</span>
                <span className="font-bold text-sm text-gray-800">{calcAmount(5)} كجم</span>
              </div>
              <div className="p-2.5 text-center">
                <span className="block text-xs text-gray-600 mb-1">بريمكس أملاح وفيتامينات</span>
                <span className="font-bold text-sm text-gray-800">{calcAmount(3)} كجم</span>
              </div>
              <div className="p-2.5 text-center col-span-2">
                <span className="block text-xs text-gray-600 mb-1">مضاد سموم فطرية</span>
                <span className="font-bold text-sm text-gray-800">{calcAmount(2)} كجم</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-red-200">
        {!showConfirmReset ? (
          <button
            onClick={() => setShowConfirmReset(true)}
            className="w-full flex items-center justify-center gap-2 p-4 bg-red-50 text-red-600 rounded-2xl border-2 border-red-100 font-black hover:bg-red-100 transition-all active:scale-95"
          >
            <Trash2 className="w-5 h-5" />
            تصفير البيانات والبدء من جديد
          </button>
        ) : (
          <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <p className="text-sm font-black text-red-900 text-center">سيتم مسح المحاصيل والمواشي والمخزن والمالية مع الإبقاء على الأساسيات والممارسات المعتمدة فقط. هل أنت متأكد؟</p>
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
          <p className="text-xs text-center text-green-700 mt-3 font-black">
            تم تصفير جميع المحاصيل والمواشي والسجلات والإبقاء على الممارسات الأساسية المعتمدة!
          </p>
        )}
        <p className="text-[10px] text-center text-gray-400 mt-2 font-bold select-none">
          يتم الاحتفاظ بالممارسات الزراعية المعتمدة وإعدادات الأسعار الأساسية فقط.
        </p>
      </div>
    </div>
  );
};
