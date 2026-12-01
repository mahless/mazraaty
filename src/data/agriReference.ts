import { CropBestPractice } from '../types';

/**
 * البيانات العلمية المعتمدة للري والتسميد في التربة الطينية القديمة جيدة الصرف (الدلتا - المنوفية)
 * المصدر: نشرات مركز البحوث الزراعية (ARC) ومديرية الزراعة بالمنوفية
 */
export const AGRI_REFERENCE: CropBestPractice[] = [
  {
    cropType: 'wheat',
    nameAr: 'القمح',
    milestones: [
      { id: 'w_1', title: 'Prepare & Base Phosphate', titleAr: 'تجهيز الأرض والزراعة (متوسط 20 نوفمبر)', daysAfterSowing: 0, type: 'fertilization', fertilizerInfo: { type: 'سوبر فوسفات أحادي 15%', amountPerFeddanKg: 100 } },
      { id: 'w_2', title: 'Starter Nitrogen', titleAr: 'الدفعة التنشيطية (عند الزراعة)', daysAfterSowing: 1, type: 'fertilization', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 50 } },
      { id: 'w_3', title: 'Mohaya Irrigation & Fert', titleAr: 'رية المحاياة والتفريع (الدفعة الثانية)', daysAfterSowing: 23, type: 'irrigation', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 90 } },
      { id: 'w_4', title: 'Second Irrigation & Fert', titleAr: 'الرية الثانية (طرد السنابل) والدفعة الأخيرة', daysAfterSowing: 53, type: 'irrigation', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 85 } },
      { id: 'w_5', title: 'Third Irrigation', titleAr: 'الرية الثالثة (تكوين وامتلاء الحبوب)', daysAfterSowing: 85, type: 'irrigation' },
      { id: 'w_6', title: 'Fourth Irrigation', titleAr: 'الرية الرابعة (الفطام قبل الحصاد بـ 20 يوماً)', daysAfterSowing: 120, type: 'irrigation' },
      { id: 'w_7', title: 'Harvest', titleAr: 'الحصاد (متوسط 150 يوماً)', daysAfterSowing: 150, type: 'harvest' }
    ]
  },
  {
    cropType: 'corn',
    nameAr: 'الذرة الشامية',
    milestones: [
      { id: 'c_1', title: 'Sowing', titleAr: 'تجهيز الأرض ورية الزراعة (أواخر مايو)', daysAfterSowing: 0, type: 'irrigation', fertilizerInfo: { type: 'سوبر فوسفات أحادي 15%', amountPerFeddanKg: 150 } },
      { id: 'c_2', title: 'Thinning & First Fert', titleAr: 'الخف ورية المحاياة (الدفعة الأولى)', daysAfterSowing: 21, type: 'fertilization', fertilizerInfo: { type: 'يوريا 46.5% (أو 180 كجم نترات)', amountPerFeddanKg: 130 } },
      { id: 'c_3', title: 'Second Irrigation & Fert', titleAr: 'الرية الثانية والدفعة الأخيرة (قبل التزهير)', daysAfterSowing: 35, type: 'irrigation', fertilizerInfo: { type: 'يوريا 46.5% (أو 180 كجم نترات)', amountPerFeddanKg: 130 } },
      { id: 'c_4', title: 'Third Irrigation', titleAr: 'الرية الثالثة', daysAfterSowing: 49, type: 'irrigation' },
      { id: 'c_5', title: 'Fourth Irrigation', titleAr: 'الرية الرابعة (مرحلة التزهير)', daysAfterSowing: 63, type: 'irrigation' },
      { id: 'c_6', title: 'Fifth Irrigation', titleAr: 'الرية الخامسة (امتلاء الحبوب)', daysAfterSowing: 78, type: 'irrigation' },
      { id: 'c_7', title: 'Harvest', titleAr: 'الحصاد للحبوب (متوسط 115 يوماً أو 90 يوماً للسيلاج)', daysAfterSowing: 115, type: 'harvest' }
    ]
  },
  {
    cropType: 'potato',
    nameAr: 'البطاطس',
    milestones: [
      { id: 'p_1', title: 'Sowing & Base Fert', titleAr: 'الزراعة والخدمة (فوسفات + كبريت زراعي)', daysAfterSowing: 0, type: 'fertilization', fertilizerInfo: { type: 'سوبر فوسفات أحادي + كبريت زراعي', amountPerFeddanKg: 350 } },
      { id: 'p_2', title: 'Mohaya Irrig & Starter N', titleAr: 'رية المحاياة (الدفعة الأولى آزوت)', daysAfterSowing: 19, type: 'irrigation', fertilizerInfo: { type: 'سلفات نشادر 20.5% (يُمنع اليوريا)', amountPerFeddanKg: 150 } },
      { id: 'p_3', title: 'Hoeing & Nitrogen', titleAr: 'العزيق والترديم وتسميد الآزوت', daysAfterSowing: 33, type: 'fertilization', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 150 } },
      { id: 'p_4', title: 'Third Irrig & Potassium', titleAr: 'الرية الثالثة وتحجيم الدرنات', daysAfterSowing: 45, type: 'irrigation', fertilizerInfo: { type: 'سلفات بوتاسيوم 50%', amountPerFeddanKg: 75 } },
      { id: 'p_5', title: 'Fourth Irrig & Hilling', titleAr: 'الرية الرابعة وتغطية الدرنات', daysAfterSowing: 60, type: 'irrigation', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 100 } },
      { id: 'p_6', title: 'Final Potassium', titleAr: 'دفعة بوتاسيوم ختامية لصلابة الدرنات', daysAfterSowing: 75, type: 'fertilization', fertilizerInfo: { type: 'سلفات بوتاسيوم 50%', amountPerFeddanKg: 50 } },
      { id: 'p_7', title: 'Stop Irrigation', titleAr: 'وقف الري (التصويم قبل التقليع بـ 15 يوماً)', daysAfterSowing: 95, type: 'irrigation' },
      { id: 'p_8', title: 'Harvest', titleAr: 'الحصاد والتقليع (متوسط 110 أيام)', daysAfterSowing: 110, type: 'harvest' }
    ]
  },
  {
    cropType: 'alfalfa',
    nameAr: 'البرسيم المسقاوي',
    milestones: [
      { id: 'a_1', title: 'Sowing & Phos Fert', titleAr: 'الزراعة والتجهيز (أواخر أكتوبر)', daysAfterSowing: 0, type: 'fertilization', fertilizerInfo: { type: 'سوبر فوسفات أحادي 15%', amountPerFeddanKg: 175 } },
      { id: 'a_2', title: 'Mohaya Irrigation', titleAr: 'رية المحاياة وجرعة تنشيطية', daysAfterSowing: 9, type: 'irrigation', fertilizerInfo: { type: 'نترات نشادر 33.5% (جرعة تنشيطية)', amountPerFeddanKg: 50 } },
      { id: 'a_3', title: 'First Cut', titleAr: 'الحشة الأولى (يُخلط بالتبن لتجنب النفاخ)', daysAfterSowing: 55, type: 'harvest' },
      { id: 'a_4', title: 'Post-Cut Irrigation', titleAr: 'ري بعد الحشة الأولى', daysAfterSowing: 61, type: 'irrigation' },
      { id: 'a_5', title: 'Second Cut', titleAr: 'الحشة الثانية', daysAfterSowing: 88, type: 'harvest' },
      { id: 'a_6', title: 'Post-Second Cut Irrig', titleAr: 'ري بعد الحشة الثانية', daysAfterSowing: 94, type: 'irrigation' },
      { id: 'a_7', title: 'Third Cut', titleAr: 'الحشة الثالثة', daysAfterSowing: 121, type: 'harvest' },
      { id: 'a_8', title: 'Post-Third Cut Irrig', titleAr: 'ري بعد الحشة الثالثة', daysAfterSowing: 127, type: 'irrigation' },
      { id: 'a_9', title: 'Fourth Cut', titleAr: 'الحشة الرابعة', daysAfterSowing: 155, type: 'harvest' },
      { id: 'a_10', title: 'Final Cut/Seed', titleAr: 'الحشة الخامسة / ترك للرباية', daysAfterSowing: 185, type: 'harvest' }
    ]
  },
  {
    cropType: 'beans',
    nameAr: 'الفاصوليا البيضاء',
    milestones: [
      { id: 'b_1', title: 'Sowing & Base Fert', titleAr: 'تجهيز الأرض والتلقيح البكتيري (العقدين)', daysAfterSowing: 0, type: 'fertilization', fertilizerInfo: { type: 'سوبر فوسفات أحادي 15%', amountPerFeddanKg: 200 } },
      { id: 'b_2', title: 'Mohaya Irrigation', titleAr: 'رية المحاياة والعزيق (الدفعة الأولى)', daysAfterSowing: 22, type: 'irrigation', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 100 } },
      { id: 'b_3', title: 'Second Irrigation', titleAr: 'الرية الثانية (بداية التزهير)', daysAfterSowing: 36, type: 'irrigation', fertilizerInfo: { type: 'نترات نشادر 33.5%', amountPerFeddanKg: 75 } },
      { id: 'b_4', title: 'Third Irrigation', titleAr: 'الرية الثالثة (تكوين القرون) + البوتاسيوم', daysAfterSowing: 50, type: 'irrigation', fertilizerInfo: { type: 'سلفات بوتاسيوم 50%', amountPerFeddanKg: 50 } },
      { id: 'b_5', title: 'Fourth Irrigation', titleAr: 'الرية الرابعة (امتلاء القرون - باعتدال)', daysAfterSowing: 68, type: 'irrigation' },
      { id: 'b_6', title: 'Harvest', titleAr: 'الحصاد وتقليع الفاصوليا الجافة (متوسط 110 أيام)', daysAfterSowing: 110, type: 'harvest' }
    ]
  }
];
