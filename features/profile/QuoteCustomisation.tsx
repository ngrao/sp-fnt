'use client';
import React, { useState, useEffect } from 'react';
import { FileText, Loader2, Check } from 'lucide-react';

interface QuoteSettings {
  alertsSentOutTime: string;
  ccAlertsEmail: string;
  enableAutoLogout: string;
  limitCalendarLoadValue: number;
  limitCalendarLoadUnit: string;
  limitVisibleQuotesPerDay: string;
  redefineMaterialsAs: string;
  redefineProblemAs: string;
  redefineSolutionAs: string;
  defaultQuoteLengthMinutes: number;
  useQuoteCalendarAs: string;
  placeQuoteNotesIntoJobNotes: string;
}

const DEFAULTS: QuoteSettings = {
  alertsSentOutTime: '00:00',
  ccAlertsEmail: '',
  enableAutoLogout: 'Yes',
  limitCalendarLoadValue: 1,
  limitCalendarLoadUnit: 'month',
  limitVisibleQuotesPerDay: '',
  redefineMaterialsAs: '',
  redefineProblemAs: '',
  redefineSolutionAs: 'Solution',
  defaultQuoteLengthMinutes: 35,
  useQuoteCalendarAs: 'based on times',
  placeQuoteNotesIntoJobNotes: 'Yes',
};

export default function QuoteCustomisation({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [settings, setSettings] = useState<QuoteSettings>(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${apiUrl}/tenants/${tenantId}/quote-settings`);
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
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/quote-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    } catch { /* silently fail */ } finally { setSaving(false); }
  };

  const set = (key: keyof QuoteSettings, value: string | number) =>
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
        <FileText size={15} className="text-blue-500" />
        <h2 className="text-sm font-semibold text-gray-700">Quote Customisation</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* LEFT */}
        <div className="space-y-4">
          <Field label="Alerts should be sent out">
            <div className="flex items-center gap-2">
              <input type="time" value={settings.alertsSentOutTime}
                onChange={e => set('alertsSentOutTime', e.target.value)}
                className={`w-36 ${cls}`} />
              <span className="text-xs text-gray-400">daily</span>
            </div>
          </Field>

          <Field label="Cc quote alerts to the following email address(es)">
            <input type="text" value={settings.ccAlertsEmail}
              onChange={e => set('ccAlertsEmail', e.target.value)}
              placeholder="example@domain.com"
              className={cls} />
          </Field>

          <Field label="Enable Quote App auto logout">
            <select value={settings.enableAutoLogout} onChange={e => set('enableAutoLogout', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Limit quote calendar to load">
            <div className="flex items-center gap-2">
              <input type="number" min={1} value={settings.limitCalendarLoadValue}
                onChange={e => set('limitCalendarLoadValue', parseInt(e.target.value) || 1)}
                className={`w-20 text-right ${cls}`} />
              <select value={settings.limitCalendarLoadUnit} onChange={e => set('limitCalendarLoadUnit', e.target.value)} className={cls}>
                {['month', 'week'].map(o => <option key={o}>{o}</option>)}
              </select>
              <span className="text-xs text-gray-400 shrink-0">at a time</span>
            </div>
          </Field>

          <Field label="Limit number of visible quotes per day in month view to">
            <input type="text" value={settings.limitVisibleQuotesPerDay}
              onChange={e => set('limitVisibleQuotesPerDay', e.target.value)}
              placeholder="Unlimited"
              className={cls} />
          </Field>

          <Field label="Redefine 'Materials' as">
            <input type="text" value={settings.redefineMaterialsAs}
              onChange={e => set('redefineMaterialsAs', e.target.value)}
              placeholder="Materials"
              className={cls} />
          </Field>
        </div>

        {/* RIGHT */}
        <div className="space-y-4">
          <Field label="Redefine 'Problem' as">
            <input type="text" value={settings.redefineProblemAs}
              onChange={e => set('redefineProblemAs', e.target.value)}
              placeholder="Problem"
              className={cls} />
          </Field>

          <Field label="Redefine 'Solution' as">
            <input type="text" value={settings.redefineSolutionAs}
              onChange={e => set('redefineSolutionAs', e.target.value)}
              placeholder="Solution"
              className={cls} />
          </Field>

          <Field label="Set the default length of each quote">
            <div className="flex items-center gap-2">
              <input type="number" min={1} value={settings.defaultQuoteLengthMinutes}
                onChange={e => set('defaultQuoteLengthMinutes', parseInt(e.target.value) || 1)}
                className={`w-24 text-right ${cls}`} />
              <span className="text-xs text-gray-400">minutes</span>
            </div>
          </Field>

          <Field label="Use the Quote Calendar">
            <select value={settings.useQuoteCalendarAs} onChange={e => set('useQuoteCalendarAs', e.target.value)} className={cls}>
              {['based on times', 'as a list'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="When turning a quote into a job, place the quote additional notes into the job notes?">
            <select value={settings.placeQuoteNotesIntoJobNotes} onChange={e => set('placeQuoteNotesIntoJobNotes', e.target.value)} className={cls}>
              {['Yes', 'No'].map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>
        </div>
      </div>

      <div className="flex justify-end mt-8 pt-6 border-t border-gray-100">
        <button onClick={handleSave} disabled={saving || !tenantId}
          className="flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
            : saved ? <><Check size={13} /> Saved</>
            : 'Save Quote Settings'}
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
