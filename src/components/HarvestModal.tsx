import React, { useState, useEffect } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { useBackHandler } from '../context/BackNavigationContext';
import { X, Scale, PenLine, Wallet, Scissors } from 'lucide-react';

const EXPECTED_PER_QIRAT: Record<string, number> = {
  wheat: 125,
  corn: 140,
  potato: 585,
  beans: 56,
  alfalfa: 300 // متوسط الحشة الواحدة للقيراط (والكامل طوال الموسم 1350 كجم)
};

export const HarvestModal = ({
  cropId,
  taskId,
  onClose
}: {
  cropId: string;
  taskId?: string;
  onClose: () => void;
}) => {
  const { state, harvestCrop } = useFarmContext();
  useBackHandler(true, onClose);
  const [yieldQty, setYieldQty] = useState<number | ''>('');
  const [saleRevenue, setSaleRevenue] = useState<number | ''>('');
  const [notes, setNotes] = useState('');

  const crop = state.plantedCrops.find(c => c.id === cropId);
  const bp = crop ? state.cropBestPractices.find(b => b.cropType === crop.cropType) : null;
  const isAlfalfa = crop?.cropType === 'alfalfa';
  const isFinalCutTask = taskId ? taskId.endsWith('_a_10') : false;

  const [isPartialCut, setIsPartialCut] = useState<boolean>(isAlfalfa && !isFinalCutTask);

  useEffect(() => {
    if (crop?.cropType === 'alfalfa') {
      setIsPartialCut(!isFinalCutTask);
    } else {
      setIsPartialCut(false);
    }
  }, [crop?.cropType, isFinalCutTask]);

  if (!crop || !bp) return null;

  const expectedRate =
    isAlfalfa && !isPartialCut ? 1350 : EXPECTED_PER_QIRAT[crop.cropType] || 0;
  const expectedTotal = Math.round(expectedRate * crop.area);

  const handleHarvest = () => {
    const qty = typeof yieldQty === 'string' ? parseFloat(yieldQty) : yieldQty;
    const rev = typeof saleRevenue === 'string' ? parseFloat(saleRevenue) : saleRevenue;
    if (qty > 0) {
      harvestCrop(cropId, qty, notes, rev && rev > 0 ? rev : undefined, {
        isPartialCut: isAlfalfa ? isPartialCut : false,
        taskId
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-6 bg-green-600 text-white flex justify-between items-center">
          <div>
            <h3 className="text-xl font-black">
              {isAlfalfa && isPartialCut ? 'تسجيل حشة برسيم 🌱' : 'حصاد المحصول 🌾'}
            </h3>
            <p className="text-green-100 text-xs opacity-90">{bp.nameAr} - مساحة {crop.area} قيراط</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-center pb-2 border-b border-emerald-100">
            <p className="text-sm text-green-800 font-bold mb-1">
              {isAlfalfa && isPartialCut ? 'تمت الحشة بنجاح! 🌿' : 'مبروك على الحصاد! 🥳'}
            </p>
            <p className="text-xs text-green-700">
              {isAlfalfa && isPartialCut
                ? 'سيتم إضافة البرسيم لمخزون الأعلاف مع بقاء المحصول نشطاً للري والحشات القادمة.'
                : 'سيتم إضافة الإنتاجية للمخزن وأرشفة المحصول في سجل المواسم.'}
            </p>
          </div>

          {isAlfalfa && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPartialCut(true)}
                className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 border transition ${
                  isPartialCut
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-gray-50 text-gray-600 border-gray-200'
                }`}
              >
                <Scissors className="w-4 h-4" />
                حشة (يبقى نشطاً)
              </button>
              <button
                type="button"
                onClick={() => setIsPartialCut(false)}
                className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 border transition ${
                  !isPartialCut
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-gray-50 text-gray-600 border-gray-200'
                }`}
              >
                الحشة الأخيرة (إنهاء)
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <Scale className="w-4 h-4 text-green-600" />
              الإنتاجية الفعلية (كجم)
            </label>
            <input 
              type="number" 
              min="0"
              value={yieldQty}
              onChange={(e) => setYieldQty(e.target.value ? parseFloat(e.target.value) : '')}
              placeholder={`متوسط الدلتا لهذه المساحة: ~${expectedTotal.toLocaleString()} كجم`}
              className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-xl font-black text-green-700 focus:ring-2 focus:ring-green-500 outline-none transition"
              autoFocus
            />
            {expectedTotal > 0 && (
              <p className="text-[11px] text-gray-500 font-bold mt-1 mr-1">
                المتوسط الاسترشادي لمساحتك ({crop.area} قيراط): حوالي {expectedTotal.toLocaleString()} كجم
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-indigo-600" />
              إيراد البيع (ج.م - اختياري)
            </label>
            <input 
              type="number" 
              min="0"
              value={saleRevenue}
              onChange={(e) => setSaleRevenue(e.target.value ? parseFloat(e.target.value) : '')}
              placeholder="يُسجل تلقائياً في المالية عند إدخاله"
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-black text-indigo-900 focus:ring-2 focus:ring-indigo-500 outline-none transition"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <PenLine className="w-4 h-4 text-green-600" />
              ملاحظات الحصاد
            </label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: جودة ممتازة، تم البيع لتاجر أو التوريد للمخزن..."
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500 outline-none h-20 resize-none"
            />
          </div>

          <button 
            onClick={handleHarvest}
            disabled={!yieldQty || yieldQty <= 0}
            className="w-full py-4 bg-green-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-green-600/30 hover:bg-green-700 transition active:scale-[0.98] disabled:opacity-50"
          >
            {isAlfalfa && isPartialCut ? 'تأكيد تسجيل الحشة' : 'تأكيد الحصاد وإتمام الدورة'}
          </button>
        </div>
      </div>
    </div>
  );
};
