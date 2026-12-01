import React, { useMemo } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { Sprout, Beef, Calendar, ArrowRight, AlertTriangle, Bell } from 'lucide-react';
import { format, parseISO, isToday, differenceInDays, startOfDay } from 'date-fns';
import { ar } from 'date-fns/locale';

export const Home = ({ onNavigate }: { onNavigate: (tab: any) => void }) => {
  const { state, calculateDynamicFeed } = useFarmContext();

  const activeCrops = state.plantedCrops;
  const totalLivestock = state.livestock.reduce((sum, l) => sum + l.count, 0);
  
  const pendingTasks = state.tasks
    .filter(t => t.status === 'pending')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  const todayTasksCount = pendingTasks.filter(t => isToday(parseISO(t.dueDate))).length;

  // Smart Farm Alerts (Breeding, Milk Drop, Low Feed)
  const smartAlerts = useMemo(() => {
    const alerts: { id: string; severity: 'urgent' | 'warn'; message: string; targetTab: 'livestock' | 'inventory' }[] = [];
    const todayStart = startOfDay(new Date());

    // 1. Upcoming Dry-off / Calving within 7 days (or overdue)
    (state.breedingRecords || [])
      .filter(r => r.status === 'pregnant')
      .forEach(rec => {
        const daysToDry = differenceInDays(parseISO(rec.dryOffDate), todayStart);
        const daysToCalve = differenceInDays(parseISO(rec.expectedCalvingDate), todayStart);

        if (daysToCalve <= 7) {
          alerts.push({
            id: `calve_${rec.id}`,
            severity: 'urgent',
            message:
              daysToCalve <= 0
                ? `ولادة مستحقة/متوقعة الآن: ${rec.nameAr}`
                : `ولادة متوقعة خلال ${daysToCalve} يوم: ${rec.nameAr}`,
            targetTab: 'livestock'
          });
        } else if (daysToDry <= 7) {
          alerts.push({
            id: `dry_${rec.id}`,
            severity: 'warn',
            message:
              daysToDry <= 0
                ? `موعد التجفيف مستحق الآن: ${rec.nameAr}`
                : `موعد التجفيف خلال ${daysToDry} يوم: ${rec.nameAr}`,
            targetTab: 'livestock'
          });
        }
      });

    // 2. Milk Drop >= 20%
    const milkLogs = [...(state.milkLogs || [])].sort((a, b) => b.date.localeCompare(a.date));
    if (milkLogs.length >= 2) {
      const latestTotal = milkLogs[0].morningLiters + milkLogs[0].eveningLiters;
      const prevLogs = milkLogs.slice(1, 8);
      const avgPrev = prevLogs.reduce((s, l) => s + l.morningLiters + l.eveningLiters, 0) / prevLogs.length;
      if (avgPrev > 0 && latestTotal < avgPrev * 0.8) {
        const dropPct = Math.round(((avgPrev - latestTotal) / avgPrev) * 100);
        alerts.push({
          id: 'milk_drop',
          severity: 'urgent',
          message: `انخفاض حاد في اللبن (${dropPct}%) — آخر إنتاج ${latestTotal.toFixed(1)} لتر مقارنة بمتوسط ${avgPrev.toFixed(1)} لتر`,
          targetTab: 'livestock'
        });
      }
    }

    // 3. Low Feed Stock (< 7 days) when livestock exist
    if (totalLivestock > 0) {
      const daily = calculateDynamicFeed();
      const getQty = (id: string) => state.inventory.find(i => i.id === id)?.quantity || 0;
      const checks = [
        { id: 'i3', label: 'العلف المركز', need: daily.concentrate, qty: getQty('i3') },
        { id: 'i4', label: 'تبن القمح', need: daily.straw, qty: getQty('i4') },
        { id: 'i1', label: 'البرسيم الأخضر', need: daily.alfalfa, qty: getQty('i1') }
      ];
      checks.forEach(c => {
        if (c.need > 0) {
          const daysLeft = Math.floor(c.qty / c.need);
          if (daysLeft < 7) {
            alerts.push({
              id: `low_${c.id}`,
              severity: daysLeft === 0 ? 'urgent' : 'warn',
              message:
                daysLeft === 0
                  ? `نفذ مخزون ${c.label} بالكامل!`
                  : `مخزون ${c.label} يكفي ${daysLeft} ${daysLeft === 1 ? 'يوم' : 'أيام'} فقط`,
              targetTab: 'inventory'
            });
          }
        }
      });
    }

    return alerts;
  }, [state.breedingRecords, state.milkLogs, state.inventory, totalLivestock, calculateDynamicFeed]);

  return (
    <div className="space-y-4 pb-8">
      {/* Welcome Section */}
      <div className="py-2 px-1">
        <h2 className="text-2xl font-black text-green-900 mb-1">مرحباً بك في مزرعتي 👋</h2>
        <p className="text-green-700 text-sm font-bold">لديك {todayTasksCount} تنبيهات يومية هامة لليوم</p>
      </div>

      {/* Smart Farm Alerts */}
      {smartAlerts.length > 0 && (
        <section className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 px-1 text-xs font-black text-amber-800">
            <Bell className="w-4 h-4 text-amber-600" />
            <span>تنبيهات المزرعة الذكية</span>
          </div>
          <div className="divide-y divide-amber-100">
            {smartAlerts.map(alert => (
              <div
                key={alert.id}
                className={`flex items-center justify-between gap-2 py-2.5 pr-3 border-r-4 ${
                  alert.severity === 'urgent' ? 'border-r-red-500' : 'border-r-amber-500'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${alert.severity === 'urgent' ? 'text-red-600' : 'text-amber-600'}`} />
                  <p className={`text-xs font-bold leading-snug ${alert.severity === 'urgent' ? 'text-red-900' : 'text-amber-900'}`}>
                    {alert.message}
                  </p>
                </div>
                <button
                  onClick={() => onNavigate(alert.targetTab)}
                  className="text-[10px] font-black text-indigo-700 shrink-0 px-2 py-1 hover:underline"
                >
                  عرض
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Main Stats Grid */}
      <div className="space-y-8 mt-4">
        {/* Crops Summary */}
        <section>
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
              <Sprout className="w-5 h-5 text-green-600" />
              المحاصيل الحالية
            </h3>
            <span className="text-green-600 text-[10px] font-black">{activeCrops.length} محصول</span>
          </div>
          
          {activeCrops.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-2 italic font-bold">لا توجد محاصيل مزروعة حالياً</p>
          ) : (
            <div className="divide-y divide-emerald-100">
              {activeCrops.map(crop => {
                const bp = state.cropBestPractices.find(b => b.cropType === crop.cropType);
                return (
                  <div key={crop.id} className="flex items-center justify-between py-3 px-1">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">
                        {crop.cropType === 'wheat' ? '🌾' : crop.cropType === 'corn' ? '🌽' : crop.cropType === 'potato' ? '🥔' : crop.cropType === 'beans' ? '🌱' : '🍀'}
                      </span>
                      <div>
                        <p className="text-sm font-black text-gray-800 leading-none mb-1">{bp?.nameAr || 'محصول'}</p>
                        <p className="text-[10px] text-gray-400 font-bold">منذ {format(parseISO(crop.sowingDate), 'dd MMM', { locale: ar })}</p>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="text-base font-black text-green-600">{crop.area} ق</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <button 
            onClick={() => onNavigate('crops')}
            className="w-full mt-3 flex items-center justify-center gap-2 text-[11px] font-black text-green-700 p-2.5 bg-green-100/70 rounded-xl hover:bg-green-100 transition"
          >
            إدارة المحاصيل <ArrowRight className="w-3 h-3" />
          </button>
        </section>

        <div className="h-px bg-emerald-300 mx-2" />

        {/* Livestock Summary */}
        <section>
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
              <Beef className="w-5 h-5 text-indigo-600" />
              قطيع المزرعة
            </h3>
            <span className="text-indigo-600 text-[10px] font-black">{totalLivestock} رأس</span>
          </div>

          <div className="space-y-5">
            {/* 1. Cattle (Machiya) - Buffalo & Cows */}
            {(state.livestock.some(l => l.type === 'buffalo' || l.type === 'cow')) && (
              <div className="space-y-3">
                <p className="text-[11px] font-black text-gray-500 border-r-2 border-indigo-300 pr-2 leading-none">الماشية</p>
                
                <div className="grid grid-cols-2 gap-4 divide-x divide-x-reverse divide-emerald-100">
                  {/* Milking Cattle Column */}
                  <div className="space-y-2 pl-2">
                    <p className="text-[10px] font-black text-blue-600 px-1">الحلاب</p>
                    <div className="space-y-2">
                      {state.livestock.filter(l => (l.type === 'buffalo' || l.type === 'cow') && l.purpose === 'milking').length > 0 ? (
                        state.livestock.filter(l => (l.type === 'buffalo' || l.type === 'cow') && l.purpose === 'milking').map(l => (
                          <div key={l.id} className="py-1.5 flex items-center justify-between">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-lg">{l.type === 'buffalo' ? '🐃' : '🐄'}</span>
                              <p className="text-[11px] font-black text-gray-700 truncate">{l.nameAr}</p>
                            </div>
                            <p className="text-base font-black text-blue-800">{l.count}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-[10px] text-gray-400 italic py-1">لا يوجد</p>
                      )}
                    </div>
                  </div>

                  {/* Fattening Cattle Column */}
                  <div className="space-y-2 pr-2">
                    <p className="text-[10px] font-black text-orange-600 px-1">التسمين</p>
                    <div className="space-y-2">
                      {state.livestock.filter(l => (l.type === 'buffalo' || l.type === 'cow') && l.purpose === 'fattening').length > 0 ? (
                        state.livestock.filter(l => (l.type === 'buffalo' || l.type === 'cow') && l.purpose === 'fattening').map(l => (
                          <div key={l.id} className="py-1.5 flex items-center justify-between">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-lg">{l.type === 'buffalo' ? '🐃' : '🐄'}</span>
                              <p className="text-[11px] font-black text-gray-700 truncate">{l.nameAr}</p>
                            </div>
                            <p className="text-base font-black text-orange-800">{l.count}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-[10px] text-gray-400 italic py-1">لا يوجد</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Small Ruminants - Sheep & Goats */}
            {state.livestock.some(l => l.type === 'sheep' || l.type === 'goat') && (
              <div className="space-y-2">
                <p className="text-[11px] font-black text-gray-500 border-r-2 border-indigo-300 pr-2 leading-none">الأغنام والماعز</p>
                <div className="divide-y divide-emerald-100">
                  {state.livestock.filter(l => l.type === 'sheep' || l.type === 'goat').map(l => (
                    <div key={l.id} className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{l.type === 'sheep' ? '🐑' : '🐐'}</span>
                        <div>
                          <p className="text-xs font-black text-gray-700">{l.nameAr}</p>
                          <p className="text-[9px] font-bold text-indigo-500">{l.purpose === 'milking' ? 'إنتاج' : 'تسمين'}</p>
                        </div>
                      </div>
                      <p className="text-lg font-black text-indigo-800">{l.count}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => onNavigate('livestock')}
            className="w-full mt-4 flex items-center justify-center gap-2 text-[11px] font-black text-indigo-700 p-2.5 bg-indigo-100/70 rounded-xl hover:bg-indigo-100 transition"
          >
            إدارة الإنتاج الحيواني <ArrowRight className="w-3 h-3" />
          </button>
        </section>
      </div>

      <div className="h-px bg-emerald-300 mx-2 mt-4" />

      {/* Quick Action - Tasks Preview */}
      <section className="pt-4">
        <h3 className="text-lg font-black text-gray-800 flex items-center gap-2 mb-3 px-1">
          <Calendar className="w-5 h-5 text-amber-600" />
          نظرة على المهام
        </h3>
        {pendingTasks.length > 0 ? (
          <div className="flex items-center gap-4 py-2 px-1">
            <div className="flex-1">
              <p className="text-sm font-black text-gray-800 leading-tight mb-1">{pendingTasks[0].titleAr}</p>
              <p className="text-[10px] text-gray-500 font-bold">موعدها {format(parseISO(pendingTasks[0].dueDate), 'dd MMMM', { locale: ar })}</p>
            </div>
            <button 
              onClick={() => onNavigate('tasks')}
              className="px-4 py-2 bg-amber-500 text-white text-[11px] font-black rounded-xl shadow-lg shadow-amber-500/30 active:scale-95 transition-all"
            >
              عرض الكل
            </button>
          </div>
        ) : (
          <p className="text-center text-gray-400 text-sm py-4 italic font-bold">لا توجد مهام حالية</p>
        )}
      </section>
    </div>
  );
};
