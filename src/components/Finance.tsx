import React, { useState, useMemo } from 'react';
import { useFarmContext } from '../context/FarmContext';
import { useBackHandler } from '../context/BackNavigationContext';
import { Wallet, TrendingUp, TrendingDown, ArrowDownToLine, ArrowUpFromLine, Receipt, Edit2, Trash2, Check, X, Filter } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { FinancialCategory, FinancialTransactionType, FinancialTransaction } from '../types';

export const Finance = () => {
  const { state, addFinancialTransaction, updateFinancialTransaction, deleteFinancialTransaction } = useFarmContext();
  const [type, setType] = useState<FinancialTransactionType>('expense');
  const [category, setCategory] = useState<FinancialCategory>('feed');
  const [amount, setAmount] = useState<number | ''>('');
  const [notes, setNotes] = useState('');

  // Filters
  const [filterType, setFilterType] = useState<'all' | FinancialTransactionType>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');

  // Inline Edit & Delete Confirm
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    type: FinancialTransactionType;
    category: FinancialCategory;
    amount: string;
    notes: string;
  }>({ type: 'expense', category: 'feed', amount: '', notes: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useBackHandler(editingId !== null, () => setEditingId(null));
  useBackHandler(confirmDeleteId !== null, () => setConfirmDeleteId(null));

  const handleAdd = () => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (numAmount > 0) {
      addFinancialTransaction(type, category, numAmount, notes);
      setAmount('');
      setNotes('');
    }
  };

  const transactions = state.financialTransactions || [];

  const availableMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    transactions.forEach(t => {
      if (t.date && t.date.length >= 7) {
        monthsSet.add(t.date.slice(0, 7));
      }
    });
    return Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (filterMonth !== 'all' && !t.date.startsWith(filterMonth)) return false;
      return true;
    });
  }, [transactions, filterType, filterMonth]);

  const totalIncome = filteredTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = filteredTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpense;

  // Profit breakdown by activity
  const cropIncomeCats: FinancialCategory[] = ['wheat_sales', 'corn_sales', 'potato_sales', 'beans_sales', 'alfalfa_sales'];
  const cropIncome = filteredTransactions.filter(t => t.type === 'income' && cropIncomeCats.includes(t.category)).reduce((s, t) => s + t.amount, 0);
  const cropExpense = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'fertilizer').reduce((s, t) => s + t.amount, 0);
  const cropNet = cropIncome - cropExpense;

  const livestockIncome = filteredTransactions.filter(t => t.type === 'income' && t.category === 'milk_sales').reduce((s, t) => s + t.amount, 0);
  const livestockExpense = filteredTransactions.filter(t => t.type === 'expense' && t.category === 'feed').reduce((s, t) => s + t.amount, 0);
  const livestockNet = livestockIncome - livestockExpense;

  const otherIncome = filteredTransactions.filter(t => t.type === 'income' && !cropIncomeCats.includes(t.category) && t.category !== 'milk_sales').reduce((s, t) => s + t.amount, 0);
  const otherExpense = filteredTransactions.filter(t => t.type === 'expense' && t.category !== 'fertilizer' && t.category !== 'feed').reduce((s, t) => s + t.amount, 0);
  const otherNet = otherIncome - otherExpense;

  const categoryLabels: Record<FinancialCategory, string> = {
    feed: 'أعلاف',
    fertilizer: 'أسمدة ومبيدات',
    labor: 'عمالة',
    equipment: 'معدات وصيانة',
    wheat_sales: 'بيع قمح',
    corn_sales: 'بيع ذره',
    potato_sales: 'بيع بطاطس',
    beans_sales: 'بيع فاصوليا',
    alfalfa_sales: 'بيع برسيم',
    milk_sales: 'بيع ألبان',
    other: 'أخرى'
  };

  const startEdit = (tx: FinancialTransaction) => {
    setEditingId(tx.id);
    setConfirmDeleteId(null);
    setEditForm({
      type: tx.type,
      category: tx.category,
      amount: String(tx.amount),
      notes: tx.notes || ''
    });
  };

  const saveEdit = (id: string) => {
    const parsedAmt = parseFloat(editForm.amount);
    if (!parsedAmt || parsedAmt <= 0) return;
    updateFinancialTransaction(id, {
      type: editForm.type,
      category: editForm.category,
      amount: parsedAmt,
      notes: editForm.notes.trim() || undefined
    });
    setEditingId(null);
  };

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return format(new Date(y, (m || 1) - 1, 1), 'MMMM yyyy', { locale: ar });
  };

  return (
    <div className="space-y-8">
      {/* Summary Section */}
      <section className="space-y-4">
        <div className="py-2 px-1 flex items-center justify-between">
          <div>
            <p className="text-sm font-black text-blue-800 mb-1 opacity-80">
              {filterMonth === 'all' ? 'الرصيد الحالي (صافي الربح)' : `صافي ${formatMonthLabel(filterMonth)}`}
            </p>
            <p className={`text-4xl font-black ${balance >= 0 ? 'text-blue-900' : 'text-red-600'}`}>
              {balance.toLocaleString()} <span className="text-sm font-normal">ج.م</span>
            </p>
          </div>
          <Wallet className="w-9 h-9 text-blue-600" />
        </div>

        <div className="grid grid-cols-2 divide-x divide-x-reverse divide-emerald-100 border-t border-emerald-100 pt-3">
          <div className="px-2 py-1">
            <div className="flex items-center text-green-700 mb-1">
              <TrendingUp className="w-4 h-4 ml-1.5" />
              <h3 className="font-black text-xs">الإيرادات</h3>
            </div>
            <p className="text-xl font-black text-gray-800">{totalIncome.toLocaleString()} <span className="text-[10px] font-normal">ج.م</span></p>
          </div>

          <div className="px-3 py-1">
            <div className="flex items-center text-red-700 mb-1">
              <TrendingDown className="w-4 h-4 ml-1.5" />
              <h3 className="font-black text-xs">المصروفات</h3>
            </div>
            <p className="text-xl font-black text-gray-800">{totalExpense.toLocaleString()} <span className="text-[10px] font-normal">ج.م</span></p>
          </div>
        </div>

        {/* Activity Breakdown */}
        {transactions.length > 0 && (
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-emerald-100 border-t border-emerald-100 pt-3 text-center">
            <div className="px-1">
              <p className="text-[10px] font-bold text-gray-500">صافي المحاصيل</p>
              <p className={`text-sm font-black ${cropNet >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                {cropNet >= 0 ? '+' : ''}{cropNet.toLocaleString()}
              </p>
            </div>
            <div className="px-1">
              <p className="text-[10px] font-bold text-gray-500">الألبان والأعلاف</p>
              <p className={`text-sm font-black ${livestockNet >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                {livestockNet >= 0 ? '+' : ''}{livestockNet.toLocaleString()}
              </p>
            </div>
            <div className="px-1">
              <p className="text-[10px] font-bold text-gray-500">عمالة ومعدات</p>
              <p className={`text-sm font-black ${otherNet >= 0 ? 'text-gray-800' : 'text-red-600'}`}>
                {otherNet >= 0 ? '+' : ''}{otherNet.toLocaleString()}
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Add Transaction Form */}
      <section className="pt-4">
        <h3 className="text-xl font-black text-gray-800 mb-4 flex items-center px-1">
          <Receipt className="w-6 h-6 ml-2 text-indigo-600" />
          تسجيل حركة مالية
        </h3>
        
        <div className="space-y-5">
          <div className="flex gap-2">
            <button 
              onClick={() => { setType('income'); setCategory('wheat_sales'); }}
              className={`flex-1 py-3.5 rounded-2xl font-black text-sm flex items-center justify-center transition shadow-sm ${type === 'income' ? 'bg-green-600 text-white shadow-green-100' : 'bg-gray-50 text-gray-400 border border-gray-100'}`}
            >
              <ArrowDownToLine className="w-4 h-4 ml-2" /> إيراد
            </button>
            <button 
              onClick={() => { setType('expense'); setCategory('feed'); }}
              className={`flex-1 py-3.5 rounded-2xl font-black text-sm flex items-center justify-center transition shadow-sm ${type === 'expense' ? 'bg-red-600 text-white shadow-red-100' : 'bg-gray-50 text-gray-400 border border-gray-100'}`}
            >
              <ArrowUpFromLine className="w-4 h-4 ml-2" /> مصروف
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] text-gray-500 mr-2 font-black">المبلغ (ج.م)</label>
              <input 
                type="number" 
                min="0" 
                value={amount} 
                onChange={(e) => setAmount(e.target.value ? parseFloat(e.target.value) : '')}
                className="w-full p-3.5 border border-gray-200 bg-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-black text-indigo-900 text-lg shadow-sm"
                placeholder="0"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-gray-500 mr-2 font-black">التصنيف</label>
              <select 
                value={category} 
                onChange={(e) => setCategory(e.target.value as FinancialCategory)}
                className="w-full p-3.5 border border-gray-200 bg-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold shadow-sm"
              >
                {type === 'income' ? (
                  <>
                    <option value="wheat_sales">بيع قمح</option>
                    <option value="corn_sales">بيع ذره</option>
                    <option value="potato_sales">بيع بطاطس</option>
                    <option value="beans_sales">بيع فاصوليا</option>
                    <option value="alfalfa_sales">بيع برسيم</option>
                    <option value="milk_sales">بيع ألبان</option>
                    <option value="other">إيرادات أخرى</option>
                  </>
                ) : (
                  <>
                    <option value="feed">أعلاف</option>
                    <option value="fertilizer">أسمدة ومبيدات</option>
                    <option value="labor">عمالة</option>
                    <option value="equipment">معدات وصيانة</option>
                    <option value="other">مصروفات أخرى</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 mr-2 font-black">ملاحظات إضافية</label>
            <input 
              type="text" 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3.5 border border-gray-200 bg-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium shadow-sm"
              placeholder="وصف مختصر للحركة..."
            />
          </div>

          <button 
            onClick={handleAdd}
            disabled={!amount || amount <= 0}
            className="w-full py-4 bg-indigo-600 text-white rounded-[1.5rem] font-black text-xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-600/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            حفظ الحركة المالية
          </button>
        </div>
      </section>

      <div className="h-px bg-emerald-300 mx-2" />

      {/* Transaction History */}
      <section className="pt-4">
        <div className="flex flex-col gap-3 mb-4 px-1">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-gray-800">سجل الحركات المالية</h3>
            <span className="text-xs font-black text-indigo-700">{filteredTransactions.length} حركة</span>
          </div>

          {transactions.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-2.5 py-2">
                <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="w-full bg-transparent text-xs font-bold text-gray-700 outline-none"
                >
                  <option value="all">كل الحركات</option>
                  <option value="income">الإيرادات فقط</option>
                  <option value="expense">المصروفات فقط</option>
                </select>
              </div>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="bg-white border border-gray-200 rounded-xl px-2.5 py-2 text-xs font-bold text-gray-700 outline-none"
              >
                <option value="all">كل الشهور</option>
                {availableMonths.map(ym => (
                  <option key={ym} value={ym}>{formatMonthLabel(ym)}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="space-y-1">
          {filteredTransactions.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8 italic font-bold">لا توجد حركات مالية مطابقة.</p>
          ) : (
            filteredTransactions.map(tx => {
              const isEditing = editingId === tx.id;
              const isConfirmingDelete = confirmDeleteId === tx.id;

              return (
                <div key={tx.id} className="py-3.5 border-b border-gray-100 last:border-0 px-1 space-y-2">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={editForm.type}
                          onChange={(e) => {
                            const nextType = e.target.value as FinancialTransactionType;
                            setEditForm({
                              ...editForm,
                              type: nextType,
                              category: nextType === 'income' ? 'wheat_sales' : 'feed'
                            });
                          }}
                          className="p-2 bg-white border border-gray-200 rounded-lg text-xs font-bold"
                        >
                          <option value="income">إيراد</option>
                          <option value="expense">مصروف</option>
                        </select>
                        <select
                          value={editForm.category}
                          onChange={(e) => setEditForm({ ...editForm, category: e.target.value as FinancialCategory })}
                          className="p-2 bg-white border border-gray-200 rounded-lg text-xs font-bold"
                        >
                          {editForm.type === 'income' ? (
                            <>
                              <option value="wheat_sales">بيع قمح</option>
                              <option value="corn_sales">بيع ذره</option>
                              <option value="potato_sales">بيع بطاطس</option>
                              <option value="beans_sales">بيع فاصوليا</option>
                              <option value="alfalfa_sales">بيع برسيم</option>
                              <option value="milk_sales">بيع ألبان</option>
                              <option value="other">إيرادات أخرى</option>
                            </>
                          ) : (
                            <>
                              <option value="feed">أعلاف</option>
                              <option value="fertilizer">أسمدة ومبيدات</option>
                              <option value="labor">عمالة</option>
                              <option value="equipment">معدات وصيانة</option>
                              <option value="other">مصروفات أخرى</option>
                            </>
                          )}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="0"
                          value={editForm.amount}
                          onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                          className="p-2 bg-white border border-gray-200 rounded-lg text-sm font-black text-indigo-900"
                          placeholder="المبلغ"
                        />
                        <input
                          type="text"
                          value={editForm.notes}
                          onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                          className="p-2 bg-white border border-gray-200 rounded-lg text-xs font-medium"
                          placeholder="ملاحظات"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(tx.id)}
                          className="flex-1 py-2 bg-green-600 text-white rounded-lg text-xs font-black flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> حفظ التعديل
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg text-xs font-black flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> إلغاء
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2.5 rounded-xl shrink-0 ${tx.type === 'income' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                          {tx.type === 'income' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-black text-gray-800 text-base leading-tight">{categoryLabels[tx.category] || 'أخرى'}</p>
                          <p className="text-[10px] text-gray-400 font-bold">{format(parseISO(tx.date), 'dd MMM yyyy', { locale: ar })}</p>
                          {tx.notes && <p className="text-[10px] text-gray-500 mt-0.5 font-medium italic truncate">"{tx.notes}"</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className={`text-base font-black ${tx.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                          {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString()} <span className="text-[10px] font-normal">ج.م</span>
                        </div>
                        <button
                          onClick={() => startEdit(tx)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 transition"
                          title="تعديل"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setConfirmDeleteId(isConfirmingDelete ? null : tx.id);
                            setEditingId(null);
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-600 transition"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {isConfirmingDelete && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-black text-red-700">حذف هذه الحركة المالية نهائياً؟</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            deleteFinancialTransaction(tx.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-3 py-1 bg-red-600 text-white rounded-lg text-[11px] font-black"
                        >
                          نعم، احذف
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-[11px] font-black"
                        >
                          تراجع
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
