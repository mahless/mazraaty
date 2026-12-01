import React, { useState, useMemo } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { useBackHandler } from '../context/BackNavigationContext';
import { Beef, Plus, Minus, CheckCircle2, Utensils, Trash2, Milk, Scale, Syringe, HeartPulse, AlertTriangle, Calendar } from 'lucide-react';
import { LivestockType, LivestockPurpose } from '../types';
import { addDays, differenceInDays, format, parseISO, startOfDay } from 'date-fns';
import { ar } from 'date-fns/locale';

export const Livestock = () => {
  const { 
    state, 
    calculateFeedPurchasesNeeded, 
    updateLivestockCount, 
    calculateDynamicFeed, 
    consumeDailyFeed,
    addLivestock,
    deleteLivestock,
    toggleFeedingLog,
    startVetProgram,
    recordMilkLog,
    addBreedingRecord,
    markBreedingCalved,
    deleteBreedingRecord
  } = useFarmContext();
  
  const [forecastDays, setForecastDays] = useState(30);
  const [consumedToday, setConsumedToday] = useState(false);
  const [feedError, setFeedError] = useState(false);
  const [vetAdded, setVetAdded] = useState(false);
  const [animalAddedMsg, setAnimalAddedMsg] = useState(false);
  const [animalFormError, setAnimalFormError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedPurpose, setFeedPurpose] = useState<LivestockPurpose | 'all'>('all');
  const [feedCategory, setFeedCategory] = useState<'cattle' | 'small' | 'all'>('all');
  const [mealTimeSlot, setMealTimeSlot] = useState<'morning' | 'evening'>('morning');
  
  const [newAnimal, setNewAnimal] = useState<{
    type: LivestockType;
    purpose: LivestockPurpose;
    nameAr: string;
    count: number;
    weight: number;
  }>({
    type: 'buffalo',
    purpose: 'milking',
    nameAr: '',
    count: 1,
    weight: 500
  });

  const [activeFeeds, setActiveFeeds] = useState({
    alfalfa: true,
    silage: true,
    concentrate: true,
    straw: true
  });

  const today = format(new Date(), 'yyyy-MM-dd');
  const todayMilkLog = (state.milkLogs || []).find(m => m.date === today);

  const [milkMorning, setMilkMorning] = useState<string>(todayMilkLog ? String(todayMilkLog.morningLiters) : '');
  const [milkEvening, setMilkEvening] = useState<string>(todayMilkLog ? String(todayMilkLog.eveningLiters) : '');
  const [milkPrice, setMilkPrice] = useState<string>(String(todayMilkLog?.pricePerLiter || state.defaultMilkPrice || 28));
  const [recordMilkFinance, setRecordMilkFinance] = useState<boolean>(true);
  const [milkSavedMsg, setMilkSavedMsg] = useState<boolean>(false);

  const [showBreedingForm, setShowBreedingForm] = useState<boolean>(false);
  const [breedingForm, setBreedingForm] = useState<{
    nameAr: string;
    species: LivestockType;
    inseminationDate: string;
    notes: string;
  }>({
    nameAr: '',
    species: 'buffalo',
    inseminationDate: today,
    notes: ''
  });

  useBackHandler(showAddForm, () => setShowAddForm(false));
  useBackHandler(showBreedingForm, () => setShowBreedingForm(false));

  const deficit = calculateFeedPurchasesNeeded(forecastDays);
  const feedAmounts = calculateDynamicFeed(activeFeeds, feedPurpose, feedCategory);
  const milkingFeedAmounts = calculateDynamicFeed(activeFeeds, 'milking', 'all');

  const feedPrices = state.feedPrices || { i1: 1.2, i2: 1.8, i3: 16, i4: 3.5 };
  const dailyMilkingFeedCost =
    milkingFeedAmounts.alfalfa * (feedPrices.i1 ?? 1.2) +
    milkingFeedAmounts.silage * (feedPrices.i2 ?? 1.8) +
    milkingFeedAmounts.concentrate * (feedPrices.i3 ?? 16) +
    milkingFeedAmounts.straw * (feedPrices.i4 ?? 3.5);

  const currentMilkTotal = (parseFloat(milkMorning) || 0) + (parseFloat(milkEvening) || 0);
  const currentMilkRevenue = currentMilkTotal * (parseFloat(milkPrice) || 0);
  const milkingNetProfit = currentMilkRevenue - dailyMilkingFeedCost;

  const milkDropAlert = useMemo(() => {
    const logs = [...(state.milkLogs || [])].sort((a, b) => b.date.localeCompare(a.date));
    if (logs.length < 2) return null;
    const latest = logs[0];
    const latestTotal = latest.morningLiters + latest.eveningLiters;
    const prevLogs = logs.slice(1, 8);
    const avgPrev = prevLogs.reduce((sum, l) => sum + l.morningLiters + l.eveningLiters, 0) / prevLogs.length;
    if (avgPrev > 0 && latestTotal < avgPrev * 0.8) {
      const dropPct = Math.round(((avgPrev - latestTotal) / avgPrev) * 100);
      return { dropPct, avgPrev: avgPrev.toFixed(1), latestTotal: latestTotal.toFixed(1) };
    }
    return null;
  }, [state.milkLogs]);

  const previewBreedingDates = useMemo(() => {
    const gestationDays = breedingForm.species === 'buffalo' ? 310 : breedingForm.species === 'cow' ? 283 : 150;
    const dryBefore = breedingForm.species === 'buffalo' || breedingForm.species === 'cow' ? 60 : 45;
    const [y, m, d] = (breedingForm.inseminationDate || today).split('-').map(Number);
    const base = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
    const calving = addDays(base, gestationDays);
    const dryOff = addDays(calving, -dryBefore);
    return {
      calving: format(calving, 'dd MMM yyyy', { locale: ar }),
      dryOff: format(dryOff, 'dd MMM yyyy', { locale: ar })
    };
  }, [breedingForm.inseminationDate, breedingForm.species, today]);

  const handleSaveMilk = () => {
    const m = parseFloat(milkMorning) || 0;
    const e = parseFloat(milkEvening) || 0;
    const p = parseFloat(milkPrice) || 0;
    if (m + e <= 0) return;
    recordMilkLog(today, m, e, p > 0 ? p : undefined, recordMilkFinance);
    setMilkSavedMsg(true);
    setTimeout(() => setMilkSavedMsg(false), 3000);
  };

  const handleAddBreeding = () => {
    if (!breedingForm.nameAr.trim()) return;
    addBreedingRecord(breedingForm.nameAr, breedingForm.species, breedingForm.inseminationDate, breedingForm.notes);
    setShowBreedingForm(false);
    setBreedingForm({ nameAr: '', species: 'buffalo', inseminationDate: today, notes: '' });
  };

  const morningFed = state.feedingLogs?.some(l => l.date === today && l.timeSlot === 'morning' && l.animalCategory === feedCategory) || false;
  const eveningFed = state.feedingLogs?.some(l => l.date === today && l.timeSlot === 'evening' && l.animalCategory === feedCategory) || false;

  const handleConsume = () => {
    const success = consumeDailyFeed(feedAmounts, { category: feedCategory, purpose: feedPurpose, timeSlot: mealTimeSlot });
    
    if (success) {
      // Toggle log if not already marked
      const isAlreadyFed = mealTimeSlot === 'morning' ? morningFed : eveningFed;
      if (!isAlreadyFed) {
        toggleFeedingLog(feedCategory as any, mealTimeSlot);
      }

      setConsumedToday(true);
      setTimeout(() => setConsumedToday(false), 3000);
      setFeedError(false);
    } else {
      setFeedError(true);
      setTimeout(() => setFeedError(false), 5000);
    }
  };

  const defaultWeights: Record<LivestockType, number> = {
    buffalo: 500,
    cow: 450,
    sheep: 50,
    goat: 40
  };

  const getDefaultAnimalName = (type: LivestockType, purpose: LivestockPurpose) => {
    const typeLabels: Record<LivestockType, string> = {
      buffalo: 'جاموس',
      cow: 'أبقار',
      sheep: 'أغنام',
      goat: 'ماعز'
    };
    const purposeLabels: Record<LivestockPurpose, string> = {
      milking: 'حلاب',
      fattening: 'تسمين'
    };
    return `${typeLabels[type]} ${purposeLabels[purpose]}`;
  };

  const handleAddAnimal = () => {
    if (newAnimal.count <= 0 || newAnimal.weight <= 0) {
      setAnimalFormError('يرجى إدخال عدد ووزن صحيحين أكبر من صفر.');
      return;
    }
    const finalName = newAnimal.nameAr.trim() || getDefaultAnimalName(newAnimal.type, newAnimal.purpose);
    addLivestock(newAnimal.type, newAnimal.purpose, finalName, newAnimal.count, newAnimal.weight);
    setAnimalFormError(null);
    setShowAddForm(false);
    setNewAnimal({ type: 'buffalo', purpose: 'milking', nameAr: '', count: 1, weight: 500 });
    setAnimalAddedMsg(true);
    setTimeout(() => setAnimalAddedMsg(false), 3000);
  };

  const milkingAnimals = state.livestock.filter(l => l.purpose === 'milking');
  const fatteningAnimals = state.livestock.filter(l => l.purpose === 'fattening');

  return (
    <div className="space-y-8">
      {/* Feed Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <h3 className="text-xl font-black text-gray-800 flex items-center shrink-0">
            <Utensils className="w-6 h-6 ml-2 text-green-600" />
            التغذية الذكية
          </h3>
          <div className="flex gap-2 w-full sm:w-auto">
            <select 
              value={feedCategory}
              onChange={(e) => setFeedCategory(e.target.value as any)}
              className="flex-1 sm:flex-none text-[10px] font-bold p-1.5 bg-gray-50 border border-green-200 rounded-lg text-green-800 outline-none"
            >
              <option value="all">الكل</option>
              <option value="cattle">المواشي</option>
              <option value="small">الأغنام</option>
            </select>
            <select 
              value={feedPurpose}
              onChange={(e) => setFeedPurpose(e.target.value as any)}
              className="flex-1 sm:flex-none text-[10px] font-bold p-1.5 bg-gray-50 border border-green-200 rounded-lg text-green-800 outline-none"
            >
              <option value="all">كامل الغرض</option>
              <option value="milking">حلاب</option>
              <option value="fattening">تسمين</option>
            </select>
          </div>
        </div>

        {/* Feeding Tracker - Morning/Evening */}
        <div className="space-y-1.5 mb-2 px-1">
          <label className="text-[10px] text-gray-500 mr-2 font-black">سجل الوجبة:</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setMealTimeSlot('morning')}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl text-[10px] font-black transition-all ${
                mealTimeSlot === 'morning' 
                  ? 'bg-amber-50 text-amber-800 border-2 border-amber-400 shadow-sm' 
                  : 'bg-gray-50 text-gray-400 border border-gray-100'
              }`}
            >
              {morningFed && <CheckCircle2 className="w-4 h-4 text-green-600" />}
              وجبة الصباح
            </button>
            <button
              onClick={() => setMealTimeSlot('evening')}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl text-[10px] font-black transition-all ${
                mealTimeSlot === 'evening' 
                  ? 'bg-amber-50 text-amber-800 border-2 border-amber-400 shadow-sm' 
                  : 'bg-gray-50 text-gray-400 border border-gray-100'
              }`}
            >
              {eveningFed && <CheckCircle2 className="w-4 h-4 text-green-600" />}
              وجبة المساء
            </button>
          </div>
        </div>

        <div className="divide-y divide-emerald-100">
          {/* Alfalfa */}
          <div className="flex items-center justify-between py-3 px-1">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveFeeds(prev => ({ ...prev, alfalfa: !prev.alfalfa }))}
                className={`w-11 h-6 rounded-full transition-colors flex items-center px-1 ${activeFeeds.alfalfa ? 'bg-green-500 justify-end' : 'bg-gray-300 justify-start'}`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
              <span className={`font-black text-sm ${activeFeeds.alfalfa ? 'text-gray-800' : 'text-gray-400 line-through'}`}>برسيم أخضر</span>
            </div>
            <span className={`font-black text-base ${activeFeeds.alfalfa ? 'text-green-700' : 'text-gray-400'}`}>
              {feedAmounts.alfalfa.toFixed(1)} كجم
            </span>
          </div>

          {/* Silage */}
          <div className="flex items-center justify-between py-3 px-1">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveFeeds(prev => ({ ...prev, silage: !prev.silage }))}
                className={`w-11 h-6 rounded-full transition-colors flex items-center px-1 ${activeFeeds.silage ? 'bg-amber-500 justify-end' : 'bg-gray-300 justify-start'}`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
              <span className={`font-black text-sm ${activeFeeds.silage ? 'text-gray-800' : 'text-gray-400 line-through'}`}>سيلاج ذرة</span>
            </div>
            <span className={`font-black text-base ${activeFeeds.silage ? 'text-amber-700' : 'text-gray-400'}`}>
              {feedAmounts.silage.toFixed(1)} كجم
            </span>
          </div>

          {/* Concentrate */}
          <div className="flex items-center justify-between py-3 px-1">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveFeeds(prev => ({ ...prev, concentrate: !prev.concentrate }))}
                className={`w-11 h-6 rounded-full transition-colors flex items-center px-1 ${activeFeeds.concentrate ? 'bg-blue-500 justify-end' : 'bg-gray-300 justify-start'}`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
              <span className={`font-black text-sm ${activeFeeds.concentrate ? 'text-gray-800' : 'text-gray-400 line-through'}`}>علف مركز</span>
            </div>
            <span className={`font-black text-base ${activeFeeds.concentrate ? 'text-blue-700' : 'text-gray-400'}`}>
              {feedAmounts.concentrate.toFixed(1)} كجم
            </span>
          </div>

          {/* Straw */}
          <div className="flex items-center justify-between py-3 px-1">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveFeeds(prev => ({ ...prev, straw: !prev.straw }))}
                className={`w-11 h-6 rounded-full transition-colors flex items-center px-1 ${activeFeeds.straw ? 'bg-orange-500 justify-end' : 'bg-gray-300 justify-start'}`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
              <span className={`font-black text-sm ${activeFeeds.straw ? 'text-gray-800' : 'text-gray-400 line-through'}`}>تبن قمح</span>
            </div>
            <span className={`font-black text-base ${activeFeeds.straw ? 'text-orange-700' : 'text-gray-400'}`}>
              {feedAmounts.straw.toFixed(1)} كجم
            </span>
          </div>
        </div>

        <button
          onClick={handleConsume}
          disabled={consumedToday || Object.values(activeFeeds).every(v => !v)}
          className={`w-full flex items-center justify-center gap-2 px-4 py-4 rounded-2xl text-base font-black transition-all active:scale-95 shadow-sm ${
            consumedToday 
              ? 'bg-green-50 text-green-600 border border-green-100' 
              : Object.values(activeFeeds).every(v => !v)
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                : 'bg-green-600 text-white shadow-lg shadow-green-600/20 hover:bg-green-700'
          }`}
        >
          {consumedToday ? (
            <>
              <CheckCircle2 className="w-5 h-5" />
              تم الحفظ وخصم الكميات
            </>
          ) : (
            'اعتماد وخصم كمية اليوم'
          )}
        </button>

        {feedError && (
          <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-black text-center animate-in fade-in slide-in-from-bottom-2">
            تم إيقاف الخصم! لا توجد كمية كافية في المخزن من بعض الأعلاف المحددة.
          </div>
        )}
      </section>
      
      <div className="h-px bg-emerald-300 mx-2" />

      {/* Daily Milk Production & Feed Cost Section */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xl font-black text-gray-800 flex items-center">
            <Milk className="w-6 h-6 ml-2 text-blue-600" />
            إنتاج اللبن اليومي والعائد
          </h3>
          <span className="text-[11px] font-black text-blue-700">
            الإجمالي: {currentMilkTotal.toFixed(1)} لتر
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-black text-gray-600 mb-1 mr-1">صباحاً (لتر)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={milkMorning}
              onChange={(e) => setMilkMorning(e.target.value)}
              placeholder="0"
              className="w-full p-2.5 bg-white rounded-xl text-sm font-black text-gray-800 text-center"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-gray-600 mb-1 mr-1">مساءً (لتر)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={milkEvening}
              onChange={(e) => setMilkEvening(e.target.value)}
              placeholder="0"
              className="w-full p-2.5 bg-white rounded-xl text-sm font-black text-gray-800 text-center"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-gray-600 mb-1 mr-1">سعر اللتر (ج.م)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={milkPrice}
              onChange={(e) => setMilkPrice(e.target.value)}
              placeholder="28"
              className="w-full p-2.5 bg-white rounded-xl text-sm font-black text-blue-800 text-center"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-gray-700 px-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={recordMilkFinance}
            onChange={(e) => setRecordMilkFinance(e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          تسجيل قيمة اللبن تلقائياً في «المالية» كمبيعات ألبان
        </label>

        <button
          onClick={handleSaveMilk}
          disabled={currentMilkTotal <= 0}
          className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-sm hover:bg-blue-700 transition shadow-md shadow-blue-600/20 active:scale-95 disabled:opacity-50"
        >
          حفظ إنتاج اللبن لليوم
        </button>

        {milkSavedMsg && (
          <p className="text-center text-xs font-black text-green-700">تم حفظ إنتاج اللبن اليومي بنجاح!</p>
        )}

        {/* Daily Milk Revenue vs Milking Feed Cost */}
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-emerald-100 border-y border-emerald-100 py-2.5 text-center">
          <div>
            <p className="text-[10px] font-bold text-gray-500">عائد اللبن اليومي</p>
            <p className="text-sm font-black text-blue-800">{Math.round(currentMilkRevenue).toLocaleString()} ج.م</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-500">تكلفة علف الحلاب</p>
            <p className="text-sm font-black text-amber-700">{Math.round(dailyMilkingFeedCost).toLocaleString()} ج.م</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-500">صافي العائد</p>
            <p className={`text-sm font-black ${milkingNetProfit >= 0 ? 'text-green-700' : 'text-red-600'}`}>
              {milkingNetProfit >= 0 ? '+' : ''}{Math.round(milkingNetProfit).toLocaleString()} ج.م
            </p>
          </div>
        </div>

        {milkDropAlert && (
          <div className="border-r-4 border-r-red-500 pr-3 py-1 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs font-bold text-red-800 leading-relaxed">
              تنبيه: انخفض إنتاج اللبن ({milkDropAlert.latestTotal} لتر) بنسبة {milkDropAlert.dropPct}% عن متوسط الأيام السابقة ({milkDropAlert.avgPrev} لتر). راجع العليقة أو الحالة الصحية للحلاب.
            </p>
          </div>
        )}

        {(state.milkLogs || []).length > 0 && (
          <div className="divide-y divide-emerald-100">
            {(state.milkLogs || []).slice(0, 5).map(log => {
              const total = log.morningLiters + log.eveningLiters;
              return (
                <div key={log.id} className="flex justify-between items-center py-2 px-1 text-xs">
                  <span className="font-bold text-gray-600">
                    {format(parseISO(log.date), 'dd MMM yyyy', { locale: ar })}
                  </span>
                  <span className="text-gray-500 font-bold">
                    ص: {log.morningLiters} • م: {log.eveningLiters}
                  </span>
                  <span className="font-black text-blue-800">{total.toFixed(1)} لتر</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="h-px bg-emerald-300 mx-2" />

      <section className="space-y-4 pt-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xl font-black text-gray-800 flex items-center">
            <Beef className="w-6 h-6 ml-2 text-rose-600" />
            إدارة القطيع
          </h3>
          <div className="flex gap-2">
            <button 
              onClick={() => {
                startVetProgram('all');
                setVetAdded(true);
                setTimeout(() => setVetAdded(false), 3000);
              }}
              className="p-2.5 bg-indigo-50 text-indigo-600 rounded-full shadow-sm border border-indigo-100 active:scale-95 transition-all hover:bg-indigo-100"
              title="تفعيل برنامج التحصينات البيطرية"
            >
              <Syringe className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="p-2.5 bg-rose-500 text-white rounded-full shadow-lg active:scale-95 transition-all"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>
        </div>

        {vetAdded && (
          <div className="p-3 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-sm font-black text-center animate-in fade-in zoom-in-95">
            تم إضافة جدول التحصينات للقطيع في قسم المهام!
          </div>
        )}

        {animalAddedMsg && (
          <div className="p-3 bg-green-50 text-green-700 border border-green-200 rounded-xl text-sm font-black text-center animate-in fade-in zoom-in-95">
            تمت إضافة الحيوانات إلى القطيع بنجاح!
          </div>
        )}

        {showAddForm && (
          <div className="py-4 border-y border-emerald-200 space-y-4 animate-in slide-in-from-top duration-300">
            <h4 className="font-black text-gray-800 text-base">إضافة حيوانات جديدة</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 mr-2 font-bold">النوع</label>
                <select 
                  className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm font-bold"
                  value={newAnimal.type}
                  onChange={e => {
                    const nextType = e.target.value as LivestockType;
                    setNewAnimal({ ...newAnimal, type: nextType, weight: defaultWeights[nextType] });
                  }}
                >
                  <option value="buffalo">جاموس</option>
                  <option value="cow">بقر</option>
                  <option value="sheep">أغنام</option>
                  <option value="goat">ماعز</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 mr-2 font-bold">التصنيف</label>
                <select 
                  className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm font-bold"
                  value={newAnimal.purpose}
                  onChange={e => setNewAnimal({...newAnimal, purpose: e.target.value as LivestockPurpose})}
                >
                  <option value="milking">حلاب</option>
                  <option value="fattening">تسمين</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-gray-500 mr-2 font-bold">الاسم التعريفي (اختياري)</label>
              <input 
                type="text"
                placeholder={`مثال: ${getDefaultAnimalName(newAnimal.type, newAnimal.purpose)}`}
                className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm font-bold"
                value={newAnimal.nameAr}
                onChange={e => setNewAnimal({...newAnimal, nameAr: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 mr-2 font-bold">العدد</label>
                <input 
                  type="number"
                  min="1"
                  className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm font-bold"
                  value={newAnimal.count}
                  onChange={e => {
                    setAnimalFormError(null);
                    setNewAnimal({...newAnimal, count: parseInt(e.target.value) || 0});
                  }}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 mr-2 font-bold">الوزن (كجم)</label>
                <input 
                  type="number"
                  min="1"
                  className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm font-bold"
                  value={newAnimal.weight}
                  onChange={e => {
                    setAnimalFormError(null);
                    setNewAnimal({...newAnimal, weight: parseInt(e.target.value) || 0});
                  }}
                />
              </div>
            </div>
            {animalFormError && (
              <p className="text-xs font-black text-red-600 text-center">{animalFormError}</p>
            )}
            <button 
              type="button"
              onClick={handleAddAnimal}
              className="w-full py-3.5 bg-rose-600 text-white rounded-xl font-black text-sm shadow-md hover:bg-rose-700 transition active:scale-95"
            >
              إضافة للقطيع
            </button>
          </div>
        )}
        
        <div className="space-y-8">
          {state.livestock.length === 0 && (
            <p className="text-center text-gray-400 text-sm py-4 font-bold italic">
              لا توجد مواشي مسجلة حالياً — اضغط على زر (+) بالأعلى لإضافة حيواناتك.
            </p>
          )}

          {/* Milking Section */}
          {milkingAnimals.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-1 border-r-4 border-blue-400 pr-2">
                <Milk className="w-5 h-5 text-blue-500" />
                <h4 className="text-sm font-black text-gray-700">قسم الحلاب</h4>
              </div>
              <div className="grid gap-4">
                {milkingAnimals.map(animal => (
                  <AnimalCard key={animal.id} animal={animal} updateLivestockCount={updateLivestockCount} deleteLivestock={deleteLivestock} />
                ))}
              </div>
            </div>
          )}

          {/* Fattening Section */}
          {fatteningAnimals.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-1 border-r-4 border-orange-400 pr-2">
                <Scale className="w-5 h-5 text-orange-500" />
                <h4 className="text-sm font-black text-gray-700">قسم التسمين</h4>
              </div>
              <div className="grid gap-4">
                {fatteningAnimals.map(animal => (
                  <AnimalCard key={animal.id} animal={animal} updateLivestockCount={updateLivestockCount} deleteLivestock={deleteLivestock} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      
      <div className="h-px bg-emerald-300 mx-2" />
      
      <section className="pt-4">
        <div className="flex items-center justify-between mb-2 px-1">
          <label className="block text-sm font-black text-gray-700">حساب العجز لفترة</label>
          <span className="font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-xl text-xs">{forecastDays} يوم</span>
        </div>
        <input 
          type="range" 
          min="7" 
          max="90" 
          value={forecastDays} 
          onChange={(e) => setForecastDays(parseInt(e.target.value))}
          className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-500 transition-all mb-4"
        />
        <div className="flex justify-between items-center py-2 px-1">
          <span className="text-xs font-black text-gray-600">العجز المتوقع (مادة جافة):</span>
          <span className="text-2xl font-black text-red-500">{parseFloat(deficit.toFixed(1))} <span className="text-sm font-normal">كجم</span></span>
        </div>
      </section>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Breeding, Pregnancy, Dry-Off & Calving Tracker */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xl font-black text-gray-800 flex items-center">
            <HeartPulse className="w-6 h-6 ml-2 text-rose-600" />
            التلقيح والعشار والولادات
          </h3>
          <button
            onClick={() => setShowBreedingForm(!showBreedingForm)}
            className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-black hover:bg-rose-700 transition active:scale-95 flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            تسجيل تلقيح
          </button>
        </div>

        {showBreedingForm && (
          <div className="py-4 border-y border-emerald-200 space-y-3 animate-in slide-in-from-top duration-300">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 mr-1 font-bold mb-1">اسم / رقم الحيوان</label>
                <input
                  type="text"
                  placeholder="مثال: الجاموسة أمورة"
                  value={breedingForm.nameAr}
                  onChange={(e) => setBreedingForm({ ...breedingForm, nameAr: e.target.value })}
                  className="w-full p-2.5 bg-white rounded-xl text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 mr-1 font-bold mb-1">النوع</label>
                <select
                  value={breedingForm.species}
                  onChange={(e) => setBreedingForm({ ...breedingForm, species: e.target.value as LivestockType })}
                  className="w-full p-2.5 bg-white rounded-xl text-sm font-bold"
                >
                  <option value="buffalo">جاموس (310 يوم)</option>
                  <option value="cow">بقر (283 يوم)</option>
                  <option value="sheep">أغنام (150 يوم)</option>
                  <option value="goat">ماعز (150 يوم)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 mr-1 font-bold mb-1">تاريخ التلقيح</label>
                <input
                  type="date"
                  max={today}
                  value={breedingForm.inseminationDate}
                  onChange={(e) => setBreedingForm({ ...breedingForm, inseminationDate: e.target.value || today })}
                  className="w-full p-2.5 bg-white rounded-xl text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 mr-1 font-bold mb-1">ملاحظات (اختياري)</label>
                <input
                  type="text"
                  placeholder="تلقيح صناعي / طلوقة..."
                  value={breedingForm.notes}
                  onChange={(e) => setBreedingForm({ ...breedingForm, notes: e.target.value })}
                  className="w-full p-2.5 bg-white rounded-xl text-sm font-bold"
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-[11px] font-bold text-emerald-800 px-1">
              <span>موعد التجفيف: {previewBreedingDates.dryOff}</span>
              <span>الولادة المتوقعة: {previewBreedingDates.calving}</span>
            </div>

            <button
              onClick={handleAddBreeding}
              disabled={!breedingForm.nameAr.trim()}
              className="w-full py-3 bg-rose-600 text-white rounded-xl font-black text-sm hover:bg-rose-700 transition active:scale-95 disabled:opacity-50"
            >
              حفظ وإضافة التنبيهات للمهام
            </button>
          </div>
        )}

        {(state.breedingRecords || []).length === 0 ? (
          <p className="text-center text-gray-400 text-xs py-4 font-bold italic">
            لا توجد سجلات تلقيح أو عشار مسجلة حالياً.
          </p>
        ) : (
          <div className="divide-y divide-emerald-100">
            {(state.breedingRecords || []).map(rec => {
              const todayStart = startOfDay(new Date());
              const calvingDateObj = parseISO(rec.expectedCalvingDate);
              const dryOffDateObj = parseISO(rec.dryOffDate);
              const daysToCalving = differenceInDays(calvingDateObj, todayStart);
              const daysToDryOff = differenceInDays(dryOffDateObj, todayStart);
              const speciesLabel = rec.species === 'buffalo' ? 'جاموس' : rec.species === 'cow' ? 'بقر' : rec.species === 'sheep' ? 'أغنام' : 'ماعز';

              return (
                <div key={rec.id} className="py-3.5 px-1 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-black text-gray-800 text-base flex items-center gap-2">
                        {rec.nameAr}
                        <span className="text-[10px] font-bold text-gray-500">({speciesLabel})</span>
                      </h4>
                      <p className="text-[11px] text-gray-500 font-bold flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        تلقيح: {format(parseISO(rec.inseminationDate), 'dd MMM yyyy', { locale: ar })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {rec.status === 'pregnant' ? (
                        <button
                          onClick={() => markBreedingCalved(rec.id)}
                          className="px-2.5 py-1 bg-green-600 text-white rounded-lg text-[10px] font-black hover:bg-green-700 transition"
                        >
                          تمت الولادة
                        </button>
                      ) : (
                        <span className="text-[11px] font-black text-green-700">تمت الولادة ✓</span>
                      )}
                      <button
                        onClick={() => deleteBreedingRecord(rec.id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {rec.status === 'pregnant' && (
                    <div className="flex flex-wrap justify-between items-center text-[11px] font-bold gap-2">
                      <span className={daysToDryOff <= 7 ? 'text-amber-700 font-black' : 'text-gray-600'}>
                        التجفيف: {format(dryOffDateObj, 'dd MMM yyyy', { locale: ar })}
                        {daysToDryOff > 0 ? ` (باقي ${daysToDryOff} يوم)` : ' (مستحق)'}
                      </span>
                      <span className={daysToCalving <= 14 ? 'text-rose-700 font-black' : 'text-indigo-700'}>
                        الولادة: {format(calvingDateObj, 'dd MMM yyyy', { locale: ar })}
                        {daysToCalving >= 0 ? ` (باقي ${daysToCalving} يوم)` : ' (متأخر)'}
                      </span>
                    </div>
                  )}
                  {rec.notes && <p className="text-[10px] text-gray-500 italic">{rec.notes}</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

interface AnimalCardProps {
  animal: any;
  updateLivestockCount: (id: string, count: number) => void;
  deleteLivestock: (id: string) => void;
}

const AnimalCard: React.FC<AnimalCardProps> = ({ animal, updateLivestockCount, deleteLivestock }) => (
  <div className="flex flex-col py-3 border-b border-emerald-100 last:border-0">
    <div className="flex justify-between items-start mb-2">
      <div className="flex items-center gap-2.5">
        <span className={`w-2.5 h-8 rounded-full ${animal.purpose === 'milking' ? 'bg-blue-400' : 'bg-orange-400'}`} />
        <div>
          <h4 className="font-black text-gray-800 text-base">{animal.nameAr}</h4>
          <p className="text-xs text-gray-600 font-bold">متوسط الوزن: {animal.averageWeightKg} كجم</p>
        </div>
      </div>
      <button 
        onClick={() => deleteLivestock(animal.id)}
        className="p-1 px-2 text-gray-400 hover:text-red-500 transition-colors"
      >
        <Trash2 className="w-5 h-5" />
      </button>
    </div>
    
    <div className="flex items-center justify-between pt-2">
      <div className="text-xs text-gray-500 font-black">
        الاستهلاك: {(animal.count * animal.averageWeightKg * animal.dailyDryMatterPercent).toFixed(1)} كجم/يوم
      </div>
      <div className="flex items-center gap-3">
        <button 
          onClick={() => updateLivestockCount(animal.id, animal.count + 1)}
          className="p-1.5 bg-white rounded-lg shadow-sm text-green-600 hover:bg-green-50 transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
        </button>
        <span className="font-black w-8 text-center text-gray-800 text-base">{animal.count}</span>
        <button 
          onClick={() => updateLivestockCount(animal.id, animal.count - 1)}
          className="p-1.5 bg-white rounded-lg shadow-sm text-red-600 hover:bg-red-50 transition active:scale-95"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
);
