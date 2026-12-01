import React, { useState, useEffect, useRef } from 'react';
import { Settings } from './Settings';
import { Backup } from './Backup';
import { cropDiseases } from '../data/cropDiseases';
import {
  LIVESTOCK_VACCINATIONS_GUIDE,
  LIVESTOCK_BREEDING_GUIDE,
  LIVESTOCK_DISEASES_GUIDE,
  LIVESTOCK_FEEDING_RULES
} from '../data/livestockGuide';
import {
  X, ShieldAlert, Bug, Droplets, Leaf, Timer, Info, ChevronDown, ChevronUp,
  Calendar, Tractor, Sprout, Droplet, FlaskConical, Scissors, Syringe, HeartPulse, Utensils, User
} from 'lucide-react';
import { useBackHandler } from '../context/BackNavigationContext';

interface FarmerProfileProps {
  onClose: () => void;
}

type Tab = 'settings' | 'instructions' | 'backup';

export const FarmerProfile: React.FC<FarmerProfileProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<Tab>('instructions');
  const [guideScope, setGuideScope] = useState<'crops' | 'livestock'>('crops');
  const [selectedCrop, setSelectedCrop] = useState<string>('wheat');
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useBackHandler(showAdditionalDetails, () => setShowAdditionalDetails(false));

  // Reset scroll to top when internal tab changes
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo(0, 0);
    }
  }, [activeTab, guideScope]);

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-[100] flex justify-end" dir="rtl">
      <div className="w-full max-w-md pt-2 bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 h-[100dvh] shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Safe Area Spacer for Notch */}
        <div className="h-safe w-full bg-white/40 shrink-0" />

        {/* Header */}
        <header className="bg-white/80 backdrop-blur-xl border-b border-white/40 z-50 px-4 py-4 shadow-md shrink-0">
          <div className="flex items-center justify-between max-w-md mx-auto">
            <div className="flex items-center gap-2">
              <div className="bg-green-600 p-2 rounded-xl shadow-inner">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-green-900 tracking-tight leading-none mb-1">ملف المزارع</h2>
                <p className="text-sm text-green-700 font-medium">الإعدادات والإرشادات والنسخ</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="w-11 h-11 rounded-full bg-white border border-emerald-100 shadow-md shadow-green-900/10 flex items-center justify-center text-green-800 hover:bg-green-50 transition-all active:scale-95"
              title="إغلاق"
              aria-label="إغلاق ملف المزارع"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Tabs */}
        <div className="flex p-4 gap-2 bg-white/40 border-b border-white/40 shrink-0 overflow-x-auto hide-scrollbar">
          <button
            onClick={() => setActiveTab('instructions')}
            className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl font-black text-sm transition-all active:scale-95 ${
              activeTab === 'instructions' 
                ? 'bg-green-600 text-white shadow-md' 
                : 'bg-white/60 text-gray-600 hover:bg-white'
            }`}
          >
            إرشادات
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 min-w-[100px] py-3 px-4 rounded-xl font-black text-sm transition-all active:scale-95 ${
              activeTab === 'settings' 
                ? 'bg-green-600 text-white shadow-md' 
                : 'bg-white/60 text-gray-600 hover:bg-white'
            }`}
          >
            الإعدادات
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl font-black text-sm transition-all active:scale-95 ${
              activeTab === 'backup' 
                ? 'bg-indigo-600 text-white shadow-md' 
                : 'bg-white/60 text-gray-600 hover:bg-white'
            }`}
          >
            نسخ احتياطي
          </button>
        </div>

        {/* Content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 pb-safe hide-scrollbar">
          <div className="bg-white/75 backdrop-blur-xl rounded-[2rem] p-5 border border-white/60 shadow-xl shadow-green-900/10 min-h-full">
            {activeTab === 'settings' ? (
              <Settings />
            ) : activeTab === 'backup' ? (
              <Backup />
            ) : (
              <div className="space-y-6">
                {/* Guide Scope Toggle: Crops vs Livestock */}
                <div className="grid grid-cols-2 gap-2 border-b border-emerald-200 pb-3">
                  <button
                    onClick={() => setGuideScope('crops')}
                    className={`py-2.5 rounded-xl text-sm font-black transition-all ${
                      guideScope === 'crops'
                        ? 'bg-green-600 text-white shadow-sm'
                        : 'text-gray-600 hover:bg-emerald-50'
                    }`}
                  >
                    إرشادات المحاصيل
                  </button>
                  <button
                    onClick={() => setGuideScope('livestock')}
                    className={`py-2.5 rounded-xl text-sm font-black transition-all ${
                      guideScope === 'livestock'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-gray-600 hover:bg-rose-50'
                    }`}
                  >
                    إرشادات المواشي
                  </button>
                </div>

                {guideScope === 'crops' ? (
                  <>
                    {/* Crop Selector */}
                    <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
                      {Object.entries(cropDiseases).map(([key, data]) => (
                        <button
                          key={key}
                          onClick={() => {
                            setSelectedCrop(key);
                            setShowAdditionalDetails(false);
                          }}
                          className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-black transition-all active:scale-95 ${
                            selectedCrop === key
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'text-gray-600 border border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          {data.nameAr}
                        </button>
                      ))}
                    </div>

                    <div className="h-px bg-emerald-300 mx-2" />

                    {/* Diseases List */}
                    <div className="space-y-4">
                      <h3 className="font-black text-gray-800 flex items-center gap-2 text-lg">
                        <ShieldAlert className="w-6 h-6 text-amber-500" />
                        أشهر الأمراض والآفات ({cropDiseases[selectedCrop].nameAr})
                      </h3>
                      
                      <div className="divide-y divide-emerald-200/80">
                        {cropDiseases[selectedCrop].diseases.map((disease) => (
                          <div key={disease.id} className="py-5 first:pt-1">
                            <h4 className="font-black text-red-700 flex items-center gap-2 mb-3 text-xl">
                              <Bug className="w-6 h-6" />
                              {disease.nameAr}
                            </h4>
                            
                            <div className="space-y-3 text-sm sm:text-base">
                              <div className="border-r-4 border-r-amber-500 pr-3 py-1">
                                <p className="font-black text-amber-800 mb-0.5 flex items-center gap-1">
                                  <Leaf className="w-4 h-4" />
                                  الأعراض:
                                </p>
                                <p className="text-gray-800 leading-relaxed font-bold">{disease.symptoms}</p>
                              </div>
                              
                              <div className="border-r-4 border-r-blue-500 pr-3 py-1">
                                <p className="font-black text-blue-800 mb-0.5 flex items-center gap-1">
                                  <ShieldAlert className="w-4 h-4" />
                                  طريقة المكافحة:
                                </p>
                                <p className="text-gray-800 leading-relaxed font-bold">{disease.treatment}</p>
                              </div>
                              
                              <div className="border-r-4 border-r-purple-500 pr-3 py-1">
                                <p className="font-black text-purple-800 mb-0.5 flex items-center gap-1">
                                  <Droplets className="w-4 h-4" />
                                  أفضل المبيدات المرشحة:
                                </p>
                                <p className="text-purple-900 leading-relaxed font-black">{disease.pesticides}</p>
                              </div>

                              {disease.phi && (
                                <div className="border-r-4 border-r-red-500 pr-3 py-1">
                                  <p className="font-black text-red-800 mb-0.5 flex items-center gap-1">
                                    <Timer className="w-4 h-4" />
                                    فترة الأمان (PHI):
                                  </p>
                                  <p className="text-red-900 leading-relaxed text-sm font-black">
                                    {disease.phi}
                                    <span className="block mt-1 text-[11px] opacity-75 font-bold">
                                      * هي الفترة التي يجب أن تمر بين رش المبيد وحصاد المحصول تجنباً للتسمم.
                                    </span>
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="h-px bg-emerald-300 mx-2" />

                      {/* Additional Details Section */}
                      {cropDiseases[selectedCrop].additionalDetails && (
                        <div className="pt-2">
                          <button
                            onClick={() => setShowAdditionalDetails(!showAdditionalDetails)}
                            className="w-full flex items-center justify-between bg-emerald-600 text-white p-4 rounded-2xl shadow-md active:scale-95 transition-all"
                          >
                            <span className="font-black text-base flex items-center gap-2">
                              <Info className="w-5 h-5" />
                              تفاصيل إضافية عن المحصول
                            </span>
                            {showAdditionalDetails ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                          </button>

                          {showAdditionalDetails && (
                            <div className="mt-4 divide-y divide-emerald-100 animate-in slide-in-from-top-2 duration-300">
                              <div className="py-3">
                                <h4 className="font-black text-emerald-800 flex items-center gap-2 mb-1.5 text-base">
                                  <Calendar className="w-5 h-5 text-emerald-600" />
                                  ميعاد الزراعة المناسب
                                </h4>
                                <p className="text-sm sm:text-base text-gray-700 leading-relaxed font-bold">{cropDiseases[selectedCrop].additionalDetails.plantingTime}</p>
                              </div>

                              <div className="py-3">
                                <h4 className="font-black text-amber-800 flex items-center gap-2 mb-1.5 text-base">
                                  <Tractor className="w-5 h-5 text-amber-600" />
                                  تجهيز التربة
                                </h4>
                                <p className="text-sm sm:text-base text-gray-700 leading-relaxed font-bold">{cropDiseases[selectedCrop].additionalDetails.soilPrep}</p>
                              </div>

                              <div className="py-3">
                                <h4 className="font-black text-green-800 flex items-center gap-2 mb-1.5 text-base">
                                  <Sprout className="w-5 h-5 text-green-600" />
                                  طريقة الزراعة والتقاوي
                                </h4>
                                <p className="text-sm sm:text-base text-gray-700 leading-relaxed font-bold">{cropDiseases[selectedCrop].additionalDetails.plantingMethod}</p>
                              </div>

                              <div className="py-3">
                                <h4 className="font-black text-blue-800 flex items-center gap-2 mb-1.5 text-base">
                                  <Droplet className="w-5 h-5 text-blue-600" />
                                  نظام الري (غمر - أراضي طينية)
                                </h4>
                                <p className="text-sm sm:text-base text-gray-700 leading-relaxed font-bold">{cropDiseases[selectedCrop].additionalDetails.irrigation}</p>
                              </div>

                              <div className="py-3">
                                <h4 className="font-black text-purple-800 flex items-center gap-2 mb-1.5 text-base">
                                  <FlaskConical className="w-5 h-5 text-purple-600" />
                                  التسميد والبرنامج الغذائي
                                </h4>
                                <p className="text-sm sm:text-base text-gray-700 leading-relaxed font-bold">{cropDiseases[selectedCrop].additionalDetails.fertilization}</p>
                              </div>

                              <div className="py-3">
                                <h4 className="font-black text-orange-800 flex items-center gap-2 mb-1.5 text-base">
                                  <Scissors className="w-5 h-5 text-orange-600" />
                                  الحصاد
                                </h4>
                                <p className="text-sm sm:text-base text-gray-700 leading-relaxed font-bold">{cropDiseases[selectedCrop].additionalDetails.harvest}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-6">
                    {/* Vaccinations Schedule */}
                    <section className="space-y-3">
                      <h3 className="font-black text-gray-800 flex items-center gap-2 text-lg">
                        <Syringe className="w-5 h-5 text-indigo-600" />
                        جدول التحصينات الدورية المعتمد
                      </h3>
                      <div className="divide-y divide-emerald-100">
                        {LIVESTOCK_VACCINATIONS_GUIDE.map((item, idx) => (
                          <div key={idx} className="py-3 space-y-1">
                            <div className="flex justify-between items-center gap-2">
                              <h4 className="font-black text-sm text-gray-800">{item.titleAr}</h4>
                              <span className="text-[11px] font-black text-indigo-700 shrink-0">{item.intervalAr}</span>
                            </div>
                            <p className="text-xs text-gray-700 font-bold leading-relaxed">{item.notesAr}</p>
                          </div>
                        ))}
                      </div>
                    </section>

                    <div className="h-px bg-emerald-300 mx-2" />

                    {/* Breeding & Estrus Guide */}
                    <section className="space-y-3">
                      <h3 className="font-black text-gray-800 flex items-center gap-2 text-lg">
                        <HeartPulse className="w-5 h-5 text-rose-600" />
                        متوسطات التناسل والحمل والتجفيف
                      </h3>
                      <div className="divide-y divide-emerald-100">
                        {LIVESTOCK_BREEDING_GUIDE.map((b, idx) => (
                          <div key={idx} className="py-3 space-y-1">
                            <h4 className="font-black text-sm text-rose-800">{b.speciesAr}</h4>
                            <p className="text-xs text-gray-700 font-bold"><strong>دورة الشياع:</strong> {b.estrusCycle}</p>
                            <p className="text-xs text-gray-700 font-bold"><strong>مدة الحمل:</strong> {b.gestationAvg}</p>
                            <p className="text-xs text-gray-700 font-bold"><strong>التجفيف:</strong> {b.dryOffAvg}</p>
                          </div>
                        ))}
                      </div>
                    </section>

                    <div className="h-px bg-emerald-300 mx-2" />

                    {/* Common Diseases & Emergencies */}
                    <section className="space-y-3">
                      <h3 className="font-black text-gray-800 flex items-center gap-2 text-lg">
                        <ShieldAlert className="w-5 h-5 text-red-600" />
                        أهم المشاكل الصحية والتصرف السريع
                      </h3>
                      <div className="divide-y divide-emerald-200/80">
                        {LIVESTOCK_DISEASES_GUIDE.map(d => (
                          <div key={d.id} className="py-4 space-y-2">
                            <h4 className="font-black text-red-700 text-base">{d.nameAr}</h4>
                            <div className="border-r-4 border-r-amber-500 pr-3 py-0.5">
                              <p className="text-xs font-black text-amber-800">الأعراض:</p>
                              <p className="text-xs text-gray-800 font-bold leading-relaxed">{d.symptoms}</p>
                            </div>
                            <div className="border-r-4 border-r-blue-500 pr-3 py-0.5">
                              <p className="text-xs font-black text-blue-800">الوقاية والرعاية الأولية:</p>
                              <p className="text-xs text-gray-800 font-bold leading-relaxed">{d.preventionAndCare}</p>
                            </div>
                            <div className="border-r-4 border-r-red-500 pr-3 py-0.5">
                              <p className="text-xs font-black text-red-800">التدخل البيطري:</p>
                              <p className="text-xs text-red-900 font-bold leading-relaxed">{d.vetUrgency}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <div className="h-px bg-emerald-300 mx-2" />

                    {/* Balanced Feeding Rules */}
                    <section className="space-y-2">
                      <h3 className="font-black text-gray-800 flex items-center gap-2 text-lg">
                        <Utensils className="w-5 h-5 text-green-600" />
                        قواعد التغذية المتوازنة
                      </h3>
                      <ul className="space-y-2 text-xs text-gray-700 font-bold leading-relaxed list-disc list-inside">
                        {LIVESTOCK_FEEDING_RULES.map((rule, idx) => (
                          <li key={idx}>{rule}</li>
                        ))}
                      </ul>
                    </section>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
