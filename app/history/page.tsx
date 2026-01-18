'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { DailyEntry } from '@/lib/types';
import { getDailyEntries } from '@/lib/supabase';
import { formatDisplayDate, formatCurrency } from '@/lib/utils';
import { format, subDays, parseISO, isSameMonth, isSameYear } from 'date-fns';
import { Calendar, List, Search, Filter } from 'lucide-react';

// Mock user ID for MVP - replace with actual auth later
const MOCK_USER_ID = 'mock-user-id';

type ViewMode = 'list' | 'calendar';

export default function HistoryPage() {
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<DailyEntry[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProfit, setFilterProfit] = useState<'all' | 'profit' | 'loss'>('all');
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>({});

  useEffect(() => {
    loadEntries();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [entries, searchQuery, filterProfit, dateRange]);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const startDate = dateRange.start || format(subDays(new Date(), 90), 'yyyy-MM-dd');
      const data = await getDailyEntries(MOCK_USER_ID, startDate, dateRange.end);
      setEntries(data);
    } catch (error) {
      console.error('Error loading entries:', error);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...entries];

    // Filter by profit/loss
    if (filterProfit === 'profit') {
      filtered = filtered.filter(e => e.net > 0);
    } else if (filterProfit === 'loss') {
      filtered = filtered.filter(e => e.net < 0);
    }

    // Filter by date range
    if (dateRange.start) {
      filtered = filtered.filter(e => e.date >= dateRange.start!);
    }
    if (dateRange.end) {
      filtered = filtered.filter(e => e.date <= dateRange.end!);
    }

    // Filter by search query (notes)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(e =>
        e.notes?.toLowerCase().includes(query) ||
        e.date.includes(query)
      );
    }

    setFilteredEntries(filtered);
  };

  const handleDateChange = () => {
    loadEntries();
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

  return (
    <MainLayout>
      <div className="max-w-7xl w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 md:mb-8 gap-4">
          <h2 className="text-2xl md:text-3xl font-bold text-neutral-900">History</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 md:px-4 py-2 rounded-lg transition-smooth text-sm md:text-base ${
                viewMode === 'list'
                  ? 'bg-primary-600 text-white'
                  : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
              }`}
            >
              <List size={20} />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 md:px-4 py-2 rounded-lg transition-smooth text-sm md:text-base ${
                viewMode === 'calendar'
                  ? 'bg-primary-600 text-white'
                  : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
              }`}
            >
              <Calendar size={20} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="metric-card mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Filter size={20} className="text-neutral-600" />
            <h3 className="font-medium text-neutral-900">Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-neutral-600 mb-1">Search</label>
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes, dates..."
                  className="input-base pl-10"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-neutral-600 mb-1">Profit/Loss</label>
              <select
                value={filterProfit}
                onChange={(e) => setFilterProfit(e.target.value as 'all' | 'profit' | 'loss')}
                className="input-base"
              >
                <option value="all">All</option>
                <option value="profit">Profit Only</option>
                <option value="loss">Loss Only</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-neutral-600 mb-1">Date Range</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={dateRange.start || ''}
                  onChange={(e) => {
                    setDateRange({ ...dateRange, start: e.target.value });
                    handleDateChange();
                  }}
                  className="input-base text-sm"
                  placeholder="Start"
                />
                <input
                  type="date"
                  value={dateRange.end || ''}
                  onChange={(e) => {
                    setDateRange({ ...dateRange, end: e.target.value });
                    handleDateChange();
                  }}
                  className="input-base text-sm"
                  placeholder="End"
                />
              </div>
            </div>
          </div>
        </div>

        {/* List View */}
        {viewMode === 'list' && (
          <div className="metric-card overflow-hidden p-0">
            <table className="w-full">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">
                    Income
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">
                    Expenses
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">
                    Net
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-neutral-500">
                      No entries found
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-neutral-50 transition-smooth">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-900">
                        {formatDisplayDate(entry.date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-neutral-900">
                        {formatCurrency(entry.income)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-neutral-900">
                        {formatCurrency(entry.expenses)}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${
                        entry.net >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(entry.net)}
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-600 max-w-xs truncate">
                        {entry.notes || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Calendar View */}
        {viewMode === 'calendar' && (
          <div className="text-neutral-500">
            Calendar view coming soon...
          </div>
        )}
      </div>
    </MainLayout>
  );
}

