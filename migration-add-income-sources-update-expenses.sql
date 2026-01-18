    -- Migration: Add Income Sources and Update Expense Items Schema
    -- Run this SQL in your Supabase SQL Editor to update the database

    -- ============================================
    -- 1. CREATE INCOME SOURCES TABLE
    -- ============================================

    CREATE TABLE IF NOT EXISTS income_sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    daily_entry_id UUID NOT NULL REFERENCES daily_entries(id) ON DELETE CASCADE,
    source VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- Index for income_sources
    CREATE INDEX IF NOT EXISTS idx_income_sources_entry_id ON income_sources(daily_entry_id);

    -- Enable RLS for income_sources
    ALTER TABLE income_sources ENABLE ROW LEVEL SECURITY;

    -- RLS Policies for income_sources (drop first if they exist)
    DROP POLICY IF EXISTS "Users can view income sources for own entries" ON income_sources;
    DROP POLICY IF EXISTS "Users can insert income sources for own entries" ON income_sources;
    DROP POLICY IF EXISTS "Users can update income sources for own entries" ON income_sources;
    DROP POLICY IF EXISTS "Users can delete income sources for own entries" ON income_sources;

    CREATE POLICY "Users can view income sources for own entries"
    ON income_sources FOR SELECT
    USING (
        EXISTS (
        SELECT 1 FROM daily_entries
        WHERE daily_entries.id = income_sources.daily_entry_id
        AND daily_entries.user_id = auth.uid()
        )
    );

    CREATE POLICY "Users can insert income sources for own entries"
    ON income_sources FOR INSERT
    WITH CHECK (
        EXISTS (
        SELECT 1 FROM daily_entries
        WHERE daily_entries.id = income_sources.daily_entry_id
        AND daily_entries.user_id = auth.uid()
        )
    );

    CREATE POLICY "Users can update income sources for own entries"
    ON income_sources FOR UPDATE
    USING (
        EXISTS (
        SELECT 1 FROM daily_entries
        WHERE daily_entries.id = income_sources.daily_entry_id
        AND daily_entries.user_id = auth.uid()
        )
    );

    CREATE POLICY "Users can delete income sources for own entries"
    ON income_sources FOR DELETE
    USING (
        EXISTS (
        SELECT 1 FROM daily_entries
        WHERE daily_entries.id = income_sources.daily_entry_id
        AND daily_entries.user_id = auth.uid()
        )
    );

    -- ============================================
    -- 2. UPDATE EXPENSE ITEMS TABLE
    -- ============================================

    -- First, drop the old constraint if it exists
    ALTER TABLE expense_items 
    DROP CONSTRAINT IF EXISTS expense_items_category_check;

    -- Add 'type' column if it doesn't exist
    DO $$ 
    BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'expense_items' AND column_name = 'type'
    ) THEN
        ALTER TABLE expense_items ADD COLUMN type VARCHAR(255);
    END IF;
    END $$;

    -- Update the category constraint to support 'business' and 'personal'
    -- Drop if exists first, then add
    DO $$ 
    BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'expense_items_category_check' 
        AND conrelid = 'expense_items'::regclass
    ) THEN
        ALTER TABLE expense_items DROP CONSTRAINT expense_items_category_check;
    END IF;
    END $$;

    ALTER TABLE expense_items 
    ADD CONSTRAINT expense_items_category_check 
    CHECK (category IN ('business', 'personal'));

    -- ============================================
    -- 3. UPDATE EXPENSE ITEMS RLS POLICIES
    -- ============================================

    -- Drop existing update/delete policies if they exist (to avoid conflicts)
    DROP POLICY IF EXISTS "Users can update expense items for own entries" ON expense_items;
    DROP POLICY IF EXISTS "Users can delete expense items for own entries" ON expense_items;

    -- Add update and delete policies for expense_items
    CREATE POLICY "Users can update expense items for own entries"
    ON expense_items FOR UPDATE
    USING (
        EXISTS (
        SELECT 1 FROM daily_entries
        WHERE daily_entries.id = expense_items.daily_entry_id
        AND daily_entries.user_id = auth.uid()
        )
    );

    CREATE POLICY "Users can delete expense items for own entries"
    ON expense_items FOR DELETE
    USING (
        EXISTS (
        SELECT 1 FROM daily_entries
        WHERE daily_entries.id = expense_items.daily_entry_id
        AND daily_entries.user_id = auth.uid()
        )
    );

    -- ============================================
    -- 4. MIGRATION NOTES
    -- ============================================
    -- If you have existing expense_items with old categories (rent, ads, tools, salary, other),
    -- you may want to migrate them. Here's a sample migration query:
    -- 
    -- UPDATE expense_items 
    -- SET category = 'business', type = category 
    -- WHERE category IN ('rent', 'ads', 'tools', 'salary', 'other');
    --
    -- This converts old categories to business expenses and stores the old category in the type field.

