'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { DailyEntry } from '@/lib/types';
import { getDailyEntries } from '@/lib/supabase';
import { formatCurrency } from '@/lib/utils';
import { format, addDays } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Mock user ID for MVP - replace with actual auth later
const MOCK_USER_ID = 'mock-user-id';

export default function ProjectionsPage() {
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [projectedDays, setProjectedDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [monthlyAverage, setMonthlyAverage] = useState(0);
  const [projectedTotal, setProjectedTotal] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    calculateProjections();
  }, [entries, projectedDays]);

  const loadData = async () => {
    setLoading(true);
    try {
      const startDate = format(addDays(new Date(), -90), 'yyyy-MM-dd');
      const data = await getDailyEntries(MOCK_USER_ID, startDate);
      setEntries(data);
    } catch (error) {
      console.error('Error loading data:', error);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateProjections = () => {
    if (entries.length === 0) {
      setMonthlyAverage(0);
      setProjectedTotal(0);
      return;
    }

    // Calculate average daily net from last 30 days
    const recentEntries = entries.slice(0, 30);
    const totalNet = recentEntries.reduce((sum, e) => sum + e.net, 0);
    const avgDailyNet = totalNet / Math.max(recentEntries.length, 1);
    
    setMonthlyAverage(avgDailyNet);
    setProjectedTotal(avgDailyNet * projectedDays);
  };

  const getProjectionData = () => {
    const today = new Date();
    const data = [];
    
    for (let i = 0; i < projectedDays; i += 7) {
      const date = addDays(today, i);
      const projectedValue = monthlyAverage * i;
      data.push({
        date: format(date, 'MMM d'),
        projected: projectedValue,
      });
    }
    
    return data;
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-7xl">
          <div className="text-neutral-500">Loading...</div>
        </div>
      </MainLayout>
    );
  }

  const projectionData = getProjectionData();

  return (
    <MainLayout>
      <div className="max-w-7xl w-full">
        <div className="mb-6 md:mb-10">
          <h1 className="text-2xl md:text-4xl font-light text-neutral-900 mb-1 md:mb-2">Projections</h1>
          <p className="text-xs md:text-base text-neutral-500">Forecast future cash flow based on your recent performance</p>
        </div>

        {entries.length === 0 ? (
          <div className="text-center py-16 text-neutral-400">
            <p>Add some entries to see projections.</p>
          </div>
        ) : (
          <>
            {/* Projection Settings */}
            <div className="mb-12 pb-8 border-b border-neutral-200">
              <label className="block text-sm font-medium text-neutral-600 mb-4">
                Project Days Ahead
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="7"
                  max="90"
                  step="7"
                  value={projectedDays}
                  onChange={(e) => setProjectedDays(parseInt(e.target.value))}
                  className="flex-1"
                />
                <span className="text-lg font-light text-neutral-900 w-20 text-right">
                  {projectedDays} days
                </span>
              </div>
            </div>

            {/* Projection Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-8 mb-8 md:mb-12">
              <div>
                <p className="text-xs md:text-sm text-neutral-500 mb-2">Average Daily Net</p>
                <p className={`text-xl md:text-3xl font-light ${monthlyAverage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(monthlyAverage)}
                </p>
                <p className="text-xs text-neutral-400 mt-1">Based on last 30 days</p>
              </div>
              
              <div>
                <p className="text-xs md:text-sm text-neutral-500 mb-2">Projected Total</p>
                <p className={`text-xl md:text-3xl font-light ${projectedTotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(projectedTotal)}
                </p>
                <p className="text-xs text-neutral-400 mt-1">For next {projectedDays} days</p>
              </div>

              <div>
                <p className="text-xs md:text-sm text-neutral-500 mb-2">Monthly Projection</p>
                <p className={`text-xl md:text-3xl font-light ${(monthlyAverage * 30) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(monthlyAverage * 30)}
                </p>
                <p className="text-xs text-neutral-400 mt-1">30-day forecast</p>
              </div>
            </div>

            {/* Projection Chart */}
            <div>
              <h3 className="text-xs md:text-sm font-medium text-neutral-500 mb-3 md:mb-4 uppercase tracking-wide">
                Cash Flow Projection
              </h3>
              <div className="h-64 md:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={projectionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="projected" 
                      stroke="#0ea5e9" 
                      strokeWidth={3}
                      dot={false}
                      strokeDasharray="5 5"
                      name="Projected Net"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Info Note */}
            <div className="mt-12 p-6 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Projections are based on your average daily net from the last 30 days. 
                Actual results may vary based on seasonal patterns, business changes, and market conditions.
              </p>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}

