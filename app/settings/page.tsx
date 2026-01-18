'use client';

import { useEffect, useState } from 'react';
import MainLayout from '@/components/MainLayout';
import { Partner } from '@/lib/types';
import { getPartners, createPartner } from '@/lib/supabase';
import { Plus, Trash2 } from 'lucide-react';

// Mock user ID for MVP - replace with actual auth later
const MOCK_USER_ID = 'mock-user-id';

export default function SettingsPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadPartners();
  }, []);

  const loadPartners = async () => {
    setLoading(true);
    try {
      const data = await getPartners(MOCK_USER_ID);
      setPartners(data);
    } catch (error) {
      console.error('Error loading partners:', error);
      setPartners([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPartner = async () => {
    if (!newPartnerName.trim()) return;

    setSaving(true);
    try {
      const newPartner: Partner = {
        user_id: MOCK_USER_ID,
        name: newPartnerName.trim(),
      };

      const created = await createPartner(newPartner);
      setPartners([...partners, created]);
      setNewPartnerName('');
    } catch (error) {
      console.error('Error creating partner:', error);
      alert('Failed to add partner. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-3xl">
          <div className="text-neutral-500">Loading...</div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-3xl w-full">
        <h2 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-6 md:mb-8">Settings</h2>

        <div className="space-y-8">
          {/* Partners Section */}
          <div className="metric-card">
            <h3 className="text-xl font-semibold text-neutral-900 mb-4">Business Partners</h3>
            <p className="text-sm text-neutral-600 mb-6">
              Add partners to tag notes in your daily entries.
            </p>

            {/* Add Partner Form */}
            <div className="flex gap-3 mb-6">
              <input
                type="text"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddPartner()}
                placeholder="Partner name"
                className="input-base flex-1"
              />
              <button
                onClick={handleAddPartner}
                disabled={saving || !newPartnerName.trim()}
                className="btn-primary flex items-center gap-2"
              >
                <Plus size={20} />
                Add
              </button>
            </div>

            {/* Partners List */}
            {partners.length === 0 ? (
              <p className="text-sm text-neutral-500">No partners added yet.</p>
            ) : (
              <ul className="space-y-2">
                {partners.map((partner) => (
                  <li
                    key={partner.id}
                    className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg"
                  >
                    <span className="text-neutral-900 font-medium">{partner.name}</span>
                    <button
                      className="text-neutral-400 hover:text-red-600 transition-smooth"
                      title="Delete partner"
                    >
                      <Trash2 size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Future Settings */}
          <div className="metric-card">
            <h3 className="text-xl font-semibold text-neutral-900 mb-4">Preferences</h3>
            <p className="text-sm text-neutral-500">More settings coming soon...</p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

