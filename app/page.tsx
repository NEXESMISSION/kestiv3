'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { DailyEntry, DashboardMetrics } from '@/lib/types';
import { getDailyEntries } from '@/lib/supabase';
import { calculateMetrics, formatCurrency } from '@/lib/utils';
import { format, subDays, parseISO } from 'date-fns';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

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

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const startDate = format(subDays(new Date(), 30), 'yyyy-MM-dd');
      const allEntries = await getDailyEntries(MOCK_USER_ID, startDate);
      setEntries(allEntries);
      setMetrics(calculateMetrics(allEntries));
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setEntries([]);
    } finally {
      setLoading(false);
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
      <div className="max-w-7xl">
        <div className="mb-10">
          <h1 className="text-4xl font-light text-neutral-900 mb-2">Dashboard</h1>
          <p className="text-neutral-500">Today's overview and monthly summary</p>
        </div>

        {/* Today's Overview - Single Row */}
        <div className="mb-12">
          <h2 className="text-sm font-medium text-neutral-500 mb-4 uppercase tracking-wide">Today</h2>
          <div className="grid grid-cols-3 gap-6">
            <div className="pb-6 border-b-2 border-neutral-200">
              <p className="text-sm text-neutral-500 mb-1">Income</p>
              <p className="text-3xl font-light text-neutral-900">{formatCurrency(metrics.todayIncome)}</p>
            </div>
            <div className="pb-6 border-b-2 border-neutral-200">
              <p className="text-sm text-neutral-500 mb-1">Expenses</p>
              <p className="text-3xl font-light text-neutral-900">{formatCurrency(metrics.todayExpenses)}</p>
            </div>
            <div className={`pb-6 border-b-2 ${metrics.todayNet >= 0 ? 'border-green-500' : 'border-red-500'}`}>
              <p className="text-sm text-neutral-500 mb-1">Net</p>
              <div className="flex items-center gap-2">
                {metrics.todayNet >= 0 ? (
                  <ArrowUpRight className="text-green-600" size={20} />
                ) : (
                  <ArrowDownRight className="text-red-600" size={20} />
                )}
                <p className={`text-3xl font-light ${metrics.todayNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(metrics.todayNet))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Summary - Single Row */}
        <div className="mb-12">
          <h2 className="text-sm font-medium text-neutral-500 mb-4 uppercase tracking-wide">This Month</h2>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-neutral-500 mb-1">Total Income</p>
              <p className="text-3xl font-light text-neutral-900">{formatCurrency(metrics.monthlyIncome)}</p>
            </div>
            <div>
              <p className="text-sm text-neutral-500 mb-1">Total Expenses</p>
              <p className="text-3xl font-light text-neutral-900">{formatCurrency(metrics.monthlyExpenses)}</p>
            </div>
            <div>
              <p className="text-sm text-neutral-500 mb-1">Monthly Net</p>
              <div className="flex items-center gap-2">
                {metrics.monthlyNet >= 0 ? (
                  <ArrowUpRight className="text-green-600" size={20} />
                ) : (
                  <ArrowDownRight className="text-red-600" size={20} />
                )}
                <p className={`text-3xl font-light ${metrics.monthlyNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(metrics.monthlyNet))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts - Side by Side */}
        {chartData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Income vs Expenses */}
            <div>
              <h3 className="text-sm font-medium text-neutral-500 mb-4 uppercase tracking-wide">Income vs Expenses</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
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
              <h3 className="text-sm font-medium text-neutral-500 mb-4 uppercase tracking-wide">Daily Net</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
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
      </div>
    </MainLayout>
  );
}
