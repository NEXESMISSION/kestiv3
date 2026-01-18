'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { DailyEntry, DashboardMetrics } from '@/lib/types';
import { getDailyEntries, getDailyEntry, upsertDailyEntry } from '@/lib/supabase';
import { calculateMetrics, formatCurrency, formatDate } from '@/lib/utils';
import { format, subDays, parseISO } from 'date-fns';
import { formatDate } from '@/lib/utils';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';

// Mock user ID for MVP - replace with actual auth later
const MOCK_USER_ID = 'mock-user-id';

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    todayIncome: 0,
    todayExpenses: 0,
    todayNet: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlyNet: 0,
  });
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [actualBalance, setActualBalance] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load last 30 days for dashboard display
      const startDate = format(subDays(new Date(), 30), 'yyyy-MM-dd');
      const recentEntries = await getDailyEntries(MOCK_USER_ID, startDate);
      setMetrics(calculateMetrics(recentEntries));
      
      // Load ALL entries for balance calculation
      const allEntries = await getDailyEntries(MOCK_USER_ID);
      setEntries(allEntries);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate expected balance (sum of all net from entries)
  const calculateExpectedBalance = () => {
    return entries.reduce((sum, entry) => sum + entry.net, 0);
  };

  const handleBalanceCheck = async () => {
    const actual = parseFloat(actualBalance);
    if (isNaN(actual)) {
      alert('Please enter a valid number');
      return;
    }

    const expected = calculateExpectedBalance();
    const difference = actual - expected;
    const today = formatDate(new Date());

    try {
      // Get today's entry or create new one
      let todayEntry = await getDailyEntry(MOCK_USER_ID, today);
      
      if (!todayEntry) {
        todayEntry = {
          user_id: MOCK_USER_ID,
          date: today,
          income: 0,
          expenses: 0,
          net: 0,
        };
      }

      if (difference < 0) {
        // Actual is less - add unknown expense
        const unknownExpense = Math.abs(difference);
        todayEntry.expenses = (todayEntry.expenses || 0) + unknownExpense;
        todayEntry.income = todayEntry.income || 0;
        todayEntry.net = todayEntry.income - todayEntry.expenses;
        todayEntry.notes = (todayEntry.notes || '') + `\n[Unknown expense: ${formatCurrency(unknownExpense)} - Balance check]`;
      } else if (difference > 0) {
        // Actual is more - add unknown income
        const unknownIncome = difference;
        todayEntry.income = (todayEntry.income || 0) + unknownIncome;
        todayEntry.expenses = todayEntry.expenses || 0;
        todayEntry.net = todayEntry.income - todayEntry.expenses;
        todayEntry.notes = (todayEntry.notes || '') + `\n[Unknown income: ${formatCurrency(unknownIncome)} - Balance check]`;
      }

      await upsertDailyEntry(todayEntry);
      setShowBalanceModal(false);
      setActualBalance('');
      await loadData(); // Reload data to reflect changes
      alert(difference === 0 ? 'Balance matches!' : `Balance updated. ${difference < 0 ? 'Expense' : 'Income'} of ${formatCurrency(Math.abs(difference))} added.`);
    } catch (error) {
      console.error('Error updating balance:', error);
      alert('Failed to update balance. Please try again.');
    }
  };

  // Prepare chart data (last 14 days)
  const chartData = entries
    .slice(0, 14)
    .reverse()
    .map(entry => ({
      date: format(parseISO(entry.date), 'MMM d'),
      income: entry.income,
      expenses: entry.expenses,
      net: entry.net,
    }));

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-7xl">
          <div className="text-neutral-500">Loading...</div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-7xl w-full">
        <div className="mb-6 md:mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-1 md:mb-2">
            <div>
              <h1 className="text-2xl md:text-4xl font-light text-neutral-900">Dashboard</h1>
              <p className="text-xs md:text-base text-neutral-500 mt-1">Today&apos;s overview and monthly summary</p>
            </div>
            <button
              onClick={() => setShowBalanceModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-smooth text-sm md:text-base"
            >
              <Wallet size={18} />
              How Much I Have Now
            </button>
          </div>
        </div>

        {/* Today's Overview - Single Row */}
        <div className="mb-8 md:mb-12">
          <h2 className="text-xs md:text-sm font-medium text-neutral-500 mb-3 md:mb-4 uppercase tracking-wide">Today</h2>
          <div className="grid grid-cols-3 gap-3 md:gap-6">
            <div className="pb-4 md:pb-6 border-b-2 border-neutral-200">
              <p className="text-xs md:text-sm text-neutral-500 mb-1">Income</p>
              <p className="text-lg md:text-3xl font-light text-neutral-900">{formatCurrency(metrics.todayIncome)}</p>
            </div>
            <div className="pb-4 md:pb-6 border-b-2 border-neutral-200">
              <p className="text-xs md:text-sm text-neutral-500 mb-1">Expenses</p>
              <p className="text-lg md:text-3xl font-light text-neutral-900">{formatCurrency(metrics.todayExpenses)}</p>
            </div>
            <div className={`pb-4 md:pb-6 border-b-2 ${metrics.todayNet >= 0 ? 'border-green-500' : 'border-red-500'}`}>
              <p className="text-xs md:text-sm text-neutral-500 mb-1">Net</p>
              <div className="flex items-center gap-1 md:gap-2">
                {metrics.todayNet >= 0 ? (
                  <ArrowUpRight className="text-green-600" size={16} />
                ) : (
                  <ArrowDownRight className="text-red-600" size={16} />
                )}
                <p className={`text-lg md:text-3xl font-light ${metrics.todayNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(metrics.todayNet))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Summary - Single Row */}
        <div className="mb-8 md:mb-12">
          <h2 className="text-xs md:text-sm font-medium text-neutral-500 mb-3 md:mb-4 uppercase tracking-wide">This Month</h2>
          <div className="grid grid-cols-3 gap-3 md:gap-6">
            <div>
              <p className="text-xs md:text-sm text-neutral-500 mb-1">Total Income</p>
              <p className="text-lg md:text-3xl font-light text-neutral-900">{formatCurrency(metrics.monthlyIncome)}</p>
            </div>
            <div>
              <p className="text-xs md:text-sm text-neutral-500 mb-1">Total Expenses</p>
              <p className="text-lg md:text-3xl font-light text-neutral-900">{formatCurrency(metrics.monthlyExpenses)}</p>
            </div>
            <div>
              <p className="text-xs md:text-sm text-neutral-500 mb-1">Monthly Net</p>
              <div className="flex items-center gap-1 md:gap-2">
                {metrics.monthlyNet >= 0 ? (
                  <ArrowUpRight className="text-green-600" size={16} />
                ) : (
                  <ArrowDownRight className="text-red-600" size={16} />
                )}
                <p className={`text-lg md:text-3xl font-light ${metrics.monthlyNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(metrics.monthlyNet))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts - Side by Side */}
        {chartData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {/* Income vs Expenses */}
            <div>
              <h3 className="text-xs md:text-sm font-medium text-neutral-500 mb-3 md:mb-4 uppercase tracking-wide">Income vs Expenses</h3>
              <div className="h-48 md:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="income" 
                      stroke="#0ea5e9" 
                      strokeWidth={2} 
                      dot={false}
                      name="Income"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="expenses" 
                      stroke="#ef4444" 
                      strokeWidth={2} 
                      dot={false}
                      name="Expenses"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Net */}
            <div>
              <h3 className="text-xs md:text-sm font-medium text-neutral-500 mb-3 md:mb-4 uppercase tracking-wide">Daily Net</h3>
              <div className="h-48 md:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 10 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                    <Bar dataKey="net" name="Net" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.net >= 0 ? '#10b981' : '#ef4444'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {chartData.length === 0 && (
          <div className="text-center py-16 text-neutral-400">
            <p>No data yet. Start by adding your first daily entry.</p>
          </div>
        )}

        {/* Balance Check Modal */}
        {showBalanceModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h3 className="text-xl font-semibold text-neutral-900 mb-4">Current Balance</h3>
              <p className="text-sm text-neutral-600 mb-2">
                Expected balance: <span className="font-semibold">{formatCurrency(calculateExpectedBalance())}</span>
              </p>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Enter your actual cash balance:
              </label>
              <input
                type="number"
                value={actualBalance}
                onChange={(e) => setActualBalance(e.target.value)}
                placeholder="0.00"
                step="0.01"
                className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={handleBalanceCheck}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-smooth"
                >
                  Update Balance
                </button>
                <button
                  onClick={() => {
                    setShowBalanceModal(false);
                    setActualBalance('');
                  }}
                  className="px-4 py-2 bg-neutral-200 text-neutral-900 rounded-lg hover:bg-neutral-300 transition-smooth"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
