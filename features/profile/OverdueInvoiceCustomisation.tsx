'use client';
import React, { useState, useEffect } from 'react';
import { AlertCircle, Loader2, Check } from 'lucide-react';

interface OverdueInvoiceSettings {
  overdueEmailIntervalDays: number;
  useContactsForOverdueEmails: string;
  autoSendOverdueNotices: string;
}

const DEFAULTS: OverdueInvoiceSettings = {
  overdueEmailIntervalDays: 7,
  useContactsForOverdueEmails: 'Yes',
  autoSendOverdueNotices: 'Yes',
};

export default function OverdueInvoiceCustomisation({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [settings, setSettings] = useState<OverdueInvoiceSettings>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/overdue-invoice-settings`);
        if (res.ok) {
          const data = await res.json();
          if (data) setSettings({ ...DEFAULTS, ...data });
        }
      } catch { /* silently fail */ } finally { setLoading(false); }
    };
    load();
  }, [tenantId]);

  const handleSave = async () => {
    if (!tenantId) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/overdue-invoice-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    } catch { /* silently fail */ } finally { setSaving(false); }
  };

  const set = (key: keyof OverdueInvoiceSettings, value: string | number) =>
    setSettings(prev => ({ ...prev, [key]: value }));

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center gap-2 text-gray-400">
        <Loader2 size={14} className="animate-spin" /><span className="text-sm">Loading settings…</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center gap-2 mb-6">
        <AlertCircle size={15} className="text-blue-500" />
        <h2 className="text-sm font-semibold text-gray-700">Overdue Invoice Customisation</h2>
      </div>

      <div className="max-w-xl space-y-4">
        <Field label="Number of days between each automated overdue invoice email notice">
          <div className="flex items-center gap-2">
            <input type="number" min={1} value={settings.overdueEmailIntervalDays}
              onChange={e => set('overdueEmailIntervalDays', parseInt(e.target.value) || 1)}
              className={`w-24 text-right ${cls}`} />
            <span className="text-xs text-gray-400">days</span>
          </div>
        </Field>

        <Field label="Should the contacts list be used to generate the email addresses for overdue invoices?">
          <select value={settings.useContactsForOverdueEmails} onChange={e => set('useContactsForOverdueEmails', e.target.value)} className={cls}>
            {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
          </select>
        </Field>

        <Field label="Auto-send overdue notices?">
          <select value={settings.autoSendOverdueNotices} onChange={e => set('autoSendOverdueNotices', e.target.value)} className={cls}>
            {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
          </select>
        </Field>
      </div>

      <div className="flex justify-end mt-8 pt-6 border-t border-gray-100">
        <button onClick={handleSave} disabled={saving || !tenantId}
          className="flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
            : saved ? <><Check size={13} /> Saved</>
            : 'Save Overdue Invoice Settings'}
        </button>
      </div>
    </div>
  );
}

const cls = 'w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}
