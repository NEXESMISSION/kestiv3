import { format, startOfMonth, endOfMonth, isToday, isSameDay, parseISO } from 'date-fns';
import { DailyEntry, DashboardMetrics } from './types';

export const formatDate = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'yyyy-MM-dd');
};

export const formatDisplayDate = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'MMM d, yyyy');
};

export const calculateMetrics = (entries: DailyEntry[]): DashboardMetrics => {
  const today = formatDate(new Date());
  const todayEntry = entries.find(e => e.date === today);

  const monthlyStart = startOfMonth(new Date());
  const monthlyEnd = endOfMonth(new Date());
  const monthEntries = entries.filter(e => {
    const entryDate = parseISO(e.date);
    return entryDate >= monthlyStart && entryDate <= monthlyEnd;
  });

  return {
    todayIncome: todayEntry?.income || 0,
    todayExpenses: todayEntry?.expenses || 0,
    todayNet: todayEntry?.net || 0,
    monthlyIncome: monthEntries.reduce((sum, e) => sum + e.income, 0),
    monthlyExpenses: monthEntries.reduce((sum, e) => sum + e.expenses, 0),
    monthlyNet: monthEntries.reduce((sum, e) => sum + e.net, 0),
  };
};

export const formatCurrency = (amount: number): string => {
  // Format as Tunisian Dinar (TND/DT)
  // Using en-US locale with TND will show "TND 100.00"
  // For "100.00 DT" format, we could use custom formatting
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'TND',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

