'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { DailyEntry, Partner, IncomeSource, ExpenseItem } from '@/lib/types';
import { getDailyEntry, upsertDailyEntry, getPartners, createPartnerNote } from '@/lib/supabase';
import { formatDate, formatDisplayDate, formatCurrency } from '@/lib/utils';
import { Save, Check, Minus, Plus, X, Briefcase, User, TrendingUp } from 'lucide-react';

// Mock user ID for MVP - replace with actual auth later
const MOCK_USER_ID = 'mock-user-id';

export default function EntryPage() {
  const [date, setDate] = useState(formatDate(new Date()));
  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>([]);
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([]);
  const [notes, setNotes] = useState('');
  const [partnerNotes, setPartnerNotes] = useState<{ [key: string]: string }>({});
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Calculate totals
  const totalIncome = incomeSources.reduce((sum, source) => sum + source.amount, 0);
  const totalExpenses = expenseItems.reduce((sum, item) => sum + item.amount, 0);
  const businessExpenses = expenseItems.filter(e => e.category === 'business').reduce((sum, item) => sum + item.amount, 0);
  const personalExpenses = expenseItems.filter(e => e.category === 'personal').reduce((sum, item) => sum + item.amount, 0);
  const netResult = totalIncome - totalExpenses;

  useEffect(() => {
    loadPartners();
  }, []);

  useEffect(() => {
    loadEntry();
  }, [date]);

  const loadPartners = async () => {
    try {
      const data = await getPartners(MOCK_USER_ID);
      setPartners(data);
    } catch (error) {
      console.error('Error loading partners:', error);
    }
  };

  const loadEntry = async () => {
    setLoading(true);
    try {
      const entry = await getDailyEntry(MOCK_USER_ID, date);
      if (entry) {
        // For now, convert single income/expense to itemized format
        // In future, load from income_sources and expense_items tables
        setIncomeSources(entry.income > 0 ? [{ id: 'temp', source: 'Main', amount: entry.income }] : []);
        setExpenseItems(entry.expenses > 0 ? [{ id: 'temp', category: 'business', type: 'Other', amount: entry.expenses }] : []);
        setNotes(entry.notes || '');
        setPartnerNotes({});
      } else {
        setIncomeSources([]);
        setExpenseItems([]);
        setNotes('');
        setPartnerNotes({});
      }
    } catch (error) {
      console.error('Error loading entry:', error);
      setIncomeSources([]);
      setExpenseItems([]);
      setNotes('');
      setPartnerNotes({});
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    
    try {
      const entry: DailyEntry = {
        user_id: MOCK_USER_ID,
        date,
        income: totalIncome,
        expenses: totalExpenses,
        net: netResult,
        notes: notes.trim() || undefined,
      };

      const savedEntry = await upsertDailyEntry(entry);

      if (savedEntry?.id) {
        for (const [partnerId, note] of Object.entries(partnerNotes)) {
          if (note.trim()) {
            try {
              await createPartnerNote({
                partner_id: partnerId,
                daily_entry_id: savedEntry.id,
                note: note.trim(),
              });
            } catch (error) {
              console.error('Error saving partner note:', error);
            }
          }
        }
      }

      setSaved(true);
      
      // Clean up fields after successful save
      setIncomeSources([]);
      setExpenseItems([]);
      setNotes('');
      setPartnerNotes({});
      // Date stays as today (or user can change it)
      
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Failed to save entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const addIncomeSource = () => {
    setIncomeSources([...incomeSources, { id: `temp_${Date.now()}`, source: '', amount: 0 }]);
  };

  const updateIncomeSource = (id: string | undefined, field: 'source' | 'amount', value: string | number) => {
    setIncomeSources(incomeSources.map(source => 
      source.id === id ? { ...source, [field]: value } : source
    ));
  };

  const removeIncomeSource = (id: string | undefined) => {
    setIncomeSources(incomeSources.filter(source => source.id !== id));
  };

  const addExpenseItem = (category: 'business' | 'personal') => {
    setExpenseItems([...expenseItems, { id: `temp_${Date.now()}`, category, type: '', amount: 0 }]);
  };

  const updateExpenseItem = (id: string | undefined, field: 'type' | 'amount', value: string | number) => {
    setExpenseItems(expenseItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const removeExpenseItem = (id: string | undefined) => {
    setExpenseItems(expenseItems.filter(item => item.id !== id));
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-2xl">
          <div className="text-neutral-500">Loading...</div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl w-full">
        <div className="mb-6 md:mb-10">
          <h1 className="text-2xl md:text-4xl font-light text-neutral-900 mb-1 md:mb-2">Daily Entry</h1>
          <p className="text-xs md:text-base text-neutral-500">Record your income, expenses, and notes for {formatDisplayDate(date)}</p>
        </div>

        <div className="space-y-6 md:space-y-8">
          {/* Date Selector */}
          <div>
            <label htmlFor="date" className="block text-xs font-medium text-neutral-500 mb-2 uppercase tracking-wide">
              Date
            </label>
            <input
              type="date"
              id="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-0 py-2 border-0 border-b-2 border-neutral-300 focus:outline-none focus:border-primary-500 bg-transparent text-lg transition-colors"
            />
          </div>

          {/* Income Section */}
          <div className="py-6 border-y border-neutral-200">
            <div className="flex items-center justify-between mb-4">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center">
                   <TrendingUp className="text-green-600" size={20} />
                 </div>
                 <div>
                   <label className="block text-xs md:text-sm text-neutral-600">Income</label>
                   <p className="text-lg md:text-2xl font-light text-neutral-900 mt-1">{formatCurrency(totalIncome)}</p>
                 </div>
               </div>
              <button
                onClick={addIncomeSource}
                className="px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-smooth flex items-center gap-1.5"
              >
                <Plus size={16} />
                Add Source
              </button>
            </div>

            {/* Income Sources List */}
            <div className="space-y-3 mt-4">
              {incomeSources.map((source, index) => (
                <div key={source.id || index} className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
                  <input
                    type="text"
                    value={source.source}
                    onChange={(e) => updateIncomeSource(source.id, 'source', e.target.value)}
                    placeholder="Source (e.g., Freelance, Consulting)"
                    className="flex-1 px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={source.amount || ''}
                    onChange={(e) => updateIncomeSource(source.id, 'amount', parseFloat(e.target.value) || 0)}
                    placeholder="Amount"
                    className="w-32 px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white text-sm"
                  />
                  {incomeSources.length > 1 && (
                    <button
                      onClick={() => removeIncomeSource(source.id)}
                      className="p-2 text-neutral-400 hover:text-red-600 transition-smooth"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
              ))}
              {incomeSources.length === 0 && (
                <p className="text-sm text-neutral-400 text-center py-2">No income sources added</p>
              )}
            </div>
          </div>

          {/* Expenses Section */}
          <div className="py-6 border-y border-neutral-200 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                  <Minus className="text-red-600" size={20} />
                </div>
                 <div>
                   <label className="block text-xs md:text-sm text-neutral-600">Total Expenses</label>
                   <p className="text-lg md:text-2xl font-light text-neutral-900 mt-1">{formatCurrency(totalExpenses)}</p>
                 </div>
              </div>
            </div>

            {/* Business Expenses */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Briefcase className="text-blue-600" size={18} />
                  <span className="text-sm font-medium text-neutral-700">Business</span>
                   <span className="text-sm text-neutral-500">({formatCurrency(businessExpenses)})</span>
                </div>
                <button
                  onClick={() => addExpenseItem('business')}
                  className="px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-smooth flex items-center gap-1.5"
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>
              <div className="space-y-2 ml-7">
                {expenseItems.filter(e => e.category === 'business').map((item, index) => (
                  <div key={item.id || index} className="flex items-center gap-3 p-2 bg-blue-50 rounded">
                    <input
                      type="text"
                      value={item.type}
                      onChange={(e) => updateExpenseItem(item.id, 'type', e.target.value)}
                      placeholder="Type (e.g., Rent, Ads, Tools)"
                      className="flex-1 px-3 py-1.5 border border-blue-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.amount || ''}
                      onChange={(e) => updateExpenseItem(item.id, 'amount', parseFloat(e.target.value) || 0)}
                      placeholder="Amount"
                      className="w-28 px-3 py-1.5 border border-blue-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                    />
                    <button
                      onClick={() => removeExpenseItem(item.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 transition-smooth"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Personal Expenses */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <User className="text-purple-600" size={18} />
                  <span className="text-sm font-medium text-neutral-700">Personal</span>
                   <span className="text-sm text-neutral-500">({formatCurrency(personalExpenses)})</span>
                </div>
                <button
                  onClick={() => addExpenseItem('personal')}
                  className="px-3 py-1.5 text-sm bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-smooth flex items-center gap-1.5"
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>
              <div className="space-y-2 ml-7">
                {expenseItems.filter(e => e.category === 'personal').map((item, index) => (
                  <div key={item.id || index} className="flex items-center gap-3 p-2 bg-purple-50 rounded">
                    <input
                      type="text"
                      value={item.type}
                      onChange={(e) => updateExpenseItem(item.id, 'type', e.target.value)}
                      placeholder="Type (e.g., Food, Transport, Shopping)"
                      className="flex-1 px-3 py-1.5 border border-purple-200 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.amount || ''}
                      onChange={(e) => updateExpenseItem(item.id, 'amount', parseFloat(e.target.value) || 0)}
                      placeholder="Amount"
                      className="w-28 px-3 py-1.5 border border-purple-200 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-sm"
                    />
                    <button
                      onClick={() => removeExpenseItem(item.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 transition-smooth"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Net Result */}
          <div className="pt-4 pb-6 border-b border-neutral-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-500">Net Result</span>
              <span className={`text-xl md:text-3xl font-light ${netResult >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(netResult)}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-xs font-medium text-neutral-500 mb-3 uppercase tracking-wide">
              Daily Notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white text-neutral-900 placeholder:text-neutral-400 transition-smooth resize-none"
              placeholder="General thoughts, problems, decisions..."
            />
          </div>

          {/* Partner Notes */}
          {partners.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-3 uppercase tracking-wide">
                Partner Notes
              </label>
              <div className="space-y-4">
                {partners.map((partner) => (
                  <div key={partner.id}>
                    <label
                      htmlFor={`partner-${partner.id}`}
                      className="block text-sm text-neutral-600 mb-2"
                    >
                      {partner.name}
                    </label>
                    <textarea
                      id={`partner-${partner.id}`}
                      value={partnerNotes[partner.id || ''] || ''}
                      onChange={(e) =>
                        setPartnerNotes({ ...partnerNotes, [partner.id || '']: e.target.value })
                      }
                      rows={3}
                      className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white text-neutral-900 placeholder:text-neutral-400 transition-smooth resize-none"
                      placeholder={`Note about ${partner.name}...`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Save Button */}
          <div className="pt-6">
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full px-6 py-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-smooth disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg font-medium"
            >
              {saved ? (
                <>
                  <Check size={22} />
                  Saved!
                </>
              ) : (
                <>
                  <Save size={22} />
                  {saving ? 'Saving...' : 'Save Entry'}
                </>
              )}
            </button>
            {saved && (
              <p className="mt-3 text-center text-sm text-green-600">Entry saved successfully</p>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
