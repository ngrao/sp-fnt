'use client';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check, Loader2, Link2, Link2Off,
  KeyRound, User, Lock, Globe, AlertCircle, RefreshCw, ExternalLink,
} from 'lucide-react';

type Provider = 'none' | 'saasu' | 'xero';

interface SaasuForm { baseUrl: string; email: string; fileId: string; accessKey: string; }
interface XeroForm { clientId: string; clientSecret: string; }

function Field({
  icon, label, value, onChange, type = 'text', placeholder, required,
}: {
  icon: React.ReactNode; label: string; value: string;
  onChange: (v: string) => void; type?: string;
  placeholder?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
        />
      </div>
    </div>
  );
}

export default function AccountIntegration({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const backendBaseUrl = apiUrl; // same origin for redirect URI

  const searchParams = useSearchParams();

  const [selected, setSelected] = useState<Provider>('none');
  const [savedType, setSavedType] = useState<string | null>(null);
  const [xeroConnected, setXeroConnected] = useState(false); // has valid tokens
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [saasuForm, setSaasuForm] = useState<SaasuForm>({ baseUrl: '', email: '', fileId: '', accessKey: '' });
  const [xeroForm, setXeroForm] = useState<XeroForm>({ clientId: '', clientSecret: '' });

  const xeroRedirectUri = `${backendBaseUrl}/integrations/xero/callback`;

  // Handle return from Xero OAuth callback
  useEffect(() => {
    const connected = searchParams?.get('xeroConnected');
    const xeroError = searchParams?.get('xeroError');
    if (connected === 'true') {
      setSuccessMsg('Xero connected successfully!');
      setXeroConnected(true);
      setSavedType('xero');
      setSelected('xero');
    } else if (xeroError === 'true') {
      setError('Xero authorisation failed. Please try again.');
    }
  }, [searchParams]);

  // Load existing settings
  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);

        // Load invoice settings (saasu / inbuilt)
        const settingsRes = await fetch(`${apiUrl}/tenants/${tenantId}/invoice-settings`);
        if (settingsRes.ok) {
          const settings = await settingsRes.json();
          if (settings) {
            setSavedType(settings.invoiceType || null);
            const raw = settings.accessData;
            const d: any = typeof raw === 'string' ? (JSON.parse(raw) || {}) : (raw || {});
            if (settings.invoiceType === 'saasu') {
              setSelected('saasu');
              setSaasuForm({ baseUrl: d.baseUrl || '', email: d.email || '', fileId: d.fileId || '', accessKey: d.accessKey || '' });
            } else if (settings.invoiceType === 'inbuilt') {
              setSelected('none');
            }
          }
        }

        // Load credentials from tenantIntegrationCredential (Xero + Saasu fallback)
        const credsRes = await fetch(`${apiUrl}/integrations/tenant/${tenantId}`);
        if (credsRes.ok) {
          const creds = await credsRes.json();

          const xeroCred = Array.isArray(creds) ? creds.find((c: any) => c.provider === 'xero' && c.status === 'active') : null;
          if (xeroCred) {
            setSelected('xero');
            setSavedType('xero');
            const cfg: any = typeof xeroCred.configJson === 'string'
              ? (JSON.parse(xeroCred.configJson) || {})
              : (xeroCred.configJson || {});
            setXeroForm({
              clientId: cfg.clientId || '',
              clientSecret: '', // never expose secret
            });
            setXeroConnected(!!xeroCred.accessToken);
          }

          // Saasu fallback: if invoice-settings had no accessData, load from credential configJson
          const saasuCred = Array.isArray(creds) ? creds.find((c: any) => c.provider === 'saasu' && c.status === 'active') : null;
          if (saasuCred) {
            const cfg: any = typeof saasuCred.configJson === 'string'
              ? (JSON.parse(saasuCred.configJson) || {})
              : (saasuCred.configJson || {});
            setSaasuForm(prev => ({
              baseUrl: prev.baseUrl || cfg.baseUrl || '',
              email: prev.email || cfg.email || '',
              fileId: prev.fileId || cfg.fileId || '',
              accessKey: prev.accessKey || cfg.accessKey || '',
            }));
            if (!xeroCred) {
              setSelected('saasu');
              setSavedType('saasu');
            }
          }
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  // Save Saasu / inbuilt settings
  const saveSettings = async (invoiceType: string, accessData: Record<string, any> = {}) => {
    if (!tenantId) return;
    setSaving(true); setError(''); setSuccessMsg('');
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/invoice-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceType, accessData }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Failed to save');
      setSavedType(invoiceType);
      setSuccessMsg('Settings saved successfully.');
      
    } catch (e: any) {
      setError(e.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  // Save Xero config then redirect to Xero for OAuth
  const handleXeroConnect = async () => {
    if (!tenantId || !xeroForm.clientId) return;
    // clientSecret is required only if no secret was saved yet
    if (!xeroForm.clientSecret && savedType !== 'xero') return;
    setConnecting(true); setError(''); setSuccessMsg('');
    try {
      // 1a. Save invoiceType = 'xero' to TenantInvoiceSetting
      await fetch(`${apiUrl}/tenants/${tenantId}/invoice-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceType: 'xero', accessData: {} }),
      });

      // 1b. Save config to tenantIntegrationCredential
      const saveRes = await fetch(`${apiUrl}/integrations/xero/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          clientId: xeroForm.clientId,
          clientSecret: xeroForm.clientSecret,
          redirectUri: xeroRedirectUri,
        }),
      });
      if (!saveRes.ok) throw new Error('Failed to save Xero config');

      // 2. Get auth URL
      const authRes = await fetch(
        `${apiUrl}/integrations/xero/auth-url?tenantId=${tenantId}&redirectUri=${encodeURIComponent(xeroRedirectUri)}`,
      );
      if (!authRes.ok) throw new Error('Failed to get Xero auth URL');
      const authUrl: string = (await authRes.text()).replace(/^"|"$/g, '');

      // 3. Redirect browser to Xero for authorisation
      window.location.href = authUrl;
    } catch (e: any) {
      setError(e.message || 'Failed to connect Xero.');
      setConnecting(false);
    }
  };

  const handleXeroDisconnect = async () => {
    if (!confirm('Disconnect Xero?')) return;
    setSaving(true);
    try {
      // Remove from tenantIntegrationCredential
      const credsRes = await fetch(`${apiUrl}/integrations/tenant/${tenantId}`);
      if (credsRes.ok) {
        const creds = await credsRes.json();
        const xeroCred = Array.isArray(creds) ? creds.find((c: any) => c.provider === 'xero') : null;
        if (xeroCred) await fetch(`${apiUrl}/integrations/${xeroCred.id}`, { method: 'DELETE' });
      }
      setXeroConnected(false);
      setSavedType(null);
      setXeroForm({ clientId: '', clientSecret: '' });
      setSuccessMsg('Xero disconnected.');
    } catch {
      setError('Failed to disconnect.');
    } finally {
      setSaving(false);
    }
  };

  const handleSelect = (provider: Provider) => {
    setSelected(provider);
    setError('');
    setSuccessMsg('');
  };

  const PROVIDERS: { id: Provider; label: string; subtitle: string }[] = [
    { id: 'none',  label: 'None (Inbuilt)',  subtitle: 'Use built-in invoicing — no external integration' },
    { id: 'saasu', label: 'Saasu', subtitle: 'Australian cloud accounting & invoicing' },
    { id: 'xero',  label: 'Xero',  subtitle: 'Cloud-based accounting software' },
  ];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center justify-center py-16">
        <Loader2 size={24} className="animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <KeyRound size={15} className="text-blue-500" />
        <div>
          <h2 className="text-sm font-semibold text-gray-700">Invoice Account Integration</h2>
          <p className="text-xs text-gray-400 mt-0.5">Connect your accounting software to sync invoices automatically.</p>
        </div>
      </div>

      {/* Radio list */}
      <div className="space-y-2">
        {PROVIDERS.map(p => {
          const isSelected = selected === p.id;
          const isSaved = (p.id === 'none' && savedType === 'inbuilt')
            || (p.id === 'saasu' && savedType === 'saasu')
            || (p.id === 'xero' && savedType === 'xero');

          return (
            <label key={p.id} className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
              isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300 bg-white'
            }`}>
              <input type="radio" name="provider" value={p.id} checked={isSelected}
                onChange={() => handleSelect(p.id)} className="accent-blue-500 w-4 h-4 shrink-0" />
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center font-bold text-sm shrink-0 ${
                p.id === 'none'  ? 'bg-gray-50 border-gray-200 text-gray-400' :
                p.id === 'saasu' ? 'bg-orange-50 border-orange-200 text-orange-500' :
                                   'bg-blue-50 border-blue-200 text-blue-600'
              }`}>
                {p.id === 'none' ? <Link2Off size={16} /> : p.id === 'saasu' ? 'S' : 'X'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">{p.label}</p>
                <p className="text-xs text-gray-400">{p.subtitle}</p>
              </div>
              {isSaved && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full shrink-0">
                  <Check size={10} /> {p.id === 'xero' && xeroConnected ? 'Connected' : 'Saved'}
                </span>
              )}
            </label>
          );
        })}
      </div>

      {/* Config panel */}
      <div className="border-t border-gray-100 pt-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600">
            <AlertCircle size={14} className="shrink-0 mt-0.5" /> {error}
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-100 rounded-xl text-xs text-green-600">
            <Check size={14} /> {successMsg}
          </div>
        )}

        {/* ── None ── */}
        {selected === 'none' && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">Use the built-in invoicing system. No external integration.</p>
            <button onClick={() => saveSettings('inbuilt', {})} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gray-600 rounded-xl hover:bg-gray-700 disabled:opacity-50 transition-colors">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              {saving ? 'Saving…' : 'Save as Inbuilt'}
            </button>
          </div>
        )}

        {/* ── Saasu ── */}
        {selected === 'saasu' && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-gray-500">Enter your Saasu API credentials</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* <div className="sm:col-span-2">
                <Field icon={<Globe size={14} />} label="Base URL" value={saasuForm.baseUrl}
                  onChange={v => setSaasuForm(f => ({ ...f, baseUrl: v }))} placeholder="https://api.saasu.com" required />
              </div> */}
              <Field icon={<User size={14} />} label="Email" value={saasuForm.email}
                onChange={v => setSaasuForm(f => ({ ...f, email: v }))} placeholder="you@example.com" required />
              <Field icon={<KeyRound size={14} />} label="File ID" value={saasuForm.fileId}
                onChange={v => setSaasuForm(f => ({ ...f, fileId: v }))} placeholder="Your Saasu File ID" required />
              <div className="sm:col-span-2">
                <Field icon={<Lock size={14} />} label="Access Key" value={saasuForm.accessKey}
                  onChange={v => setSaasuForm(f => ({ ...f, accessKey: v }))} type="password"
                  placeholder="Your Saasu Access Key" required />
              </div>
            </div>
            <button onClick={() => saveSettings('saasu', { ...saasuForm })}
              disabled={saving || !saasuForm.email || !saasuForm.fileId || !saasuForm.accessKey}
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-500 rounded-xl hover:bg-orange-600 disabled:opacity-50 transition-colors">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
              {saving ? 'Saving…' : 'Save Saasu Settings'}
            </button>
          </div>
        )}

        {/* ── Xero ── */}
        {selected === 'xero' && (
          <div className="space-y-4">
            {xeroConnected ? (
              /* Already connected */
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                  <Check size={16} className="text-green-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-green-700">Xero is connected</p>
                    <p className="text-xs text-green-600 mt-0.5">Your account is authorised. Invoices will sync to Xero automatically.</p>
                  </div>
                </div>
                <div className="flex gap-3 flex-wrap">
                  <button onClick={handleXeroConnect} disabled={connecting || !xeroForm.clientId}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 border border-blue-200 rounded-xl hover:bg-blue-50 disabled:opacity-50 transition-colors">
                    {connecting ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                    Reconnect
                  </button>
                  <button onClick={handleXeroDisconnect} disabled={saving}
                    className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700 transition-colors">
                    {saving ? <Loader2 size={13} className="animate-spin" /> : <Link2Off size={13} />}
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              /* Not yet connected — show credential form */
              <div className="space-y-4">
                <p className="text-xs font-medium text-gray-500">Enter your Xero app credentials to authorise</p>

                {/* Redirect URI info */}
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl space-y-1">
                  <p className="text-xs font-medium text-blue-700">Redirect URI (add this in your Xero app)</p>
                  <p className="text-xs text-blue-600 font-mono break-all">{xeroRedirectUri}</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <Field icon={<KeyRound size={14} />} label="Client ID" value={xeroForm.clientId}
                    onChange={v => setXeroForm(f => ({ ...f, clientId: v }))}
                    placeholder="9913D9BF29B649B4B37DD385AF1FE1AA" required />
                  <div>
                    <Field icon={<Lock size={14} />} label="Client Secret" value={xeroForm.clientSecret}
                      onChange={v => setXeroForm(f => ({ ...f, clientSecret: v }))}
                      type="password" placeholder={savedType === 'xero' ? '••••••••  (saved — enter to change)' : 'Your Xero Client Secret'} required />
                    {savedType === 'xero' && !xeroForm.clientSecret && (
                      <p className="text-xs text-gray-400 mt-1">A secret is already saved. Leave blank to keep it, or enter a new one to replace it.</p>
                    )}
                  </div>
                </div>

                <button onClick={handleXeroConnect}
                  disabled={connecting || !xeroForm.clientId || (!xeroForm.clientSecret && savedType !== 'xero')}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  {connecting ? <Loader2 size={14} className="animate-spin" /> : <ExternalLink size={14} />}
                  {connecting ? 'Redirecting to Xero…' : 'Connect with Xero'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
