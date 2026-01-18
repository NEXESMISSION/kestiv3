-- Daily Business Tracker Database Schema for Supabase

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (managed by Supabase Auth, but we can add custom fields if needed)
-- The auth.users table is automatically created by Supabase

-- Daily entries table
CREATE TABLE IF NOT EXISTS daily_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  income DECIMAL(10, 2) NOT NULL DEFAULT 0,
  expenses DECIMAL(10, 2) NOT NULL DEFAULT 0,
  net DECIMAL(10, 2) NOT NULL GENERATED ALWAYS AS (income - expenses) STORED,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Partners table
CREATE TABLE IF NOT EXISTS partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Partner notes table
CREATE TABLE IF NOT EXISTS partner_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  daily_entry_id UUID NOT NULL REFERENCES daily_entries(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Expense items table (for future itemized expenses)
CREATE TABLE IF NOT EXISTS expense_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  daily_entry_id UUID NOT NULL REFERENCES daily_entries(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL CHECK (category IN ('rent', 'ads', 'tools', 'salary', 'other')),
  amount DECIMAL(10, 2) NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_entries_user_id ON daily_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_entries_date ON daily_entries(date);
CREATE INDEX IF NOT EXISTS idx_daily_entries_user_date ON daily_entries(user_id, date);
CREATE INDEX IF NOT EXISTS idx_partners_user_id ON partners(user_id);
CREATE INDEX IF NOT EXISTS idx_partner_notes_entry_id ON partner_notes(daily_entry_id);
CREATE INDEX IF NOT EXISTS idx_expense_items_entry_id ON expense_items(daily_entry_id);

-- Row Level Security (RLS) Policies
ALTER TABLE daily_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_items ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own entries
CREATE POLICY "Users can view own daily entries"
  ON daily_entries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own daily entries"
  ON daily_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own daily entries"
  ON daily_entries FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own daily entries"
  ON daily_entries FOR DELETE
  USING (auth.uid() = user_id);

-- Policy: Users can only see their own partners
CREATE POLICY "Users can view own partners"
  ON partners FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own partners"
  ON partners FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own partners"
  ON partners FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own partners"
  ON partners FOR DELETE
  USING (auth.uid() = user_id);

-- Policy: Users can only see partner notes for their entries
CREATE POLICY "Users can view partner notes for own entries"
  ON partner_notes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM daily_entries
      WHERE daily_entries.id = partner_notes.daily_entry_id
      AND daily_entries.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert partner notes for own entries"
  ON partner_notes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM daily_entries
      WHERE daily_entries.id = partner_notes.daily_entry_id
      AND daily_entries.user_id = auth.uid()
    )
  );

-- Policy: Users can only see expense items for their entries
CREATE POLICY "Users can view expense items for own entries"
  ON expense_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM daily_entries
      WHERE daily_entries.id = expense_items.daily_entry_id
      AND daily_entries.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert expense items for own entries"
  ON expense_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM daily_entries
      WHERE daily_entries.id = expense_items.daily_entry_id
      AND daily_entries.user_id = auth.uid()
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at
CREATE TRIGGER update_daily_entries_updated_at
  BEFORE UPDATE ON daily_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

