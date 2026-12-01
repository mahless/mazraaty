import { useState, useEffect, useCallback, useRef } from 'react';
import { addDays, format, parseISO, startOfDay, differenceInDays } from 'date-fns';
import { 
  FarmState, PlantedCrop, Task, Livestock, 
  InventoryItem, InventoryTransaction, Season, CropType,
  FinancialTransactionType, FinancialCategory, FinancialTransaction,
  LivestockType, LivestockPurpose, FeedingLog, MilkLog, BreedingRecord
} from '../types';
import { AGRI_REFERENCE } from '../data/agriReference';
import {
  clearSavedFileHandle,
  getSavedFileHandle,
  isFileSystemAccessSupported,
  pickAndLinkExistingFile,
  pickAndLinkNewFile,
  verifyFilePermission,
  writeToLinkedFile
} from '../utils/localFileSync';

const STORAGE_KEY = 'farm_manager_state';
const CURRENT_VERSION = 21;

const DEFAULT_FEED_PRICES: Record<string, number> = {
  i1: 1.2, // برسيم أخضر (جنيه/كجم)
  i2: 1.8, // سيلاج ذرة (جنيه/كجم)
  i3: 16,  // علف مركز (جنيه/كجم)
  i4: 3.5  // تبن قمح (جنيه/كجم)
};

const BASE_INVENTORY_ITEMS: InventoryItem[] = [
  { id: 'i1', name: 'Green Alfalfa', nameAr: 'برسيم أخضر', type: 'feed', quantity: 0, unit: 'Kg' },
  { id: 'i2', name: 'Corn Silage', nameAr: 'سيلاج ذرة', type: 'feed', quantity: 0, unit: 'Kg' },
  { id: 'i3', name: 'Concentrate Feed', nameAr: 'علف مركز', type: 'feed', quantity: 0, unit: 'Kg' },
  { id: 'i4', name: 'Wheat Straw', nameAr: 'تبن قمح', type: 'feed', quantity: 0, unit: 'Kg' },
  { id: 'i5', name: 'White Beans', nameAr: 'فاصوليا بيضاء', type: 'crop', quantity: 0, unit: 'Kg' },
  { id: 'i6', name: 'Wheat', nameAr: 'قمح', type: 'crop', quantity: 0, unit: 'Kg' },
  { id: 'i7', name: 'Potato', nameAr: 'بطاطس', type: 'crop', quantity: 0, unit: 'Kg' },
  { id: 'i13', name: 'Corn Grain', nameAr: 'ذرة شامية', type: 'crop', quantity: 0, unit: 'Kg' },
  { id: 'i8', name: 'Urea 46.5%', nameAr: 'يوريا 46.5%', type: 'fertilizer', quantity: 0, unit: 'Kg' },
  { id: 'i9', name: 'Ammonium Nitrate 33.5%', nameAr: 'نترات نشادر 33.5%', type: 'fertilizer', quantity: 0, unit: 'Kg' },
  { id: 'i10', name: 'Superphosphate 15%', nameAr: 'سوبر فوسفات أحادي 15%', type: 'fertilizer', quantity: 0, unit: 'Kg' },
  { id: 'i11', name: 'Potassium Sulfate 50%', nameAr: 'سلفات بوتاسيوم 50%', type: 'fertilizer', quantity: 0, unit: 'Kg' },
  { id: 'i12', name: 'Ammonium Sulfate 20.5%', nameAr: 'سلفات نشادر 20.5%', type: 'fertilizer', quantity: 0, unit: 'Kg' }
];

const initialState: FarmState = {
  version: CURRENT_VERSION,
  seasons: [
    { id: 's1', name: 'Current Season', nameAr: 'الموسم الحالي', startDate: new Date().toISOString() }
  ],
  currentSeasonId: 's1',
  pastSeasons: [],
  plantedCrops: [],
  tasks: [],
  livestock: [],
  inventory: BASE_INVENTORY_ITEMS,
  transactions: [],
  financialTransactions: [],
  cropBestPractices: AGRI_REFERENCE,
  feedingLogs: [],
  milkLogs: [],
  breedingRecords: [],
  feedPrices: DEFAULT_FEED_PRICES,
  defaultMilkPrice: 28
};

export const useFarmManager = () => {
  const [state, setState] = useState<FarmState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Migration for older saves or version mismatch
        if (parsed.version !== CURRENT_VERSION) {
          parsed.cropBestPractices = AGRI_REFERENCE;
          
          // Reset inventory to 0 for version 6 migration
          if (!parsed.version || parsed.version < 6) {
            if (parsed.inventory && Array.isArray(parsed.inventory)) {
              parsed.inventory = parsed.inventory.map((item: any) => ({ ...item, quantity: 0 }));
            }
          }
          
          // Version 7 migration: Update i1 to Green Alfalfa and add Wheat Straw
          if (!parsed.version || parsed.version < 7) {
            if (parsed.inventory && Array.isArray(parsed.inventory)) {
              const i1 = parsed.inventory.find((i: any) => i.id === 'i1');
              if (i1) {
                i1.name = 'Green Alfalfa';
                i1.nameAr = 'برسيم أخضر';
              }
              if (!parsed.inventory.find((i: any) => i.id === 'i4')) {
                parsed.inventory.push({ id: 'i4', name: 'Wheat Straw', nameAr: 'تبن قمح', type: 'feed', quantity: 0, unit: 'Kg' });
              }
            }
          }
          
          // Version 9 migration: Add missing crops (Beans, Wheat, Potato)
          if (!parsed.version || parsed.version < 9) {
            if (parsed.inventory && Array.isArray(parsed.inventory)) {
              if (!parsed.inventory.find((i: any) => i.id === 'i5')) {
                parsed.inventory.push({ id: 'i5', name: 'White Beans', nameAr: 'فاصوليا بيضاء', type: 'crop', quantity: 0, unit: 'Kg' });
              }
              if (!parsed.inventory.find((i: any) => i.id === 'i6')) {
                parsed.inventory.push({ id: 'i6', name: 'Wheat', nameAr: 'قمح', type: 'crop', quantity: 0, unit: 'Kg' });
              }
              if (!parsed.inventory.find((i: any) => i.id === 'i7')) {
                parsed.inventory.push({ id: 'i7', name: 'Potato', nameAr: 'بطاطس', type: 'crop', quantity: 0, unit: 'Kg' });
              }
            }
          }
          
          // Force full reset if version is older than 13 to ensure all new logic (meals, feeding logs) works correctly
          if (!parsed.version || parsed.version < 13) {
            console.log("Forcing data reset for Version 13 upgrade");
            return initialState;
          }
          
          if (!parsed.pastSeasons) parsed.pastSeasons = [];
          if (!parsed.feedingLogs) parsed.feedingLogs = [];
          if (!parsed.milkLogs) parsed.milkLogs = [];
          if (!parsed.breedingRecords) parsed.breedingRecords = [];
          if (!parsed.feedPrices) parsed.feedPrices = DEFAULT_FEED_PRICES;
          if (!parsed.defaultMilkPrice) parsed.defaultMilkPrice = 28;
          if (!parsed.inventory || !Array.isArray(parsed.inventory)) {
            parsed.inventory = BASE_INVENTORY_ITEMS;
          } else {
            BASE_INVENTORY_ITEMS.forEach(baseItem => {
              if (!parsed.inventory.find((i: any) => i.id === baseItem.id)) {
                parsed.inventory.push({ ...baseItem });
              }
            });
          }
          
          parsed.version = CURRENT_VERSION;
        }
        return parsed;
      } catch (e) {
        console.error('Failed to parse farm state', e);
      }
    }
    return initialState;
  });

  // --- Local File Sync (Overwrite on change) ---
  const [linkedFileHandle, setLinkedFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [pendingHandle, setPendingHandle] = useState<FileSystemFileHandle | null>(null);
  const [linkedFileName, setLinkedFileName] = useState<string | null>(null);
  const [linkedFileNeedsPermission, setLinkedFileNeedsPermission] = useState(false);
  const [fileSyncError, setFileSyncError] = useState<string | null>(null);
  const [lastFileSavedAt, setLastFileSavedAt] = useState<string | null>(null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const fileSyncSupported = isFileSystemAccessSupported();

  // Restore saved file handle from IndexedDB on startup
  useEffect(() => {
    let active = true;
    (async () => {
      const savedHandle = await getSavedFileHandle();
      if (!savedHandle || !active) return;

      const granted = await verifyFilePermission(savedHandle, false);
      if (!active) return;

      setLinkedFileName(savedHandle.name);
      if (granted) {
        setLinkedFileHandle(savedHandle);
        setPendingHandle(null);
        setLinkedFileNeedsPermission(false);
      } else {
        setPendingHandle(savedHandle);
        setLinkedFileNeedsPermission(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist to localStorage AND overwrite linked local file on every state change
  useEffect(() => {
    const serialized = JSON.stringify(state, null, 2);
    localStorage.setItem(STORAGE_KEY, serialized);

    if (!linkedFileHandle) return;

    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current.then(async () => {
        const ok = await writeToLinkedFile(linkedFileHandle, serialized);
        if (ok) {
          setLastFileSavedAt(new Date().toISOString());
          setFileSyncError(null);
        } else {
          setLinkedFileNeedsPermission(true);
          setPendingHandle(linkedFileHandle);
          setLinkedFileHandle(null);
        }
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [state, linkedFileHandle]);

  const parseLocalDate = (dateStr?: string) => {
    if (!dateStr) return new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(y, m - 1, d, 12, 0, 0);
    }
    return parseISO(dateStr);
  };

  // --- Crop & Task Logic ---

  const plantCrop = useCallback((cropType: CropType, area: number, sowingDateStr?: string) => {
    if (!state.currentSeasonId) return;

    const sowingDateObj = parseLocalDate(sowingDateStr);
    const todayStart = startOfDay(new Date());

    const newCrop: PlantedCrop = {
      id: `pc_${Date.now()}`,
      cropType,
      sowingDate: sowingDateObj.toISOString(),
      area,
      seasonId: state.currentSeasonId
    };

    const bestPractice = state.cropBestPractices.find(bp => bp.cropType === cropType);
    const newTasks: Task[] = [];

    if (bestPractice) {
      bestPractice.milestones.forEach(ms => {
        let taskFertInfo = undefined;
        if (ms.fertilizerInfo) {
          // Calculate amount based on Qirat (1 Feddan = 24 Qirat)
          const amountKg = parseFloat(((ms.fertilizerInfo.amountPerFeddanKg / 24) * area).toFixed(1));
          taskFertInfo = {
            type: ms.fertilizerInfo.type,
            amountKg: amountKg
          };
        }

        const dueDateObj = addDays(sowingDateObj, ms.daysAfterSowing);
        const isPastNonHarvest = startOfDay(dueDateObj) < todayStart && ms.type !== 'harvest';

        newTasks.push({
          id: `t_${Date.now()}_${ms.id}`,
          plantedCropId: newCrop.id,
          title: ms.title,
          titleAr: ms.titleAr,
          dueDate: dueDateObj.toISOString(),
          type: ms.type,
          status: isPastNonHarvest ? 'completed' : 'pending',
          fertilizerInfo: taskFertInfo
        });
      });
    }

    setState(prev => ({
      ...prev,
      plantedCrops: [...prev.plantedCrops, newCrop],
      tasks: [...prev.tasks, ...newTasks]
    }));
  }, [state.currentSeasonId, state.cropBestPractices]);

  const updatePlantedCropSowingDate = useCallback((cropId: string, newSowingDateStr: string) => {
    const newSowingDateObj = parseLocalDate(newSowingDateStr);
    const todayStart = startOfDay(new Date());

    setState(prev => {
      const targetCrop = prev.plantedCrops.find(c => c.id === cropId);
      if (!targetCrop) return prev;

      const bp = prev.cropBestPractices.find(b => b.cropType === targetCrop.cropType);

      return {
        ...prev,
        plantedCrops: prev.plantedCrops.map(c =>
          c.id === cropId ? { ...c, sowingDate: newSowingDateObj.toISOString() } : c
        ),
        tasks: prev.tasks.map(t => {
          if (t.plantedCropId !== cropId) return t;
          const ms = bp?.milestones.find(
            m => t.id.endsWith(`_${m.id}`) || t.title === m.title || t.titleAr === m.titleAr
          );
          if (!ms) return t;

          const newDueDateObj = addDays(newSowingDateObj, ms.daysAfterSowing + (t.postponedDays || 0));
          const isPastNonHarvest = startOfDay(newDueDateObj) < todayStart && t.type !== 'harvest';

          return {
            ...t,
            dueDate: newDueDateObj.toISOString(),
            status: isPastNonHarvest ? 'completed' : 'pending'
          };
        })
      };
    });
  }, []);

  const deletePlantedCrop = useCallback((cropId: string) => {
    setState(prev => ({
      ...prev,
      plantedCrops: prev.plantedCrops.filter(c => c.id !== cropId),
      tasks: prev.tasks.filter(t => t.plantedCropId !== cropId)
    }));
  }, []);

  const postponeTask = useCallback((taskId: string, days: number) => {
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => {
        if (t.id === taskId) {
          return {
            ...t,
            dueDate: addDays(parseISO(t.dueDate), days).toISOString(),
            postponedDays: (t.postponedDays || 0) + days
          };
        }
        return t;
      })
    }));
  }, []);

  const handleTaskDelay = useCallback((taskId: string, days: number) => {
    postponeTask(taskId, days);
  }, [postponeTask]);

  const completeTask = useCallback((taskId: string) => {
    setState(prev => {
      const taskToComplete = prev.tasks.find(t => t.id === taskId);
      if (!taskToComplete) return prev;

      const today = startOfDay(new Date());
      const scheduledDate = startOfDay(parseISO(taskToComplete.dueDate));
      const diffDays = differenceInDays(today, scheduledDate);

      return {
        ...prev,
        tasks: prev.tasks.map(t => {
          if (t.id === taskId) {
            return { ...t, status: 'completed' };
          }
          // Shift subsequent pending tasks for the same crop
          if (
            t.plantedCropId === taskToComplete.plantedCropId &&
            t.status === 'pending' &&
            parseISO(t.dueDate) >= parseISO(taskToComplete.dueDate)
          ) {
            return {
              ...t,
              dueDate: addDays(parseISO(t.dueDate), diffDays).toISOString()
            };
          }
          return t;
        })
      };
    });
  }, []);

  // --- Livestock & Feed Logic ---

  const calculateDailyFeedNeeds = useCallback(() => {
    let totalDryMatterKg = 0;
    state.livestock.forEach(animal => {
      totalDryMatterKg += animal.count * animal.averageWeightKg * animal.dailyDryMatterPercent;
    });
    return totalDryMatterKg;
  }, [state.livestock]);

  const calculateFeedPurchasesNeeded = useCallback((days: number = 30) => {
    const dailyNeeds = calculateDailyFeedNeeds();
    const totalNeeds = dailyNeeds * days;

    // Convert each feed inventory item from fresh/as-fed weight to Dry Matter (DM) equivalent
    const dmMap: Record<string, number> = {
      i1: 0.18, // Green Alfalfa (~18% DM)
      i2: 0.32, // Corn Silage (~32% DM)
      i3: 0.90, // Concentrate Feed (~90% DM)
      i4: 0.90  // Wheat Straw (~90% DM)
    };

    const currentFeedDM = state.inventory
      .filter(i => i.type === 'feed')
      .reduce((sum, item) => sum + item.quantity * (dmMap[item.id] ?? 0.85), 0);

    const deficit = totalNeeds - currentFeedDM;
    return deficit > 0 ? deficit : 0;
  }, [calculateDailyFeedNeeds, state.inventory]);

  const updateLivestockCount = useCallback((id: string, newCount: number) => {
    setState(prev => ({
      ...prev,
      livestock: prev.livestock.map(animal => 
        animal.id === id ? { ...animal, count: Math.max(0, newCount) } : animal
      )
    }));
  }, []);

  const calculateDynamicFeed = useCallback((activeFeeds = { alfalfa: true, silage: true, concentrate: true, straw: true }, purposeFilter?: LivestockPurpose | 'all', categoryFilter?: 'cattle' | 'small' | 'all') => {
    // Relative weights for distribution based on Egyptian ARC standard formulas
    const milkingWeights = {
      alfalfa: 40,      // برسيم أخضر للحلاب: نسبة كبيرة من العليقة المالئة (طاقة وبروتين منخفض التكلفة)
      silage: 20,       // سيلاج ذرة (طاقة عالية لدعم الحليب)
      concentrate: 30,  // علف مركز حلاب (16-18% بروتين)
      straw: 10         // تبن قمح (لضبط الهضم والالياف)
    };

    const fatteningWeights = {
      alfalfa: 10,      // نسبة مخفضة في التسمين (لفتح الشهية والألياف)
      silage: 20,       // طاقة مالئة جيدة ورخيصة
      concentrate: 65,  // علف تسمين (14-16% بروتين) هو الأساس بنسبة 60-70% وفق توصيات معهد الإنتاج الحيواني
      straw: 5          // تبن قمح بنسبة قليلة لضبط حركة الكرش
    };

    // Dry Matter percentages for conversion to "fresh weight"
    const dmPercent = {
      alfalfa: 0.18,    // البرسيم المصري نسبة الرطوبة به عالية جدا (حوالي 82% ماء)
      silage: 0.32,     // سيلاج الذرة ممتاز عند 32% مادة جافة
      concentrate: 0.90,// الأعلاف المركزة جافة عادة 90%
      straw: 0.90       // التبن جاف 90%
    };

    let totalAlfalfa = 0;
    let totalSilage = 0;
    let totalConcentrate = 0;
    let totalStraw = 0;

    state.livestock.forEach(animal => {
      // 1. Purpose Filter
      if (purposeFilter && purposeFilter !== 'all' && animal.purpose !== purposeFilter) return;

      // 2. Category Filter
      if (categoryFilter && categoryFilter !== 'all') {
        const isCattle = animal.type === 'buffalo' || animal.type === 'cow';
        if (categoryFilter === 'cattle' && !isCattle) return;
        if (categoryFilter === 'small' && isCattle) return;
      }

      const dmNeeded = animal.count * animal.averageWeightKg * animal.dailyDryMatterPercent;
      const weights = animal.purpose === 'fattening' ? fatteningWeights : milkingWeights;

      let activeWeightSum = 0;
      if (activeFeeds.alfalfa) activeWeightSum += weights.alfalfa;
      if (activeFeeds.silage) activeWeightSum += weights.silage;
      if (activeFeeds.concentrate) activeWeightSum += weights.concentrate;
      if (activeFeeds.straw) activeWeightSum += weights.straw;

      if (activeWeightSum > 0) {
        if (activeFeeds.alfalfa) totalAlfalfa += (dmNeeded * (weights.alfalfa / activeWeightSum)) / dmPercent.alfalfa;
        if (activeFeeds.silage) totalSilage += (dmNeeded * (weights.silage / activeWeightSum)) / dmPercent.silage;
        if (activeFeeds.concentrate) totalConcentrate += (dmNeeded * (weights.concentrate / activeWeightSum)) / dmPercent.concentrate;
        if (activeFeeds.straw) totalStraw += (dmNeeded * (weights.straw / activeWeightSum)) / dmPercent.straw;
      }
    });

    return {
      alfalfa: totalAlfalfa,
      silage: totalSilage,
      concentrate: totalConcentrate,
      straw: totalStraw
    };
  }, [state.livestock]);

  const consumeDailyFeed = useCallback((amounts: { alfalfa: number, silage: number, concentrate: number, straw: number }, metadata?: { category: 'cattle' | 'small' | 'all', purpose: LivestockPurpose | 'all', timeSlot: 'morning' | 'evening' }) => {
    let success = true;
    setState(prev => {
      // Check if any required inventory is zero or insufficient
      const i1 = prev.inventory.find(i => i.id === 'i1')?.quantity || 0;
      const i2 = prev.inventory.find(i => i.id === 'i2')?.quantity || 0;
      const i3 = prev.inventory.find(i => i.id === 'i3')?.quantity || 0;
      const i4 = prev.inventory.find(i => i.id === 'i4')?.quantity || 0;

      if (
        (amounts.alfalfa > 0 && i1 <= 0) ||
        (amounts.silage > 0 && i2 <= 0) ||
        (amounts.concentrate > 0 && i3 <= 0) ||
        (amounts.straw > 0 && i4 <= 0)
      ) {
        success = false;
        return prev;
      }

      const updatedInventory = prev.inventory.map(item => {
        if (item.id === 'i1') return { ...item, quantity: Math.max(0, item.quantity - amounts.alfalfa) };
        if (item.id === 'i2') return { ...item, quantity: Math.max(0, item.quantity - amounts.silage) };
        if (item.id === 'i3') return { ...item, quantity: Math.max(0, item.quantity - amounts.concentrate) };
        if (item.id === 'i4') return { ...item, quantity: Math.max(0, item.quantity - amounts.straw) };
        return item;
      });

      const newTransactions: InventoryTransaction[] = [];
      const date = new Date().toISOString();
      const mealId = `meal_${Date.now()}`;
      
      const breakdown: { nameAr: string; quantity: number; unit: string }[] = [];
      if (amounts.alfalfa > 0) breakdown.push({ nameAr: 'برسيم أخضر', quantity: amounts.alfalfa, unit: 'كجم' });
      if (amounts.silage > 0) breakdown.push({ nameAr: 'سيلاج ذرة', quantity: amounts.silage, unit: 'كجم' });
      if (amounts.concentrate > 0) breakdown.push({ nameAr: 'علف مركز', quantity: amounts.concentrate, unit: 'كجم' });
      if (amounts.straw > 0) breakdown.push({ nameAr: 'تبن قمح', quantity: amounts.straw, unit: 'كجم' });

      if (amounts.alfalfa > 0) newTransactions.push({ id: `tx_a_${mealId}`, itemId: 'i1', type: 'out', quantity: Math.min(amounts.alfalfa, i1), date, notes: 'استهلاك يومي للقطيع', mealMetadata: metadata ? { ...metadata, breakdown } : undefined });
      if (amounts.silage > 0) newTransactions.push({ id: `tx_s_${mealId}`, itemId: 'i2', type: 'out', quantity: Math.min(amounts.silage, i2), date, notes: 'استهلاك يومي للقطيع', mealMetadata: metadata ? { ...metadata, breakdown } : undefined });
      if (amounts.concentrate > 0) newTransactions.push({ id: `tx_c_${mealId}`, itemId: 'i3', type: 'out', quantity: Math.min(amounts.concentrate, i3), date, notes: 'استهلاك يومي للقطيع', mealMetadata: metadata ? { ...metadata, breakdown } : undefined });
      if (amounts.straw > 0) newTransactions.push({ id: `tx_w_${mealId}`, itemId: 'i4', type: 'out', quantity: Math.min(amounts.straw, i4), date, notes: 'استهلاك يومي للقطيع', mealMetadata: metadata ? { ...metadata, breakdown } : undefined });

      return {
        ...prev,
        inventory: updatedInventory,
        transactions: [...newTransactions, ...prev.transactions]
      };
    });
    return success;
  }, []);

  const updateLivestockParams = useCallback((id: string, averageWeightKg: number, dailyDryMatterPercent: number) => {
    setState(prev => ({
      ...prev,
      livestock: prev.livestock.map(animal => 
        animal.id === id ? { ...animal, averageWeightKg, dailyDryMatterPercent } : animal
      )
    }));
  }, []);

  const updateCropMilestone = useCallback((cropType: CropType, milestoneId: string, daysAfterSowing: number) => {
    setState(prev => ({
      ...prev,
      cropBestPractices: prev.cropBestPractices.map(bp => {
        if (bp.cropType === cropType) {
          return {
            ...bp,
            milestones: bp.milestones.map(ms => 
              ms.id === milestoneId ? { ...ms, daysAfterSowing } : ms
            )
          };
        }
        return bp;
      })
    }));
  }, []);

  // --- Inventory Logic ---

  const addInventoryTransaction = useCallback((itemId: string, type: 'in' | 'out' | 'set', quantity: number, notes?: string, costAmount?: number) => {
    const newTransaction: InventoryTransaction = {
      id: `tx_${Date.now()}`,
      itemId,
      type,
      quantity,
      date: new Date().toISOString(),
      notes
    };

    setState(prev => {
      const targetItem = prev.inventory.find(i => i.id === itemId);
      const updatedInventory = prev.inventory.map(item => {
        if (item.id === itemId) {
          let newQuantity = item.quantity;
          if (type === 'in') newQuantity += quantity;
          else if (type === 'out') newQuantity -= quantity;
          else if (type === 'set') newQuantity = quantity;
          
          return { ...item, quantity: Math.max(0, newQuantity) };
        }
        return item;
      });

      let updatedFinancial = prev.financialTransactions || [];
      if (type === 'in' && costAmount && costAmount > 0 && targetItem) {
        const finCategory: FinancialCategory = targetItem.type === 'feed' ? 'feed' : targetItem.type === 'fertilizer' ? 'fertilizer' : 'other';
        const finTx: FinancialTransaction = {
          id: `fin_inv_${Date.now()}`,
          type: 'expense',
          category: finCategory,
          amount: costAmount,
          date: new Date().toISOString(),
          notes: `وارد مخزن: ${targetItem.nameAr} (${quantity} كجم)`
        };
        updatedFinancial = [finTx, ...updatedFinancial];
      }

      return {
        ...prev,
        inventory: updatedInventory,
        transactions: [newTransaction, ...prev.transactions],
        financialTransactions: updatedFinancial
      };
    });
  }, []);

  // --- Financial Logic ---

  const addFinancialTransaction = useCallback((type: FinancialTransactionType, category: FinancialCategory, amount: number, notes?: string) => {
    const newTransaction: FinancialTransaction = {
      id: `fin_${Date.now()}`,
      type,
      category,
      amount,
      date: new Date().toISOString(),
      notes
    };

    setState(prev => ({
      ...prev,
      financialTransactions: [newTransaction, ...(prev.financialTransactions || [])]
    }));
  }, []);

  const updateFinancialTransaction = useCallback((
    id: string,
    updates: { type: FinancialTransactionType; category: FinancialCategory; amount: number; notes?: string }
  ) => {
    setState(prev => ({
      ...prev,
      financialTransactions: (prev.financialTransactions || []).map(tx =>
        tx.id === id
          ? { ...tx, type: updates.type, category: updates.category, amount: updates.amount, notes: updates.notes }
          : tx
      )
    }));
  }, []);

  const deleteFinancialTransaction = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      financialTransactions: (prev.financialTransactions || []).filter(tx => tx.id !== id)
    }));
  }, []);

  const deleteLivestock = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      livestock: prev.livestock.filter(l => l.id !== id)
    }));
  }, []);

  const addLivestock = useCallback((type: LivestockType, purpose: LivestockPurpose, nameAr: string, count: number, weight: number) => {
    // APRI midpoint Dry Matter % averages: sheep/goat 3.5% (3-4%), cow 3.0% (2.5-3.5%), buffalo 2.75% (2.5-3%)
    const avgDryMatter =
      type === 'sheep' || type === 'goat' ? 0.035 : type === 'cow' ? 0.03 : 0.0275;

    const newItem: Livestock = {
      id: `l_${Date.now()}`,
      type,
      purpose,
      nameAr,
      count,
      averageWeightKg: weight,
      dailyDryMatterPercent: avgDryMatter
    };
    setState(prev => ({
      ...prev,
      livestock: [...prev.livestock, newItem]
    }));
  }, []);

  const harvestCrop = useCallback((
    cropId: string,
    yieldQuantity: number,
    notes?: string,
    saleRevenue?: number,
    options?: { isPartialCut?: boolean; taskId?: string }
  ) => {
    const isPartialCut = !!options?.isPartialCut;
    const taskIdToComplete = options?.taskId;

    setState(prev => {
      const crop = prev.plantedCrops.find(c => c.id === cropId);
      if (!crop) return prev;

      const bp = prev.cropBestPractices.find(b => b.cropType === crop.cropType);
      const cropNameAr = bp?.nameAr || 'محصول';

      const cropInventoryIdMap: Record<CropType, string> = {
        alfalfa: 'i1',
        beans: 'i5',
        wheat: 'i6',
        potato: 'i7',
        corn: 'i13'
      };
      const preferredId = cropInventoryIdMap[crop.cropType];

      // 1. Find or Create Inventory Item
      let inventoryItem = prev.inventory.find(
        item => item.id === preferredId || (item.type === 'crop' && item.nameAr === cropNameAr)
      );

      let newInventory = [...prev.inventory];
      let itemId = inventoryItem?.id;

      if (!inventoryItem) {
        itemId = preferredId || `i_${crop.cropType}`;
        inventoryItem = {
          id: itemId,
          name: crop.cropType,
          nameAr: cropNameAr,
          type: crop.cropType === 'alfalfa' ? 'feed' : 'crop',
          quantity: 0,
          unit: 'Kg'
        };
        newInventory.push(inventoryItem);
      }

      // 2. Update Inventory Quantity
      newInventory = newInventory.map(item => 
        item.id === itemId ? { ...item, quantity: item.quantity + yieldQuantity } : item
      );

      // 3. Create Transaction
      const newTransaction: InventoryTransaction = {
        id: `tx_h_${Date.now()}`,
        itemId: itemId!,
        type: 'in',
        quantity: yieldQuantity,
        date: new Date().toISOString(),
        notes: notes || `${isPartialCut ? 'حشة برسيم' : 'حصاد'} من مساحة ${crop.area} قيراط`
      };

      // 4. Optional Financial Revenue Record
      let updatedFinancial = prev.financialTransactions || [];
      if (saleRevenue && saleRevenue > 0) {
        const categoryMap: Record<CropType, FinancialCategory> = {
          wheat: 'wheat_sales',
          corn: 'corn_sales',
          potato: 'potato_sales',
          beans: 'beans_sales',
          alfalfa: 'alfalfa_sales'
        };
        const finTx: FinancialTransaction = {
          id: `fin_h_${Date.now()}`,
          type: 'income',
          category: categoryMap[crop.cropType] || 'other',
          amount: saleRevenue,
          date: new Date().toISOString(),
          notes: `${isPartialCut ? 'عائد حشة' : 'عائد حصاد'} ${cropNameAr} (${yieldQuantity} كجم)`
        };
        updatedFinancial = [finTx, ...updatedFinancial];
      }

      // 5. Archive Crop / Cut in History
      const archivedEntry = {
        ...crop,
        harvestDate: new Date().toISOString(),
        yieldQuantity,
        isPartialCut
      };

      const updatedPastSeasons = [...(prev.pastSeasons || []), archivedEntry];

      // 6. Either keep crop active (for partial alfalfa cut) or remove & archive full season
      const updatedPlantedCrops = isPartialCut
        ? prev.plantedCrops
        : prev.plantedCrops.filter(c => c.id !== cropId);

      const updatedTasks = isPartialCut
        ? prev.tasks.map(t => (taskIdToComplete && t.id === taskIdToComplete ? { ...t, status: 'completed' as const } : t))
        : prev.tasks.filter(t => t.plantedCropId !== cropId);

      return {
        ...prev,
        inventory: newInventory,
        transactions: [newTransaction, ...prev.transactions],
        financialTransactions: updatedFinancial,
        plantedCrops: updatedPlantedCrops,
        tasks: updatedTasks,
        pastSeasons: updatedPastSeasons
      };
    });
  }, []);

  const exportBackup = useCallback(() => {
    const dataStr = JSON.stringify(state);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `مزرعتي_نسخة_احتياطية_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }, [state]);

  const importBackup = useCallback((jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed && typeof parsed === 'object' && parsed.version) {
        if (!parsed.pastSeasons) parsed.pastSeasons = [];
        if (!parsed.feedingLogs) parsed.feedingLogs = [];
        if (!parsed.milkLogs) parsed.milkLogs = [];
        if (!parsed.breedingRecords) parsed.breedingRecords = [];
        if (!parsed.feedPrices) parsed.feedPrices = DEFAULT_FEED_PRICES;
        if (!parsed.defaultMilkPrice) parsed.defaultMilkPrice = 28;
        if (!parsed.inventory || !Array.isArray(parsed.inventory)) {
          parsed.inventory = BASE_INVENTORY_ITEMS;
        } else {
          BASE_INVENTORY_ITEMS.forEach(baseItem => {
            if (!parsed.inventory.find((i: any) => i.id === baseItem.id)) {
              parsed.inventory.push({ ...baseItem });
            }
          });
        }
        parsed.cropBestPractices = AGRI_REFERENCE;
        parsed.version = CURRENT_VERSION;
        setState(parsed);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return true;
      }
      return false;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  }, []);

  const resetData = useCallback(() => {
    const cleanState: FarmState = {
      ...initialState,
      seasons: [
        { id: 's1', name: 'Current Season', nameAr: 'الموسم الحالي', startDate: new Date().toISOString() }
      ],
      cropBestPractices: AGRI_REFERENCE,
      feedPrices: { ...DEFAULT_FEED_PRICES }
    };
    setState(cleanState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanState, null, 2));
  }, []);

  const toggleFeedingLog = useCallback((category: 'cattle' | 'small', timeSlot: 'morning' | 'evening') => {
    setState(prev => {
      const today = new Date().toISOString().split('T')[0];
      const logs = prev.feedingLogs || [];
      const existingIndex = logs.findIndex(l => l.date === today && l.timeSlot === timeSlot && l.animalCategory === category);
      
      let newLogs = [...logs];
      if (existingIndex > -1) {
        newLogs.splice(existingIndex, 1);
      } else {
        newLogs.push({
          id: `feed_${Date.now()}`,
          date: today,
          timeSlot,
          animalCategory: category
        });
      }
      
      return { ...prev, feedingLogs: newLogs };
    });
  }, []);

  const startVetProgram = useCallback((category: 'cattle' | 'small' | 'all') => {
    import('../data/vetReference').then(({ VET_REFERENCE }) => {
      setState(prev => {
        const newTasks: Task[] = [];
        const baseDate = new Date();
        
        VET_REFERENCE.forEach(vetMilestone => {
          if (category === 'all' || vetMilestone.animalCategory === 'all' || vetMilestone.animalCategory === category) {
            newTasks.push({
              id: `v_${Date.now()}_${vetMilestone.id}`,
              livestockCategory: vetMilestone.animalCategory === 'all' ? category : vetMilestone.animalCategory,
              title: vetMilestone.title,
              titleAr: vetMilestone.titleAr,
              dueDate: addDays(baseDate, vetMilestone.daysAfterTrigger).toISOString(),
              type: vetMilestone.type,
              status: 'pending'
            });
          }
        });

        // Filter out existing pending tasks of the same title to avoid duplicates
        const updatedTasks = prev.tasks.filter(t => 
          !(t.status === 'pending' && t.livestockCategory && VET_REFERENCE.some(v => v.titleAr === t.titleAr))
        );

        return {
          ...prev,
          tasks: [...updatedTasks, ...newTasks]
        };
      });
    });
  }, []);

  // --- Milk Production & Feed Cost Logic ---

  const recordMilkLog = useCallback((
    dateStr: string,
    morningLiters: number,
    eveningLiters: number,
    pricePerLiter?: number,
    alsoRecordFinance?: boolean
  ) => {
    const total = morningLiters + eveningLiters;
    setState(prev => {
      const existingLogs = prev.milkLogs || [];
      const existingIdx = existingLogs.findIndex(m => m.date === dateStr);
      const updatedLogs = [...existingLogs];

      const newEntry: MilkLog = {
        id: existingIdx >= 0 ? existingLogs[existingIdx].id : `milk_${Date.now()}`,
        date: dateStr,
        morningLiters,
        eveningLiters,
        pricePerLiter
      };

      if (existingIdx >= 0) {
        updatedLogs[existingIdx] = newEntry;
      } else {
        updatedLogs.unshift(newEntry);
      }

      updatedLogs.sort((a, b) => b.date.localeCompare(a.date));

      let updatedFinancial = prev.financialTransactions || [];
      if (alsoRecordFinance && pricePerLiter && pricePerLiter > 0 && total > 0) {
        const revenue = parseFloat((total * pricePerLiter).toFixed(2));
        updatedFinancial = [
          {
            id: `fin_milk_${Date.now()}`,
            type: 'income',
            category: 'milk_sales',
            amount: revenue,
            date: new Date().toISOString(),
            notes: `مبيعات ألبان يوم ${dateStr} (${total.toFixed(1)} لتر × ${pricePerLiter} ج.م)`
          },
          ...updatedFinancial
        ];
      }

      return {
        ...prev,
        milkLogs: updatedLogs,
        financialTransactions: updatedFinancial,
        defaultMilkPrice: pricePerLiter && pricePerLiter > 0 ? pricePerLiter : prev.defaultMilkPrice
      };
    });
  }, []);

  const updateFeedPrices = useCallback((prices: Record<string, number>) => {
    setState(prev => ({
      ...prev,
      feedPrices: { ...(prev.feedPrices || DEFAULT_FEED_PRICES), ...prices }
    }));
  }, []);

  // --- Breeding, Pregnancy & Calving Logic ---

  const addBreedingRecord = useCallback((
    nameAr: string,
    species: LivestockType,
    inseminationDateStr: string,
    notes?: string
  ) => {
    const gestationDays = species === 'buffalo' ? 310 : species === 'cow' ? 283 : 150;
    const dryOffBeforeCalving = species === 'buffalo' || species === 'cow' ? 60 : 45;

    const inseminationObj = parseLocalDate(inseminationDateStr);
    const calvingObj = addDays(inseminationObj, gestationDays);
    const dryOffObj = addDays(calvingObj, -dryOffBeforeCalving);
    const colostrumObj = addDays(calvingObj, 1);

    const recordId = `br_${Date.now()}`;
    const newRecord: BreedingRecord = {
      id: recordId,
      nameAr: nameAr.trim(),
      species,
      inseminationDate: format(inseminationObj, 'yyyy-MM-dd'),
      dryOffDate: format(dryOffObj, 'yyyy-MM-dd'),
      expectedCalvingDate: format(calvingObj, 'yyyy-MM-dd'),
      status: 'pregnant',
      notes: notes?.trim() || undefined
    };

    const todayStart = startOfDay(new Date());
    const category: 'cattle' | 'small' = species === 'buffalo' || species === 'cow' ? 'cattle' : 'small';

    const newTasks: Task[] = [
      {
        id: `t_breed_${recordId}_dry`,
        livestockCategory: category,
        title: `Dry-off before calving: ${nameAr}`,
        titleAr: `تجفيف (وقف الحليب قبل الولادة): ${nameAr}`,
        dueDate: dryOffObj.toISOString(),
        type: 'other',
        status: startOfDay(dryOffObj) < todayStart ? 'completed' : 'pending'
      },
      {
        id: `t_breed_${recordId}_calve`,
        livestockCategory: category,
        title: `Expected calving: ${nameAr}`,
        titleAr: `موعد الولادة المتوقع: ${nameAr}`,
        dueDate: calvingObj.toISOString(),
        type: 'other',
        status: 'pending'
      },
      {
        id: `t_breed_${recordId}_newborn`,
        livestockCategory: category,
        title: `Newborn colostrum & care: ${nameAr}`,
        titleAr: `رعاية المولود وتقديم السرسوب وتحصين: ${nameAr}`,
        dueDate: colostrumObj.toISOString(),
        type: 'vaccination',
        status: 'pending'
      }
    ];

    setState(prev => ({
      ...prev,
      breedingRecords: [newRecord, ...(prev.breedingRecords || [])],
      tasks: [...prev.tasks, ...newTasks]
    }));
  }, []);

  const markBreedingCalved = useCallback((recordId: string) => {
    setState(prev => ({
      ...prev,
      breedingRecords: (prev.breedingRecords || []).map(r =>
        r.id === recordId ? { ...r, status: 'calved' } : r
      ),
      tasks: prev.tasks.map(t =>
        t.id.startsWith(`t_breed_${recordId}_`) && !t.id.endsWith('_newborn')
          ? { ...t, status: 'completed' }
          : t
      )
    }));
  }, []);

  const deleteBreedingRecord = useCallback((recordId: string) => {
    setState(prev => ({
      ...prev,
      breedingRecords: (prev.breedingRecords || []).filter(r => r.id !== recordId),
      tasks: prev.tasks.filter(t => !t.id.startsWith(`t_breed_${recordId}_`))
    }));
  }, []);

  // --- Local File Sync Controls ---

  const linkNewBackupFile = useCallback(async () => {
    setFileSyncError(null);
    const serialized = JSON.stringify(state, null, 2);
    const suggestedName = `مزرعتي_حفظ_تلقائي.json`;
    const { result, handle } = await pickAndLinkNewFile(serialized, suggestedName);

    if (result.ok && handle) {
      setLinkedFileHandle(handle);
      setPendingHandle(null);
      setLinkedFileName(handle.name);
      setLinkedFileNeedsPermission(false);
      setLastFileSavedAt(new Date().toISOString());
      return true;
    }

    if (result.message) {
      setFileSyncError(result.message);
    }
    return false;
  }, [state]);

  const linkExistingBackupFile = useCallback(async () => {
    setFileSyncError(null);
    const { result, handle } = await pickAndLinkExistingFile();

    if (result.ok && handle) {
      let imported = false;
      if (result.content) {
        try {
          const parsed = JSON.parse(result.content);
          if (parsed && typeof parsed === 'object' && parsed.version) {
            if (!parsed.pastSeasons) parsed.pastSeasons = [];
            if (!parsed.feedingLogs) parsed.feedingLogs = [];
            if (!parsed.milkLogs) parsed.milkLogs = [];
            if (!parsed.breedingRecords) parsed.breedingRecords = [];
            if (!parsed.feedPrices) parsed.feedPrices = DEFAULT_FEED_PRICES;
            if (!parsed.defaultMilkPrice) parsed.defaultMilkPrice = 28;
            parsed.cropBestPractices = AGRI_REFERENCE;
            parsed.version = CURRENT_VERSION;
            setState(parsed);
            imported = true;
          }
        } catch {
          // Empty or uninitialized file — overwrite with current state
        }
      }

      if (!imported) {
        await writeToLinkedFile(handle, JSON.stringify(state, null, 2));
      }

      setLinkedFileHandle(handle);
      setPendingHandle(null);
      setLinkedFileName(handle.name);
      setLinkedFileNeedsPermission(false);
      setLastFileSavedAt(new Date().toISOString());
      return true;
    }

    if (result.message) {
      setFileSyncError(result.message);
    }
    return false;
  }, [state]);

  const reconnectLinkedFile = useCallback(async () => {
    setFileSyncError(null);
    const target = pendingHandle || (await getSavedFileHandle());
    if (!target) return false;

    const granted = await verifyFilePermission(target, true);
    if (granted) {
      const serialized = JSON.stringify(state, null, 2);
      await writeToLinkedFile(target, serialized);
      setLinkedFileHandle(target);
      setPendingHandle(null);
      setLinkedFileName(target.name);
      setLinkedFileNeedsPermission(false);
      setLastFileSavedAt(new Date().toISOString());
      return true;
    }

    setFileSyncError('لم يتم السماح بالكتابة على الملف. حاول مرة أخرى أو اختر ملفاً آخر.');
    return false;
  }, [pendingHandle, state]);

  const unlinkBackupFile = useCallback(async () => {
    await clearSavedFileHandle();
    setLinkedFileHandle(null);
    setPendingHandle(null);
    setLinkedFileName(null);
    setLinkedFileNeedsPermission(false);
    setFileSyncError(null);
    setLastFileSavedAt(null);
  }, []);

  return {
    state,
    plantCrop,
    updatePlantedCropSowingDate,
    deletePlantedCrop,
    postponeTask,
    completeTask,
    calculateDailyFeedNeeds,
    calculateFeedPurchasesNeeded,
    updateLivestockCount,
    updateLivestockParams,
    addLivestock,
    deleteLivestock,
    calculateDynamicFeed,
    consumeDailyFeed,
    updateCropMilestone,
    addInventoryTransaction,
    addFinancialTransaction,
    updateFinancialTransaction,
    deleteFinancialTransaction,
    harvestCrop,
    handleTaskDelay,
    exportBackup,
    importBackup,
    resetData,
    toggleFeedingLog,
    startVetProgram,
    recordMilkLog,
    updateFeedPrices,
    addBreedingRecord,
    markBreedingCalved,
    deleteBreedingRecord,
    linkedFileName,
    linkedFileNeedsPermission,
    fileSyncSupported,
    fileSyncError,
    lastFileSavedAt,
    linkNewBackupFile,
    linkExistingBackupFile,
    reconnectLinkedFile,
    unlinkBackupFile
  };
};

export const resetDataState = () => {
  return initialState;
};
