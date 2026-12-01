import { TaskType } from '../types';

export interface VetMilestone {
  id: string;
  titleAr: string;
  title: string;
  daysAfterTrigger: number;
  type: TaskType;
  animalCategory: 'cattle' | 'small' | 'all';
}

/**
 * جدول التحصينات البيطرية الدوري المعتمد
 * المصدر: الهيئة العامة للخدمات البيطرية ومديرية الطب البيطري بالمنوفية
 */
export const VET_REFERENCE: VetMilestone[] = [
  { id: 'v_1', title: 'FMD & RVF Vaccination', titleAr: 'تحصين الحمى القلاعية والوادي المتصدع', daysAfterTrigger: 10, type: 'vaccination', animalCategory: 'all' },
  { id: 'v_2', title: 'Deworming', titleAr: 'تجريع ديدان كبدية ومعوية', daysAfterTrigger: 30, type: 'other', animalCategory: 'all' },
  { id: 'v_3', title: 'Lumpy Skin Disease', titleAr: 'تحصين مرض الجلد العقدي (للأبقار والجاموس)', daysAfterTrigger: 45, type: 'vaccination', animalCategory: 'cattle' },
  { id: 'v_4', title: 'Sheep Pox & PPR', titleAr: 'تحصين الجدري وطاعون المجترات (للأغنام والماعز)', daysAfterTrigger: 60, type: 'vaccination', animalCategory: 'small' },
  { id: 'v_5', title: 'Enterotoxemia Vaccination', titleAr: 'تحصين التسمم المعوي (الكلوستريديا)', daysAfterTrigger: 75, type: 'vaccination', animalCategory: 'all' },
  { id: 'v_6', title: 'Periodic Deworming', titleAr: 'تجريع ديدان دوري', daysAfterTrigger: 120, type: 'other', animalCategory: 'all' },
  { id: 'v_7', title: 'FMD Booster', titleAr: 'جرعة تنشيطية: الحمى القلاعية (كل 4 أشهر)', daysAfterTrigger: 130, type: 'vaccination', animalCategory: 'all' },
  { id: 'v_8', title: 'RVF Booster', titleAr: 'جرعة تنشيطية: حمى الوادي المتصدع (كل 6 أشهر)', daysAfterTrigger: 190, type: 'vaccination', animalCategory: 'all' },
];
