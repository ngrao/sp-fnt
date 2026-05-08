'use client';
import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  Building2, Mail, Phone, MapPin, CreditCard, User, Hash,
  Briefcase, Shield, Calendar, CheckCircle, Clock, Edit2, Save, X, Loader2, Camera,
} from 'lucide-react';
import { validateEmail, validatePhone, validateRequired, validateLength } from '@/shared/lib/validation/validationMessages';

interface Tenant {
  id: string;
  name: string;
  companyName?: string;
  email?: string;
  phone?: string;
  abn?: string;
  plan?: string;
  status?: string;
  contactName?: string;
  contactEmail?: string;
  billingContact?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  subdomain?: string;
  trialEndsAt?: string;
  createdAt?: string;
  logoUrl?: string;
}

function ProfileField({
  icon,
  label,
  value,
  editing,
  field,
  onChange,
  error,
  required,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  editing: boolean;
  field: string;
  onChange: (field: string, value: string) => void;
  error?: string;
  required?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1 p-2 bg-blue-50 rounded-lg text-blue-600 shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-0.5">
          {label}{required ? ' *' : ''}
        </p>
        {editing ? (
          <>
            <input
              type="text"
              value={value ?? ''}
              onChange={e => onChange(field, e.target.value)}
              className={`w-full text-sm text-gray-800 border rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400 ${error ? 'border-red-500' : 'border-gray-300'}`}
            />
            {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
          </>
        ) : (
          <p className="text-sm text-gray-800 truncate">{value || <span className="text-gray-400 italic">Not set</span>}</p>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status?: string }) {
  const isActive = status?.toLowerCase() === 'active';
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
      isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
    }`}>
      {isActive ? <CheckCircle size={12} /> : <Clock size={12} />}
      {status || 'Unknown'}
    </span>
  );
}

export default function CompanyDetails({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Tenant>>({});
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const logoInputRef = useRef<HTMLInputElement>(null);

  const validateForm = (): boolean => {
    const e: Record<string, string> = {};
    let c = validateRequired(form.companyName ?? '', 'Company name');
    if (c.isValid) c = validateLength(form.companyName ?? '', 2, undefined, 'Company name');
    if (!c.isValid) e.companyName = c.message;
    c = validateRequired(form.name ?? '', 'Trading name');
    if (c.isValid) c = validateLength(form.name ?? '', 2, undefined, 'Trading name');
    if (!c.isValid) e.name = c.message;
    c = validateRequired(form.abn ?? '', 'ABN');
    if (c.isValid) {
      const abn = (form.abn ?? '').replace(/\s/g, '');
      if (!/^\d{11}$/.test(abn)) c = { isValid: false, message: 'ABN must be 11 digits', type: 'error' as const, cssClass: 'form-validation-error' };
    }
    if (!c.isValid) e.abn = c.message;
    c = validateRequired(form.contactName ?? '', 'Contact name');
    if (c.isValid) c = validateLength(form.contactName ?? '', 2, undefined, 'Contact name');
    if (!c.isValid) e.contactName = c.message;
    c = validateEmail(form.contactEmail ?? '');
    if (!c.isValid) e.contactEmail = c.message;
    c = validateEmail(form.email ?? '');
    if (!c.isValid) e.email = c.message;
    c = validatePhone(form.phone ?? '');
    if (!c.isValid) e.phone = c.message;
    c = validateRequired(form.billingContact ?? '', 'Billing contact');
    if (c.isValid) c = validateLength(form.billingContact ?? '', 2, undefined, 'Billing contact');
    if (!c.isValid) e.billingContact = c.message;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/tenants/${tenantId}`);
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        setTenant(data);
        setForm(data);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!tenantId) return;
    if (!validateForm()) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiUrl}/tenants/${tenantId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      setTenant(data);
      setForm(data);
      setEditing(false);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2000);
    } catch {
      alert('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(tenant ?? {});
    setEditing(false);
    setErrors({});
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !tenantId) return;
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const res = await fetch(`${apiUrl}/tenants/${tenantId}/logo`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTenant(data);
      setForm(data);
    } catch {
      alert('Failed to upload logo.');
    } finally {
      setLogoUploading(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        No tenant data found.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Logo / Avatar */}
          <div
            className="relative w-16 h-16 rounded-2xl shrink-0 cursor-pointer group"
            onClick={() => logoInputRef.current?.click()}
            title="Click to upload logo"
          >
            {form.logoUrl ? (
              <Image
                src={form.logoUrl}
                alt="Company logo"
                fill
                className="object-cover rounded-2xl"
                unoptimized
              />
            ) : (
              <div className="w-full h-full rounded-2xl bg-blue-600 flex items-center justify-center text-white text-2xl font-bold">
                {(form.companyName || form.name || '?')[0].toUpperCase()}
              </div>
            )}
            {/* Hover overlay */}
            <div className="absolute inset-0 rounded-2xl bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              {logoUploading
                ? <Loader2 size={18} className="text-white animate-spin" />
                : <Camera size={18} className="text-white" />
              }
            </div>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
          />
          <div>
            <h1 className="text-xl font-bold text-gray-900">{form.companyName || form.name}</h1>
            {form.name && form.companyName && (
              <p className="text-sm text-gray-500">{form.name}</p>
            )}
            <div className="mt-1">
              <StatusBadge status={form.status} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {editing ? (
            <>
              <button
                onClick={handleCancel}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <X size={15} /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {saving ? 'Saving…' : savedOk ? 'Saved!' : 'Save'}
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-500 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
            >
              <Edit2 size={15} /> Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Business Details */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Building2 size={15} className="text-blue-500" /> Business Details
          </h2>
          <ProfileField icon={<Building2 size={15} />} label="Company Name" value={form.companyName} editing={editing} field="companyName" onChange={handleChange} error={errors.companyName} required />
          <ProfileField icon={<Briefcase size={15} />} label="Trading Name" value={form.name} editing={editing} field="name" onChange={handleChange} error={errors.name} required />
          <ProfileField icon={<Hash size={15} />} label="ABN" value={form.abn} editing={editing} field="abn" onChange={handleChange} error={errors.abn} required />
          <ProfileField icon={<Shield size={15} />} label="Plan" value={form.plan} editing={false} field="plan" onChange={handleChange} />
          {form.subdomain && (
            <ProfileField icon={<Hash size={15} />} label="Subdomain" value={form.subdomain} editing={false} field="subdomain" onChange={handleChange} />
          )}
          {tenant.trialEndsAt && (
            <div className="flex items-start gap-3">
              <div className="mt-1 p-2 bg-blue-50 rounded-lg text-blue-600 shrink-0"><Calendar size={15} /></div>
              <div>
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-0.5">Trial Ends</p>
                <p className="text-sm text-gray-800">{new Date(tenant.trialEndsAt).toLocaleDateString()}</p>
              </div>
            </div>
          )}
        </div>

        {/* Contact Details */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <User size={15} className="text-blue-500" /> Contact Details
          </h2>
          <ProfileField icon={<User size={15} />} label="Contact Name" value={form.contactName} editing={editing} field="contactName" onChange={handleChange} error={errors.contactName} required />
          <ProfileField icon={<Mail size={15} />} label="Contact Email" value={form.contactEmail} editing={editing} field="contactEmail" onChange={handleChange} error={errors.contactEmail} required />
          <ProfileField icon={<Mail size={15} />} label="Account Email" value={form.email} editing={editing} field="email" onChange={handleChange} error={errors.email} required />
          <ProfileField icon={<Phone size={15} />} label="Phone" value={form.phone} editing={editing} field="phone" onChange={handleChange} error={errors.phone} required />
          <ProfileField icon={<CreditCard size={15} />} label="Billing Contact" value={form.billingContact} editing={editing} field="billingContact" onChange={handleChange} error={errors.billingContact} required />
        </div>

        {/* Address */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5 md:col-span-2">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <MapPin size={15} className="text-blue-500" /> Address
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <ProfileField icon={<MapPin size={15} />} label="Street Address" value={form.address} editing={editing} field="address" onChange={handleChange} />
            <ProfileField icon={<MapPin size={15} />} label="City" value={form.city} editing={editing} field="city" onChange={handleChange} />
            <ProfileField icon={<MapPin size={15} />} label="State" value={form.state} editing={editing} field="state" onChange={handleChange} />
            <ProfileField icon={<MapPin size={15} />} label="Postal Code" value={form.postalCode} editing={editing} field="postalCode" onChange={handleChange} />
          </div>
        </div>

      </div>

      {/* Account info footer */}
      {tenant.createdAt && (
        <p className="text-center text-xs text-gray-400">
          Account created {new Date(tenant.createdAt).toLocaleDateString('en-AU', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      )}

    </div>
  );
}
