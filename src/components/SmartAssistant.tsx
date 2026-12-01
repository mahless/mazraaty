import React from 'react';
import { useFarmContext } from '../context/FarmContext';
import { TrendingUp, Clock, AlertTriangle, CheckCircle, Info, Sprout, Wheat, FlaskConical } from 'lucide-react';

export const SmartAssistant = () => {
  const { state, calculateDynamicFeed } = useFarmContext();

  // --- 1. Yield Predictions ---
  // Constants: Expected yield per Qirat (قيراط) in Kg (Monufia/Delta midpoint averages)
  const YIELD_PER_QIRAT: Record<string, { yield: number, unitInfo: string, color: string, colorClass: string, bgClass: string, Icon: any }> = {
    alfalfa: { yield: 1350, unitInfo: 'طوال الموسم (متوسط 32.5 طن/فدان)', color: 'green', colorClass: 'text-green-700', bgClass: 'border-green-50 text-green-500', Icon: Sprout },
    corn: { yield: 140, unitInfo: 'عند الحصاد (متوسط 24 إردب/فدان)', color: 'amber', colorClass: 'text-amber-700', bgClass: 'border-amber-50 text-amber-500', Icon: Wheat },
    wheat: { yield: 125, unitInfo: 'عند الحصاد (متوسط 20 إردب/فدان)', color: 'orange', colorClass: 'text-orange-700', bgClass: 'border-orange-50 text-orange-500', Icon: Wheat },
    beans: { yield: 56, unitInfo: 'بذور جافة (متوسط 1.35 طن/فدان)', color: 'teal', colorClass: 'text-teal-700', bgClass: 'border-teal-50 text-teal-500', Icon: Sprout },
    potato: { yield: 585, unitInfo: 'عند الحصاد (متوسط 14 طن/فدان)', color: 'yellow', colorClass: 'text-yellow-700', bgClass: 'border-yellow-50 text-yellow-500', Icon: Sprout }
  };

  type YieldData = { nameAr: string, totalArea: number, expectedYield: number, type: string };

  const plantedCropYields = state.plantedCrops.reduce((acc, crop) => {
    if (!acc[crop.cropType]) {
      const bp = state.cropBestPractices.find(b => b.cropType === crop.cropType);
      acc[crop.cropType] = {
        nameAr: bp?.nameAr || 'محصول',
        totalArea: 0,
        expectedYield: 0,
        type: crop.cropType
      };
    }
    acc[crop.cropType].totalArea += crop.area;
    const rate = YIELD_PER_QIRAT[crop.cropType]?.yield || 0;
    acc[crop.cropType].expectedYield += crop.area * rate;
    return acc;
  }, {} as Record<string, YieldData>);

  const activeYieldsList = (Object.values(plantedCropYields) as YieldData[]).filter(y => y.expectedYield > 0);

  // Still needed for inventory checks (corn silage yields average ~940 kg/qirat = 22.5 tons/feddan)
  const expectedAlfalfa = plantedCropYields['alfalfa']?.expectedYield || 0;
  const expectedSilage = (plantedCropYields['corn']?.totalArea || 0) * 940;

  // --- 2. Daily Consumption ---
  let totalAnimals = 0;
  state.livestock.forEach(animal => totalAnimals += animal.count);
  
  const { alfalfa: dailyAlfalfa, silage: dailySilage, concentrate: dailyConcentrate, straw: dailyStraw } = calculateDynamicFeed();

  // --- 3. Inventory Status ---
  const getInventory = (id: string) => state.inventory.find(i => i.id === id)?.quantity || 0;
  const alfalfaQty = getInventory('i1');
  const silageQty = getInventory('i2');
  const concentrateQty = getInventory('i3');
  const strawQty = getInventory('i4');

  const daysAlfalfa = dailyAlfalfa > 0 ? Math.floor(alfalfaQty / dailyAlfalfa) : 0;
  const daysSilage = dailySilage > 0 ? Math.floor(silageQty / dailySilage) : 0;
  const daysStraw = dailyStraw > 0 ? Math.floor(strawQty / dailyStraw) : 0;
  const daysConcentrate = dailyConcentrate > 0 ? Math.floor(concentrateQty / dailyConcentrate) : 0;

  const isWinterStrategy = alfalfaQty > 0 || expectedAlfalfa > 0;

  // --- 4. Fertilizer Needs Calculator (Pending crop fertilization tasks vs Stock) ---
  const mapFertilizerInventoryId = (fertLabel: string): { invId: string; displayName: string } => {
    if (fertLabel.includes('يوريا')) return { invId: 'i8', displayName: 'يوريا 46.5%' };
    if (fertLabel.includes('نترات')) return { invId: 'i9', displayName: 'نترات نشادر 33.5%' };
    if (fertLabel.includes('سوبر فوسفات')) return { invId: 'i10', displayName: 'سوبر فوسفات أحادي 15%' };
    if (fertLabel.includes('بوتاسيوم')) return { invId: 'i11', displayName: 'سلفات بوتاسيوم 50%' };
    if (fertLabel.includes('سلفات نشادر')) return { invId: 'i12', displayName: 'سلفات نشادر 20.5%' };
    return { invId: 'other', displayName: fertLabel };
  };

  const fertilizerNeedsMap: Record<string, { name: string; invId: string; neededKg: number }> = {};
  state.tasks
    .filter(t => t.status === 'pending' && t.plantedCropId && t.fertilizerInfo)
    .forEach(t => {
      const info = t.fertilizerInfo!;
      const mapped = mapFertilizerInventoryId(info.type);
      const key = mapped.invId !== 'other' ? mapped.invId : mapped.displayName;
      if (!fertilizerNeedsMap[key]) {
        fertilizerNeedsMap[key] = { name: mapped.displayName, invId: mapped.invId, neededKg: 0 };
      }
      fertilizerNeedsMap[key].neededKg += info.amountKg;
    });

  const fertilizerNeedsList = Object.values(fertilizerNeedsMap).map(item => {
    const inStock = item.invId !== 'other' ? getInventory(item.invId) : 0;
    const deficit = Math.max(0, item.neededKg - inStock);
    return {
      ...item,
      inStock,
      deficit,
      sacksDeficit: Math.ceil(deficit / 50)
    };
  });

  const formatKg = (kg: number) => {
    if (kg >= 1000) return `${parseFloat((kg / 1000).toFixed(1))} طن`;
    return `${parseFloat(kg.toFixed(1))} كجم`;
  };

  const getStatusColor = (days: number) => {
    if (days === 0) return 'text-red-600 bg-red-100 border-red-200';
    if (days < 7) return 'text-amber-600 bg-amber-100 border-amber-200';
    return 'text-green-600 bg-green-100 border-green-200';
  };

  return (
    <div className="space-y-8 pb-6 animate-in fade-in duration-500">
      {/* Yield Predictions */}
      <section>
        <div className="flex items-center gap-2 mb-4 px-1">
          <TrendingUp className="w-5 h-5 text-green-600" />
          <h3 className="text-xl font-black text-gray-800">توقعات الإنتاج للمحاصيل الحالية</h3>
        </div>
        
        {activeYieldsList.length === 0 ? (
          <div className="py-6 text-center">
            <Sprout className="w-8 h-8 text-gray-400 mx-auto mb-2 opacity-50" />
            <p className="text-gray-500 font-bold text-sm">لا توجد محاصيل مزروعة حالياً لعرض التوقعات</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 divide-y divide-x divide-x-reverse divide-emerald-100">
            {activeYieldsList.map((yieldData, idx) => {
              const meta = YIELD_PER_QIRAT[yieldData.type] || YIELD_PER_QIRAT.alfalfa;
              const Icon = meta.Icon;
              return (
                <div key={idx} className="p-4 flex flex-col items-center text-center">
                  <Icon className={`w-6 h-6 mb-2 ${meta.colorClass}`} />
                  <span className="text-xs text-gray-500 mb-1 font-bold">{yieldData.nameAr}</span>
                  <span className={`text-lg font-black ${meta.colorClass}`}>{formatKg(yieldData.expectedYield)}</span>
                  <span className="text-[9px] text-gray-400 mt-1 italic">{meta.unitInfo}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Fertilizer Need Calculator */}
      <section className="pt-2">
        <div className="flex items-center gap-2 mb-3 px-1">
          <FlaskConical className="w-5 h-5 text-indigo-600" />
          <h3 className="text-xl font-black text-gray-800">حاسبة احتياج الأسمدة المتبقية</h3>
        </div>

        {fertilizerNeedsList.length === 0 ? (
          <p className="text-gray-500 font-bold text-xs text-center py-4">
            لا توجد دفعات تسميد متبقية لمحاصيلك الحالية.
          </p>
        ) : (
          <div className="divide-y divide-emerald-100">
            {fertilizerNeedsList.map((fert, idx) => (
              <div key={idx} className="flex items-center justify-between py-3 px-1 gap-2">
                <div>
                  <p className="font-black text-gray-800 text-sm">{fert.name}</p>
                  <p className="text-[10px] text-gray-500 font-bold">
                    المطلوب: {formatKg(fert.neededKg)} • المتاح بالمخزن: {formatKg(fert.inStock)}
                  </p>
                </div>
                <div
                  className={`px-3 py-1 rounded-full border text-[10px] font-black shrink-0 ${
                    fert.deficit === 0
                      ? 'text-green-700 bg-green-100 border-green-200'
                      : 'text-amber-700 bg-amber-100 border-amber-200'
                  }`}
                >
                  {fert.deficit === 0
                    ? 'متوفر بالكامل'
                    : `ناقص ${formatKg(fert.deficit)} (${fert.sacksDeficit} شيكارة)`}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Inventory Radar */}
      {totalAnimals > 0 && (
        <>
          <section className="pt-2">
            <div className="flex items-center gap-2 mb-4 px-1">
              <Clock className="w-5 h-5 text-purple-600" />
              <h3 className="text-xl font-black text-gray-800">مؤشر نفاذ الأعلاف</h3>
            </div>
            
            <div className="divide-y divide-emerald-100">
              {[
                { name: isWinterStrategy ? 'البرسيم الأخضر' : 'سيلاج الذرة', days: isWinterStrategy ? daysAlfalfa : daysSilage, qty: isWinterStrategy ? alfalfaQty : silageQty },
                { name: 'تبن القمح', days: daysStraw, qty: strawQty },
                { name: 'العلف المركز', days: daysConcentrate, qty: concentrateQty }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-3.5 px-1">
                  <div>
                    <p className="font-black text-gray-800 text-sm">{item.name}</p>
                    <p className="text-[10px] text-gray-500 font-bold">المتاح فعلياً: {formatKg(item.qty)}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full border text-[10px] font-black ${getStatusColor(item.days)}`}>
                    {item.days > 0 ? `يكفي ${item.days} يوم` : 'نفذ الرصيد!'}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <div className="h-px bg-emerald-300 mx-2" />
        </>
      )}

      {/* Recommendations */}
      <section className="pt-2 px-1">
        <div className="flex items-center gap-2 mb-4">
          <Info className="w-5 h-5 text-teal-600" />
          <h3 className="text-xl font-black text-gray-800">توصيات وبدائل</h3>
        </div>
        <div className="divide-y divide-emerald-100">
          {(!isWinterStrategy && silageQty === 0 && expectedSilage === 0 && totalAnimals > 0) && (
            <div className="flex gap-3 py-3 border-r-4 border-r-red-500 pr-3">
              <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
              <p className="text-xs text-red-900 leading-relaxed font-bold">
                تحذير: لا يوجد رصيد أخضر أو مالئ. يجب توفير بديل (دريس أو سيلاج أو تبن) فوراً لتجنب مشاكل هضمية للقطيع.
              </p>
            </div>
          )}
          
          {(daysConcentrate < 7 && totalAnimals > 0) && (
            <div className="flex gap-3 py-3 border-r-4 border-r-amber-500 pr-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              <p className="text-xs text-amber-900 leading-relaxed font-bold">
                تنبيه: العلف المركز يقترب من النفاذ. قم بطلب الكمية الجديدة لتفادي انخفاض إدرار اللبن.
              </p>
            </div>
          )}

          <div className="flex gap-3 py-3 border-r-4 border-r-teal-500 pr-3">
            <CheckCircle className="w-5 h-5 text-teal-500 shrink-0" />
            <p className="text-xs text-teal-900 leading-relaxed font-bold">
              في حال نقص البرسيم، اعتمد على السيلاج مع تعويض البروتين بضبط نسبة كسب الصويا في العليقة المركزة.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
