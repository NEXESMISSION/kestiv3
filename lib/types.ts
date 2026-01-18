export interface DailyEntry {
  id?: string;
  user_id: string;
  date: string; // ISO date string (YYYY-MM-DD)
  income: number;
  expenses: number;
  net: number; // auto-calculated: income - expenses
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Partner {
  id?: string;
  user_id: string;
  name: string;
  created_at?: string;
}

export interface PartnerNote {
  id?: string;
  partner_id: string;
  daily_entry_id: string;
  note: string;
  created_at?: string;
}

export interface IncomeSource {
  id?: string;
  daily_entry_id?: string;
  source: string; // e.g., "Freelance", "Consulting", "Product Sales"
  amount: number;
  note?: string;
}

export interface ExpenseItem {
  id?: string;
  daily_entry_id?: string;
  category: 'business' | 'personal'; // Business or Personal
  type: string; // e.g., "Rent", "Ads", "Food", "Transportation"
  amount: number;
  note?: string;
  created_at?: string;
}

export type DashboardMetrics = {
  todayIncome: number;
  todayExpenses: number;
  todayNet: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNet: number;
};

