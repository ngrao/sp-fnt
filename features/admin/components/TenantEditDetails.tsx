'use client';

import { X, Edit, Save, ArrowLeft } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Card } from "@/shared/ui/card";
import { FormButton } from '@/shared/ui/form-components';
import { API_BASE_URL, API_ENDPOINTS } from '@/shared/lib/config/config';

interface TenantData {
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
  mobile?: string;
}

interface TenantEditDetailsProps {
  tenantId: string;
  onBack: () => void;
  onSave?: () => void;
}

export default function TenantEditDetails({
  tenantId,
  onBack,
  onSave
}: TenantEditDetailsProps) {
  const [tenant, setTenant] = useState<TenantData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [formData, setFormData] = useState<TenantData | null>(null);

  // Fetch tenant details
  useEffect(() => {
    const fetchTenant = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.list}/${tenantId}`);

        if (!response.ok) {
          throw new Error('Failed to fetch tenant details');
        }

        const data = await response.json();
        setTenant(data);
        setFormData(data);
      } catch (err) {
        console.error('Error fetching tenant:', err);
        setError(err instanceof Error ? err.message : 'Failed to load tenant details');
      } finally {
        setLoading(false);
      }
    };

    if (tenantId) {
      fetchTenant();
    }
  }, [tenantId]);

  const handleInputChange = (field: keyof TenantData, value: string) => {
    if (formData) {
      setFormData({ ...formData, [field]: value });
    }
  };

  const handleSaveSection = async (section: string) => {
    if (!formData) return;

    try {
      setSaving(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.update}/${tenantId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to update tenant');
      }

      const updatedTenant = await response.json();
      setTenant(updatedTenant);
      setEditingSection(null);

      if (onSave) {
        onSave();
      }
    } catch (err) {
      console.error('Error updating tenant:', err);
      setError(err instanceof Error ? err.message : 'Failed to update tenant');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setFormData(tenant);
    setEditingSection(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading tenant details...</span>
      </div>
    );
  }

  if (error && !tenant) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
          <X className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
        <button
          onClick={onBack}
          className="mt-4 flex items-center text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="tenant-edit-container p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <button
            onClick={onBack}
            className="flex items-center text-gray-600 hover:text-gray-800 mr-4"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back
          </button>
          <h2 className="text-xl font-semibold text-gray-900">Edit Contractor Details</h2>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center">
          <X className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {/* Review Cards Grid - Similar to ReviewDetails */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Account Details Card */}
        <Card className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Account Details</h3>
            {editingSection === 'account' ? (
              <div className="flex gap-2">
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSaveSection('account')}
                  disabled={saving}
                  className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            ) : (
              <Edit
                className="h-5 w-5 text-gray-400 hover:text-blue-600 cursor-pointer"
                onClick={() => setEditingSection('account')}
              />
            )}
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Username:</span>
              {editingSection === 'account' ? (
                <input
                  type="text"
                  value={formData?.name || ''}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.name || 'Not provided'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Email:</span>
              {editingSection === 'account' ? (
                <input
                  type="email"
                  value={formData?.email || ''}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.email || 'Not provided'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Contact Number:</span>
              {editingSection === 'account' ? (
                <input
                  type="tel"
                  value={formData?.mobile || formData?.phone || ''}
                  onChange={(e) => handleInputChange('mobile', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.mobile || tenant?.phone || 'Not provided'}</span>
              )}
            </div>
          </div>
        </Card>

        {/* Company Details Card */}
        <Card className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Company Details</h3>
            {editingSection === 'company' ? (
              <div className="flex gap-2">
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSaveSection('company')}
                  disabled={saving}
                  className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            ) : (
              <Edit
                className="h-5 w-5 text-gray-400 hover:text-blue-600 cursor-pointer"
                onClick={() => setEditingSection('company')}
              />
            )}
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Company Name:</span>
              {editingSection === 'company' ? (
                <input
                  type="text"
                  value={formData?.companyName || ''}
                  onChange={(e) => handleInputChange('companyName', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.companyName || 'Not provided'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">ABN:</span>
              {editingSection === 'company' ? (
                <input
                  type="text"
                  value={formData?.abn || ''}
                  onChange={(e) => handleInputChange('abn', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.abn || 'Not provided'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Phone:</span>
              {editingSection === 'company' ? (
                <input
                  type="tel"
                  value={formData?.phone || ''}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.phone || 'Not provided'}</span>
              )}
            </div>
          </div>
        </Card>

        {/* Plan Details Card */}
        <Card className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Plan Details</h3>
            {editingSection === 'plan' ? (
              <div className="flex gap-2">
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSaveSection('plan')}
                  disabled={saving}
                  className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            ) : (
              <Edit
                className="h-5 w-5 text-gray-400 hover:text-blue-600 cursor-pointer"
                onClick={() => setEditingSection('plan')}
              />
            )}
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Plan:</span>
              {editingSection === 'plan' ? (
                <select
                  value={formData?.plan || 'free'}
                  onChange={(e) => handleInputChange('plan', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                >
                  <option value="free">Free</option>
                  <option value="basic">Basic</option>
                  <option value="standard">Standard</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              ) : (
                <span className="text-gray-900 text-sm capitalize">{tenant?.plan || 'Free'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Contact Email:</span>
              {editingSection === 'plan' ? (
                <input
                  type="email"
                  value={formData?.contactEmail || ''}
                  onChange={(e) => handleInputChange('contactEmail', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.contactEmail || tenant?.email || 'Not provided'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Status:</span>
              {editingSection === 'plan' ? (
                <select
                  value={formData?.status || 'active'}
                  onChange={(e) => handleInputChange('status', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="trialing">Trialing</option>
                  <option value="suspended">Suspended</option>
                </select>
              ) : (
                <span className={`text-sm capitalize ${
                  tenant?.status?.toLowerCase() === 'active' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {tenant?.status || 'Active'}
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* Billing Details Card */}
        <Card className="p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Billing Details</h3>
            {editingSection === 'billing' ? (
              <div className="flex gap-2">
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSaveSection('billing')}
                  disabled={saving}
                  className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            ) : (
              <Edit
                className="h-5 w-5 text-gray-400 hover:text-blue-600 cursor-pointer"
                onClick={() => setEditingSection('billing')}
              />
            )}
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Billing Contact:</span>
              {editingSection === 'billing' ? (
                <input
                  type="text"
                  value={formData?.billingContact || ''}
                  onChange={(e) => handleInputChange('billingContact', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.billingContact || 'Not provided'}</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 text-sm">Contact Name:</span>
              {editingSection === 'billing' ? (
                <input
                  type="text"
                  value={formData?.contactName || ''}
                  onChange={(e) => handleInputChange('contactName', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm w-48"
                />
              ) : (
                <span className="text-gray-900 text-sm">{tenant?.contactName || 'Not provided'}</span>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-4 mt-8">
        <FormButton
          onClick={onBack}
          className="h-11 px-6 bg-gray-100 text-gray-700 hover:bg-gray-200"
        >
          Cancel
        </FormButton>
        <FormButton
          onClick={() => {
            handleSaveSection('all');
            onBack();
          }}
          disabled={saving}
          className="h-11 px-6"
        >
          {saving ? 'Saving...' : 'Save All Changes'}
        </FormButton>
      </div>
    </div>
  );
}
