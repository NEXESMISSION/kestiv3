import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DailyEntry, Partner, PartnerNote, ExpenseItem } from './types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Only create Supabase client if credentials are provided
export const supabase: SupabaseClient | null = 
  supabaseUrl && supabaseAnonKey 
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

// LocalStorage fallback for development (when Supabase is not configured)
const STORAGE_KEY_PREFIX = 'daily_tracker_';

const getStorageKey = (key: string, userId: string) => 
  `${STORAGE_KEY_PREFIX}${userId}_${key}`;

// Helper to check if we should use localStorage for MVP when Supabase is not available
const shouldUseLocalStorage = () => !supabase;

// LocalStorage helpers (defined before use)
const getDailyEntriesFromStorage = (userId: string): DailyEntry[] => {
  if (typeof window === 'undefined') return [];
  const key = getStorageKey('entries', userId);
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : [];
};

const saveDailyEntryToStorage = (entry: DailyEntry): DailyEntry => {
  if (typeof window === 'undefined') return entry;
  
  const entries = getDailyEntriesFromStorage(entry.user_id);
  const existingIndex = entries.findIndex(e => e.date === entry.date);
  
  const entryWithId = { ...entry, id: entry.id || `local_${Date.now()}` };
  
  if (existingIndex >= 0) {
    entries[existingIndex] = entryWithId;
  } else {
    entries.push(entryWithId);
  }
  
  const key = getStorageKey('entries', entry.user_id);
  localStorage.setItem(key, JSON.stringify(entries));
  return entryWithId;
};

const getPartnersFromStorage = (userId: string): Partner[] => {
  if (typeof window === 'undefined') return [];
  const key = getStorageKey('partners', userId);
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : [];
};

const savePartnerToStorage = (partner: Partner): Partner => {
  if (typeof window === 'undefined') return partner;
  
  const partners = getPartnersFromStorage(partner.user_id);
  const partnerWithId = { ...partner, id: partner.id || `partner_${Date.now()}` };
  partners.push(partnerWithId);
  
  const key = getStorageKey('partners', partner.user_id);
  localStorage.setItem(key, JSON.stringify(partners.sort((a, b) => a.name.localeCompare(b.name))));
  return partnerWithId;
};

// Daily Entries
export const getDailyEntry = async (userId: string, date: string) => {
  if (shouldUseLocalStorage()) {
    const entries = getDailyEntriesFromStorage(userId);
    return entries.find(e => e.date === date) || null;
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  const { data, error } = await supabase
    .from('daily_entries')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data as DailyEntry | null;
};

export const upsertDailyEntry = async (entry: DailyEntry) => {
  const entryWithNet = {
    ...entry,
    net: entry.income - entry.expenses,
    updated_at: new Date().toISOString(),
  };

  if (shouldUseLocalStorage()) {
    return saveDailyEntryToStorage(entryWithNet);
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  const { data, error } = await supabase
    .from('daily_entries')
    .upsert(entryWithNet, {
      onConflict: 'user_id,date'
    })
    .select()
    .single();

  if (error) throw error;
  return data as DailyEntry;
};

export const getDailyEntries = async (userId: string, startDate?: string, endDate?: string) => {
  if (shouldUseLocalStorage()) {
    let entries = getDailyEntriesFromStorage(userId);
    
    if (startDate) {
      entries = entries.filter(e => e.date >= startDate);
    }
    if (endDate) {
      entries = entries.filter(e => e.date <= endDate);
    }
    
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  let query = supabase
    .from('daily_entries')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false });

  if (startDate) query = query.gte('date', startDate);
  if (endDate) query = query.lte('date', endDate);

  const { data, error } = await query;

  if (error) throw error;
  return data as DailyEntry[];
};

// Partners
export const getPartners = async (userId: string) => {
  if (shouldUseLocalStorage()) {
    return getPartnersFromStorage(userId);
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  const { data, error } = await supabase
    .from('partners')
    .select('*')
    .eq('user_id', userId)
    .order('name');

  if (error) throw error;
  return data as Partner[];
};

export const createPartner = async (partner: Partner) => {
  if (shouldUseLocalStorage()) {
    return savePartnerToStorage(partner);
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  const { data, error } = await supabase
    .from('partners')
    .insert(partner)
    .select()
    .single();

  if (error) throw error;
  return data as Partner;
};

// Partner Notes
export const getPartnerNotes = async (dailyEntryId: string) => {
  // For MVP, partner notes are stored within the entry structure in localStorage
  // This is a simplified version - full implementation would need separate storage
  if (shouldUseLocalStorage()) {
    return [];
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  const { data, error } = await supabase
    .from('partner_notes')
    .select('*, partners(name)')
    .eq('daily_entry_id', dailyEntryId);

  if (error) throw error;
  return data as (PartnerNote & { partners: { name: string } })[];
};

export const createPartnerNote = async (note: PartnerNote) => {
  // For MVP with localStorage, partner notes are handled differently
  // This would need to be implemented if using localStorage
  if (shouldUseLocalStorage()) {
    // Return a mock note - in a full implementation, we'd store this separately
    return { ...note, id: `note_${Date.now()}`, created_at: new Date().toISOString() };
  }

  if (!supabase) throw new Error('Supabase not configured');
  
  const { data, error } = await supabase
    .from('partner_notes')
    .insert(note)
    .select()
    .single();

  if (error) throw error;
  return data as PartnerNote;
};

