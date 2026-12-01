import React, { useState } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { useBackHandler } from '../context/BackNavigationContext';
import { CropType } from '../types';
import { Sprout, Plus, CheckCircle, Circle, Clock, Trash2, Calendar, Wheat, Archive } from 'lucide-react';
import { HarvestModal } from './HarvestModal';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';

const DELTA_AVG_PER_QIRAT: Record<CropType, number> = {
  wheat: 125,
  corn: 140,
  potato: 585,
  beans: 56,
  alfalfa: 1350
};

export const Crops = () => {
  const { state, plantCrop, updatePlantedCropSowingDate, deletePlantedCrop } = useFarmContext();
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const [selectedCrop, setSelectedCrop] = useState<CropType>('wheat');
  const [area, setArea] = useState<number>(1);
  const [sowingDate, setSowingDate] = useState<string>(todayStr);
  const [editingDates, setEditingDates] = useState<Record<string, string>>({});
  const [savedDateCropId, setSavedDateCropId] = useState<string | null>(null);
  const [detailsCropId, setDetailsCropId] = useState<string | null>(null);
  const [harvestingCropId, setHarvestingCropId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useBackHandler(detailsCropId !== null, () => {
    setDetailsCropId(null);
    setConfirmDelete(false);
  });
  useBackHandler(confirmDelete, () => setConfirmDelete(false));

  const handlePlant = () => {
    plantCrop(selectedCrop, area, sowingDate);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
    setArea(1); // Reset area after planting
    setSowingDate(todayStr);
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <h3 className="text-xl font-black text-gray-800 flex items-center">
          <Sprout className="w-6 h-6 ml-2 text-green-600" />
          زراعة محصول جديد
        </h3>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-black text-gray-700 mb-1.5 mr-1">نوع المحصول</label>
              <select 
                value={selectedCrop} 
                onChange={(e) => setSelectedCrop(e.target.value as CropType)}
                className="w-full p-3 rounded-xl bg-white text-sm font-bold"
              >
                {state.cropBestPractices.map(bp => (
                  <option key={bp.cropType} value={bp.cropType}>{bp.nameAr}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-black text-gray-700 mb-1.5 mr-1">المساحة (بالقيراط)</label>
              <input 
                type="number" 
                min="1" 
                step="1"
                value={area} 
                onChange={(e) => setArea(parseInt(e.target.value) || 0)}
                className="w-full p-3 rounded-xl bg-white text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-black text-gray-700 mr-1">تاريخ الزراعة</label>
            <div className="grid grid-cols-2 gap-3 items-stretch">
              <input 
                type="date"
                max={todayStr}
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value || todayStr)}
                className="w-full p-3 rounded-xl bg-white text-sm font-bold"
              />
              <button 
                onClick={handlePlant}
                className="w-full py-3 px-3 bg-green-600 text-white rounded-xl font-black text-sm sm:text-base hover:bg-green-700 transition flex items-center justify-center shadow-lg shadow-green-600/30 active:scale-95"
              >
                <Plus className="w-5 h-5 ml-1.5 shrink-0" />
                تأكيد الزراعة
              </button>
            </div>
            <p className="text-[11px] text-gray-500 font-bold">
              إذا كان المحصول مزروعاً من قبل، اختر تاريخ زراعته الفعلي لتظهر المهام المتبقية فقط.
            </p>
          </div>

          {showSuccess && (
            <div className="py-2 text-green-700 text-sm font-black flex items-center justify-center">
              <CheckCircle className="w-5 h-5 ml-2" />
              تمت الزراعة بنجاح!
            </div>
          )}
        </div>
      </section>
      
      <div className="h-px bg-emerald-300 mx-2" />

      <section>
        <div className="flex justify-between items-center mb-3 px-1">
          <h3 className="text-xl font-black text-gray-800">المحاصيل الحالية</h3>
          <span className="text-green-700 text-xs font-black px-2 py-1">{state.plantedCrops.length} محصول</span>
        </div>
        <div className="divide-y divide-emerald-200/70">
          {state.plantedCrops.map(crop => {
            const isExpanded = detailsCropId === crop.id;
            const bp = state.cropBestPractices.find(b => b.cropType === crop.cropType);
            const cropTasks = state.tasks
              .filter(t => t.plantedCropId === crop.id)
              .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

            return (
              <div key={crop.id} className="py-3">
                <div 
                  onClick={() => {
                    setDetailsCropId(isExpanded ? null : crop.id);
                    setConfirmDelete(false);
                  }}
                  className="py-2 px-1 flex justify-between items-center cursor-pointer transition active:scale-[0.99]"
                >
                  <div className="flex-1">
                    <h4 className="font-black text-gray-800 text-xl leading-none mb-1">{bp?.nameAr}</h4>
                    <p className="text-sm text-gray-600 font-bold">المساحة: {crop.area} قيراط</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-left">
                      <p className="text-[10px] text-gray-500 font-bold mb-1 uppercase tracking-tight">تاريخ الزراعة</p>
                      <p className="text-xs sm:text-sm font-black text-gray-800 leading-none">
                        {format(parseISO(crop.sowingDate), 'dd MMM yyyy', { locale: ar })}
                      </p>
                    </div>
                    <div className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                      <Plus className={`w-5 h-5 ${isExpanded ? 'text-green-600' : 'text-gray-400'}`} />
                    </div>
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                    >
                      <div className="pt-4 pb-2 space-y-5 border-t border-emerald-100 mt-2">
                        {/* Edit Sowing Date */}
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-xs font-black text-gray-700">
                            <Calendar className="w-4 h-4 text-green-600" />
                            تعديل تاريخ الزراعة (يعيد جدولة المهام المتبقية)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="date"
                              max={todayStr}
                              value={editingDates[crop.id] ?? format(parseISO(crop.sowingDate), 'yyyy-MM-dd')}
                              onChange={(e) => setEditingDates(prev => ({ ...prev, [crop.id]: e.target.value }))}
                              onClick={(e) => e.stopPropagation()}
                              className="flex-1 p-2 rounded-lg bg-white text-sm font-bold text-gray-800"
                            />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const targetDate = editingDates[crop.id] ?? format(parseISO(crop.sowingDate), 'yyyy-MM-dd');
                                if (targetDate) {
                                  updatePlantedCropSowingDate(crop.id, targetDate);
                                  setSavedDateCropId(crop.id);
                                  setTimeout(() => setSavedDateCropId(null), 2500);
                                }
                              }}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg text-xs font-black hover:bg-green-700 transition active:scale-95 shrink-0"
                            >
                              تحديث
                            </button>
                          </div>
                          {savedDateCropId === crop.id && (
                            <p className="text-[11px] font-black text-green-700 flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" />
                              تم تحديث تاريخ الزراعة والمهام المتبقية
                            </p>
                          )}
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-bold text-gray-800 text-sm">الجدول الزمني للمحصول</h4>
                            <span className="text-[11px] font-black text-green-700">
                              المتبقي {cropTasks.filter(t => t.status === 'pending').length} من {cropTasks.length}
                            </span>
                          </div>
                          <div className="relative border-r-2 border-green-200 pr-4 space-y-5 mr-2">
                            {cropTasks.map((task) => {
                              const isCompleted = task.status === 'completed';
                              const isPostponed = task.postponedDays && task.postponedDays > 0;
                              
                              let fertInfo = task.fertilizerInfo;
                              if (!fertInfo && bp) {
                                const milestoneId = task.id.split('_').pop();
                                const milestone = bp.milestones.find(m => m.id === milestoneId);
                                if (milestone?.fertilizerInfo) {
                                  fertInfo = {
                                    type: milestone.fertilizerInfo.type,
                                    amountKg: parseFloat(((milestone.fertilizerInfo.amountPerFeddanKg / 24) * crop.area).toFixed(1))
                                  };
                                }
                              }
                              
                              return (
                                <div key={task.id} className="relative">
                                  {/* Timeline Dot */}
                                  <div className={`absolute -right-[25px] top-1 w-5 h-5 rounded-full flex items-center justify-center bg-white border-2 ${isCompleted ? 'border-green-500 text-green-500' : 'border-gray-300 text-gray-300'}`}>
                                    {isCompleted ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-3 h-3 fill-current" />}
                                  </div>
                                  
                                  <div className="py-1">
                                    <h5 className={`font-bold text-sm ${isCompleted ? 'text-green-800 line-through opacity-70' : 'text-gray-800'}`}>
                                      {task.titleAr}
                                      {fertInfo && (
                                        <span className="text-indigo-600 mr-1">
                                           {" "}+ {fertInfo.amountKg} كجم {fertInfo.type}
                                        </span>
                                      )}
                                    </h5>
                                    
                                    <div className="flex items-center gap-2 mt-1 text-[10px]">
                                      <p className={isCompleted ? 'text-green-600' : 'text-gray-500'}>
                                        {format(parseISO(task.dueDate), 'dd MMM yyyy', { locale: ar })}
                                      </p>
                                      {isPostponed && !isCompleted && (
                                        <span className="flex items-center text-amber-700 font-bold text-[10px]">
                                          <Clock className="w-2.5 h-2.5 ml-1" />
                                          مؤجلة
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Action Section: Harvest + Delete */}
                        <div className="pt-3 border-t border-emerald-100 space-y-2.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setHarvestingCropId(crop.id);
                            }}
                            className="w-full py-3 bg-emerald-600 text-white rounded-xl font-black text-sm hover:bg-emerald-700 transition flex items-center justify-center shadow-md shadow-emerald-600/20 active:scale-95"
                          >
                            <Wheat className="w-4 h-4 ml-2" />
                            {crop.cropType === 'alfalfa' ? 'تسجيل حشة / حصاد' : 'تسجيل الحصاد وأرشفة المحصول'}
                          </button>

                          {!confirmDelete ? (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDelete(true);
                              }}
                              className="w-full py-2.5 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4 ml-2" />
                              حذف المحصول
                            </button>
                          ) : (
                            <div className="flex gap-2">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deletePlantedCrop(crop.id);
                                  setDetailsCropId(null);
                                  setConfirmDelete(false);
                                }}
                                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 transition"
                              >
                                نعم، احذف
                              </button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDelete(false);
                                }}
                                className="flex-1 py-2.5 bg-gray-200 text-gray-800 rounded-xl font-bold text-sm hover:bg-gray-300 transition"
                              >
                                تراجع
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
          {state.plantedCrops.length === 0 && (
            <p className="text-gray-500 text-center py-6 text-lg italic">لا توجد محاصيل مزروعة حالياً.</p>
          )}
        </div>
      </section>

      {/* Past Seasons Archive */}
      {(() => {
        const archivedCrops = (state.pastSeasons || []).filter(
          (item: any) => item && typeof item.yieldQuantity === 'number' && item.cropType
        ) as any[];

        if (archivedCrops.length === 0) return null;

        return (
          <>
            <div className="h-px bg-emerald-300 mx-2" />
            <section>
              <div className="flex justify-between items-center mb-3 px-1">
                <h3 className="text-xl font-black text-gray-800 flex items-center gap-2">
                  <Archive className="w-5 h-5 text-amber-600" />
                  أرشيف المواسم السابقة
                </h3>
                <span className="text-amber-700 text-xs font-black">{archivedCrops.length} موسم</span>
              </div>

              <div className="divide-y divide-emerald-100">
                {[...archivedCrops].reverse().map((item, idx) => {
                  const bp = state.cropBestPractices.find(b => b.cropType === item.cropType);
                  const yieldPerQirat = item.area > 0 ? Math.round(item.yieldQuantity / item.area) : 0;
                  const deltaAvg = item.isPartialCut ? 300 : (DELTA_AVG_PER_QIRAT[item.cropType as CropType] || 0);
                  const diffPct = deltaAvg > 0 ? Math.round(((yieldPerQirat - deltaAvg) / deltaAvg) * 100) : 0;

                  return (
                    <div key={item.id || idx} className="py-3.5 px-1 space-y-1">
                      <div className="flex justify-between items-center">
                        <h4 className="font-black text-gray-800 text-base">
                          {item.isPartialCut ? `حشة ${bp?.nameAr || 'برسيم'}` : (bp?.nameAr || 'محصول')}{' '}
                          <span className="text-xs text-gray-500 font-bold">({item.area} قيراط)</span>
                        </h4>
                        <span className="font-black text-green-700 text-base">
                          {item.yieldQuantity.toLocaleString()} كجم
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-gray-500 font-bold">
                          {item.isPartialCut ? 'تاريخ الحشة' : 'حصاد'}:{' '}
                          {item.harvestDate ? format(parseISO(item.harvestDate), 'dd MMM yyyy', { locale: ar }) : '-'}
                        </span>
                        <span className={`font-black ${diffPct >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {yieldPerQirat} كجم/قيراط
                          {deltaAvg > 0 && ` (${diffPct >= 0 ? '+' : ''}${diffPct}% عن متوسط الدلتا)`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        );
      })()}

      {harvestingCropId && (
        <HarvestModal 
          cropId={harvestingCropId} 
          onClose={() => {
            setHarvestingCropId(null);
            setDetailsCropId(null);
          }} 
        />
      )}
    </div>
  );
};
