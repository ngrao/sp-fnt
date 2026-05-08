
'use client';

import React from 'react';
import Link from 'next/link';
import { API_BASE_URL } from '../../../lib/config';

const plans = [
  { name: 'Free Trial', desc: 'Try all core features with up to 5 users.', price: '$0 for 30 days', badge: '30 days', features: ['All core features', 'up to 5 users'], value: 'free' },
  { name: 'Standard', desc: 'Try all core features with up to 5 users.', price: '$49/month', badge: '$49/month', features: ['All core features', 'up to 5 users'], value: 'standard' },
  { name: 'Professional', desc: 'Try all core features with up to 5 users.', price: '$99/month', badge: '$99/month', features: ['All core features', 'up to 5 users'], value: 'pro' },
  { name: 'Enterprise', desc: 'Try all core features with up to 5 users.', price: 'Contact', badge: '', features: ['All core features', 'up to 5 users'], value: 'enterprise' },
];

const steps = [
  'Account Details',
  'Company Details',
  'Plan Details',
  'Payment Details',
  'Review & Create',
];

const Stepper = ({ currentStep }: { currentStep: number }) => (
  <div className="flex items-center justify-center mb-8 px-2 sm:px-4">
    {steps.map((label, idx) => (
      <React.Fragment key={label}>
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mb-2 ${idx <= currentStep ? 'bg-blue-900 text-white' : 'bg-gray-200 text-gray-400'}`}>{idx + 1}</div>
          <span className={`text-xs font-medium ${idx <= currentStep ? 'text-[#11344D]' : 'text-gray-400'}`}>{label}</span>
        </div>
        {idx < steps.length - 1 && <div className="w-12 h-0.5 bg-gray-300 mx-2" />}
      </React.Fragment>
    ))}
  </div>
);



const SignupWizard: React.FC = () => {
  // Notification state
  const [notification, setNotification] = React.useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };
  const [currentStep, setCurrentStep] = React.useState(0);
  const [formData, setFormData] = React.useState<any>({ plan: 'free' });
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpLoading, setOtpLoading] = React.useState(false);
  const [otpError, setOtpError] = React.useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = React.useState<string | null>(null);
  const [otpToken, setOtpToken] = React.useState<string | null>(null); // store token from API
  const [otpVerifyLoading, setOtpVerifyLoading] = React.useState(false);
  const [otpVerifyError, setOtpVerifyError] = React.useState<string | null>(null);
  const [otpVerifySuccess, setOtpVerifySuccess] = React.useState<string | null>(null);
  const [otpMethod, setOtpMethod] = React.useState<'email' | 'sms'>('sms');
  // Validation state
  const [errors, setErrors] = React.useState<any>({});

  // Validation logic for each step
  const validateStep = () => {
    let stepErrors: any = {};
    if (currentStep === 0) {
      // Account Details
      if (!formData.mobile) {
        stepErrors.mobile = 'Mobile number is required.';
      }
      if (!formData.email) {
        stepErrors.email = 'Email is required.';
      } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(formData.email)) {
        stepErrors.email = 'Invalid email address.';
      }
      if (!formData.password) {
        stepErrors.password = 'Password / PIN / OTP is required.';
      } else if (formData.password.length < 4) {
        stepErrors.password = 'Password must be at least 4 characters.';
      }
    } else if (currentStep === 1) {
      // Company Details
      if (!formData.companyName) stepErrors.companyName = 'Company Name is required.';
      if (!formData.primaryContact) stepErrors.primaryContact = 'Primary Contact Name is required.';
      if (!formData.companyPhone) stepErrors.companyPhone = 'Phone is required.';
      if (!formData.abn) stepErrors.abn = 'ABN is required.';
      if (!formData.contactEmail) {
        stepErrors.contactEmail = 'Contact Email is required.';
      } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(formData.contactEmail)) {
        stepErrors.contactEmail = 'Invalid email address.';
      }
    } else if (currentStep === 2) {
      // Plan Details
      if (!formData.plan) stepErrors.plan = 'Please select a plan.';
    } else if (currentStep === 3) {
      // Payment Details
      if (!formData.paymentMethod) stepErrors.paymentMethod = 'Please select a payment method.';
      if (!formData.cardholder) stepErrors.cardholder = 'Cardholder Name is required.';
      if (!formData.cardNumber) stepErrors.cardNumber = 'Card Number is required.';
      else if (!/^\d{16}$/.test(formData.cardNumber.replace(/\s/g, ''))) stepErrors.cardNumber = 'Card Number must be exactly 16 digits.';
      if (!formData.expiry) stepErrors.expiry = 'Expiry is required.';
      else if (!/^(0[1-9]|1[0-2])\/(\d{2})$/.test(formData.expiry)) stepErrors.expiry = 'Expiry must be in MM/YY format.';
      if (!formData.cvc) stepErrors.cvc = 'CVC is required.';
      else if (!/^\d{3,4}$/.test(formData.cvc)) stepErrors.cvc = 'CVC is invalid.';
    }
    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) {
      // Block navigation on step 0 if OTP token not present
      if (currentStep === 0 && !otpToken) {
        setOtpVerifyError('Please validate your OTP before continuing.');
        return;
      }
      if (currentStep < steps.length - 1) setCurrentStep(currentStep + 1);
    }
  };
  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors((prev: any) => ({ ...prev, [e.target.name]: undefined }));
  };

  // Send OTP API call
  const handleSendOtp = async () => {
    setOtpLoading(true);
    setOtpError(null);
    setOtpSuccess(null);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email })
      });
      if (!res.ok) {
        let errorMsg = 'Failed to send OTP';
        try {
          const data = await res.json();
          if (data && data.message) errorMsg = data.message;
        } catch {}
        throw new Error(errorMsg);
      }
      setOtpSent(true);
      setOtpSuccess('OTP sent successfully!');
    } catch (err: any) {
      setOtpError(err.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  // OTP verify API call
  const handleVerifyOtp = async () => {
    setOtpVerifyLoading(true);
    setOtpVerifyError(null);
    setOtpVerifySuccess(null);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, otp: formData.password, username: formData.username })
      });
      if (!res.ok) throw new Error('OTP verification failed');
      const data = await res.json();
      // Accept either token or access_token from backend
      const token = data.token || data.access_token;
      if (!token) throw new Error('No token received from server');
      setOtpToken(token);
      setOtpVerifySuccess('OTP verified! You can continue.');
    } catch (err: any) {
      setOtpVerifyError(err.message || 'OTP verification failed');
      setOtpToken(null);
    } finally {
      setOtpVerifyLoading(false);
    }
  };

  // --- UI for each step ---
  let stepContent = null;
  if (currentStep === 0) {
    stepContent = (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left column */}
        <div className="flex flex-col gap-2">
          <label className="block text-sm font-medium">User Name <span className="text-xs text-gray-400">Optional if using email/mobile</span></label>
          <input name="username" tabIndex={1} className={`border rounded px-3 py-2 w-full ${errors.username ? 'border-red-500' : ''}`} placeholder="Jhon" onChange={handleChange} value={formData.username || ''} />
          {errors.username && <div className="text-xs text-red-500">{errors.username}</div>}

          <label className="block text-sm font-medium mt-2">Mobile Number <span className="text-xs text-red-500">*</span></label>
          <input name="mobile" tabIndex={3} className={`border rounded px-3 py-2 w-full ${errors.mobile ? 'border-red-500' : ''}`} placeholder="+61 400 000 000" onChange={handleChange} value={formData.mobile || ''} />
          {errors.mobile && <div className="text-xs text-red-500">{errors.mobile}</div>}

          <div className="flex gap-2 mt-2">
            <button type="button" className={`flex-1 flex items-center justify-center border rounded px-2 py-1 ${otpMethod === 'email' ? 'bg-[#11344D] text-white' : 'bg-white text-[#11344D]'}`} onClick={() => setOtpMethod('email')}><span className="mr-1">📧</span>Email</button>
            <button type="button" className={`flex-1 flex items-center justify-center border rounded px-2 py-1 ${otpMethod === 'sms' ? 'bg-[#11344D] text-white' : 'bg-white text-[#11344D]'}`} onClick={() => setOtpMethod('sms')}><span className="mr-1">💬</span>SMS</button>
          </div>

          <div className="flex gap-2 mt-2">
            <button
              type="button"
              className="border rounded px-3 py-2 w-1/2 disabled:opacity-60"
              onClick={handleSendOtp}
              disabled={otpLoading || !formData.email}
            >
              {otpLoading ? 'Sending...' : 'Send OTP'}
            </button>
            <button
              type="button"
              className={`border rounded px-3 py-2 w-1/2 disabled:opacity-60 ${otpToken ? 'bg-green-100 border-green-500 text-green-700' : ''}`}
              disabled={!otpSent || otpVerifyLoading || !formData.password}
              onClick={handleVerifyOtp}
            >
              {otpVerifyLoading ? 'Verifying...' : 'Validate OTP'} <span className="text-[10px] ml-1">(SMS)</span>
            </button>
          </div>
          {/* No extra OTP input here; only use Password / PIN / OTP field in right column */}
          {otpError && <div className="text-xs text-red-500 mt-1">{otpError}</div>}
          {otpSuccess && <div className="text-xs text-green-600 mt-1">{otpSuccess}</div>}
          {otpVerifyError && <div className="text-xs text-red-500 mt-1">{otpVerifyError}</div>}
          {otpVerifySuccess && <div className="text-xs text-green-600 mt-1">{otpVerifySuccess}</div>}
          {/* Only show one success message, not both otpVerifySuccess and otpToken */}
          <div className="text-xs text-gray-400 mt-1">code will be expire in 5 minutes.</div>
        </div>
        {/* Right column */}
        <div className="flex flex-col gap-2">
          <label className="block text-sm font-medium">Email</label>
          <input name="email" tabIndex={2} className={`border rounded px-3 py-2 w-full ${errors.email ? 'border-red-500' : ''}`} placeholder="Namecompany.com" onChange={handleChange} value={formData.email || ''} />
          {errors.email && <div className="text-xs text-red-500">{errors.email}</div>}
          <div className="flex justify-between items-center mt-2">
            <label className="block text-sm font-medium">Password / PIN / OTP</label>
            <span className="text-xs text-gray-400">Pick one for signup</span>
          </div>
          <input name="password" type="password" className={`border rounded px-3 py-2 w-full ${errors.password ? 'border-red-500' : ''}`} placeholder="••••••••••" onChange={handleChange} value={formData.password ?? ''} autoComplete="new-password" />
          {errors.password && <div className="text-xs text-red-500">{errors.password}</div>}
        </div>
      </div>
    );
  } else if (currentStep === 1) {
    // Company Details Step
    stepContent = (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div>
          <label className="block text-sm font-medium mb-1">Company Name</label>
          <input name="companyName" className={`border rounded px-3 py-2 w-full mb-1 ${errors.companyName ? 'border-red-500' : ''}`} placeholder="ABC Contractors Pvt Ltd" onChange={handleChange} value={formData.companyName || ''} />
          {errors.companyName && <div className="text-xs text-red-500 mb-2">{errors.companyName}</div>}
          <label className="block text-sm font-medium mb-1">Primary Contact Name</label>
          <input name="primaryContact" className={`border rounded px-3 py-2 w-full mb-1 ${errors.primaryContact ? 'border-red-500' : ''}`} placeholder="Alex" onChange={handleChange} value={formData.primaryContact || ''} />
          {errors.primaryContact && <div className="text-xs text-red-500 mb-2">{errors.primaryContact}</div>}
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input name="companyPhone" className={`border rounded px-3 py-2 w-full mb-1 ${errors.companyPhone ? 'border-red-500' : ''}`} placeholder="+61 400 000 000" onChange={handleChange} value={formData.companyPhone || ''} />
          {errors.companyPhone && <div className="text-xs text-red-500 mb-2">{errors.companyPhone}</div>}
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm font-medium">ABN</label>
            <span className="text-xs text-gray-400">Required for AU</span>
          </div>
          <input name="abn" className={`border rounded px-3 py-2 w-full mb-1 ${errors.abn ? 'border-red-500' : ''}`} placeholder="12 345 678 901" onChange={handleChange} value={formData.abn || ''} />
          {errors.abn && <div className="text-xs text-red-500 mb-2">{errors.abn}</div>}
          <label className="block text-sm font-medium mb-1">Contact Email</label>
          <input name="contactEmail" className={`border rounded px-3 py-2 w-full mb-1 ${errors.contactEmail ? 'border-red-500' : ''}`} placeholder="Name@company.com" onChange={handleChange} value={formData.contactEmail || ''} />
          {errors.contactEmail && <div className="text-xs text-red-500 mb-2">{errors.contactEmail}</div>}
          <div className="flex justify-between items-center mb-1">
            <label className="block text-sm font-medium">Billing Contact <span className="text-xs text-gray-400">(Optional)</span></label>
            <span className="text-xs text-gray-400">Name or Email</span>
          </div>
          <input name="billingContact" className="border rounded px-3 py-2 w-full mb-4" placeholder="Billing@acame.com.au" onChange={handleChange} value={formData.billingContact || ''} />
        </div>
      </div>
    );
  } else if (currentStep === 2) {
    stepContent = (
      <div>
        <h2 className="text-xl font-bold mb-6 text-center">Choose Your Plan</h2>
        {errors.plan && <div className="text-xs text-red-500 mb-2 text-center">{errors.plan}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {plans.map((plan) => (
            <div key={plan.value} className={`border rounded p-4 relative flex flex-col ${formData.plan === plan.value ? 'border-green-500 bg-green-50' : 'bg-white'}`}>
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-[#11344D]">{plan.name}</span>
                {plan.badge && <span className="text-xs border rounded px-2 py-0.5 bg-gray-100">{plan.badge}</span>}
              </div>
              <div className="text-xs mb-2">{plan.desc}</div>
              <ul className="text-xs mb-2">
                {plan.features.map((f) => <li key={f}>✔ {f}</li>)}
              </ul>
              <div className="flex gap-2 mt-auto">
                {plan.value === 'free' && <button className="bg-green-600 text-white px-3 py-1 rounded text-xs" disabled>Selected</button>}
                {plan.value !== 'free' && <button className="border px-3 py-1 rounded text-xs" onClick={() => setFormData({ ...formData, plan: plan.value })}>{formData.plan === plan.value ? 'Selected' : plan.value === 'enterprise' ? 'Contact' : 'Select'}</button>}
                <button className="border px-3 py-1 rounded text-xs">More</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  } else if (currentStep === 3) {
    // Payment Details Step
    const paymentMethods = [
      { label: 'Credit / Debit card', value: 'card', icon: '💳' },
      { label: 'Bank (BSB & Account)', value: 'bank', icon: '🏦' },
      { label: 'Pay Pal', value: 'paypal', icon: '💲' },
      { label: 'Direct Debit Authority', value: 'direct', icon: '📝' },
    ];
    stepContent = (
      <div>
        <div className="flex flex-col items-center w-full mb-6">
          <div className="flex flex-row flex-nowrap gap-2 w-full max-w-lg justify-center">
            {paymentMethods.map((m) => (
              <button
                key={m.value}
                type="button"
                className={`flex items-center gap-1 border rounded px-3 py-1 shadow-sm text-xs font-medium whitespace-nowrap ${formData.paymentMethod === m.value ? 'bg-[#11344D] text-white' : 'bg-white text-[#11344D]'}`}
                onClick={() => { setFormData({ ...formData, paymentMethod: m.value }); setErrors((prev: any) => ({ ...prev, paymentMethod: undefined })); }}
              >
                <span>{m.icon}</span> {m.label}
              </button>
            ))}
          </div>
          {errors.paymentMethod && <div className="text-xs text-red-500 mt-2">{errors.paymentMethod}</div>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div>
            <label className="block text-sm font-medium mb-1">Cardholder Name</label>
            <input name="cardholder" className={`border rounded px-3 py-2 w-full mb-1 ${errors.cardholder ? 'border-red-500' : ''}`} placeholder="Alex Jhonson" onChange={handleChange} value={formData.cardholder || ''} />
            {errors.cardholder && <div className="text-xs text-red-500 mb-2">{errors.cardholder}</div>}
            <label className="block text-sm font-medium mb-1">Expiry</label>
            <input
              name="expiry"
              className={`border rounded px-3 py-2 w-full mb-1 ${errors.expiry ? 'border-red-500' : ''}`}
              placeholder="MM/YY"
              maxLength={5}
              onChange={e => {
                let value = e.target.value.replace(/[^\d]/g, '');
                if (value.length > 2) value = value.slice(0, 2) + '/' + value.slice(2, 4);
                value = value.slice(0, 5);
                setFormData({ ...formData, expiry: value });
                setErrors((prev: any) => ({ ...prev, expiry: undefined }));
              }}
              value={formData.expiry || ''}
            />
            {errors.expiry && <div className="text-xs text-red-500 mb-2">{errors.expiry}</div>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Card Number</label>
            <input
              name="cardNumber"
              className={`border rounded px-3 py-2 w-full mb-1 ${errors.cardNumber ? 'border-red-500' : ''}`}
              placeholder="4222424242424242"
              maxLength={16}
              inputMode="numeric"
              pattern="[0-9]*"
              onChange={e => {
                // Only allow digits, max 16
                const value = e.target.value.replace(/\D/g, '').slice(0, 16);
                setFormData({ ...formData, cardNumber: value });
                setErrors((prev: any) => ({ ...prev, cardNumber: undefined }));
              }}
              value={formData.cardNumber || ''}
            />
            {errors.cardNumber && <div className="text-xs text-red-500 mb-2">{errors.cardNumber}</div>}
            <label className="block text-sm font-medium mb-1">CVC</label>
            <input name="cvc" className={`border rounded px-3 py-2 w-full mb-1 ${errors.cvc ? 'border-red-500' : ''}`} placeholder="123" onChange={handleChange} value={formData.cvc || ''} />
            {errors.cvc && <div className="text-xs text-red-500 mb-2">{errors.cvc}</div>}
          </div>
        </div>
      </div>
    );
  } else if (currentStep === 4) {
    // Review & Create Step
    const handleCreateContractor = async () => {
      // Prepare payload as per API
      const payload = {
        name: formData.username || formData.companyName,
        companyName: formData.companyName,
        abn: formData.abn,
        contactName: formData.primaryContact,
        contactEmail: formData.contactEmail,
        phone: formData.companyPhone,
        billingContact: formData.billingContact,
        subdomain: formData.subdomain,
        plan: formData.plan,
        status: 'trialing',
        email: formData.email
      };
      try {
        const res = await fetch(`${API_BASE_URL}/tenants`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          let errorMsg = 'Failed to create contractor';
          try {
            const data = await res.json();
            if (data && data.message) errorMsg = data.message;
          } catch {}
          throw new Error(errorMsg);
        }
        showNotification('Contractor created successfully!', 'success');
      } catch (err: any) {
        showNotification(err.message || 'Failed to create contractor', 'error');
      }
    };
    stepContent = (
      <div>
        {/* Notification */}
        {notification && (
          <div className={`fixed top-6 right-6 z-50 transition-transform duration-500 ${notification ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'} ${notification.type === 'success' ? 'bg-green-600' : 'bg-red-600'} text-white px-6 py-3 rounded shadow-lg`}
          >
            {notification.message}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8">
          {/* Account Card */}
          <div className="border rounded p-4 bg-gray-50 relative">
            <div className="absolute top-2 right-2 text-gray-400 cursor-pointer" title="Edit"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 1 1 2.828 2.828L11.828 15.828a4 4 0 0 1-1.414.828l-4.243 1.414 1.414-4.243a4 4 0 0 1 .828-1.414z"/></svg></div>
            <div className="font-semibold mb-2">Account :</div>
            <div className="text-xs mb-1">User Name : {formData.username ? formData.username : (formData.primaryContact || '-')}</div>
            <div className="text-xs mb-1">Email : {formData.email ? formData.email : (formData.contactEmail || '-')}</div>
            <div className="text-xs mb-1">Mobile : {formData.mobile ? formData.mobile : (formData.companyPhone || '-')}</div>
          </div>
          {/* Company Card */}
          <div className="border rounded p-4 bg-gray-50 relative">
            <div className="absolute top-2 right-2 text-gray-400 cursor-pointer" title="Edit"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 1 1 2.828 2.828L11.828 15.828a4 4 0 0 1-1.414.828l-4.243 1.414 1.414-4.243a4 4 0 0 1 .828-1.414z"/></svg></div>
            <div className="font-semibold mb-2">Company :</div>
            <div className="text-xs mb-1">Company Name : {formData.companyName || '-'}</div>
            <div className="text-xs mb-1">ABN : {formData.abn || '-'}</div>
            <div className="text-xs mb-1">Contact : {formData.primaryContact || '-'}</div>
          </div>
          {/* Plan Card */}
          <div className="border rounded p-4 bg-gray-50 relative">
            <div className="absolute top-2 right-2 text-gray-400 cursor-pointer" title="Edit"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 1 1 2.828 2.828L11.828 15.828a4 4 0 0 1-1.414.828l-4.243 1.414 1.414-4.243a4 4 0 0 1 .828-1.414z"/></svg></div>
            <div className="font-semibold mb-2">Plan :</div>
            <div className="text-xs mb-1">Plan Name : {(() => { const p = plans.find(pl => pl.value === formData.plan); return p ? `${p.name}${p.badge ? ` (${p.badge})` : ''}` : '-'; })()}</div>
            <div className="text-xs mb-1">Amount & Days : {(() => { const p = plans.find(pl => pl.value === formData.plan); return p ? `${p.price} for 30 days` : '-'; })()}</div>
            <div className="text-xs mb-1">Contact : {formData.cardholder || formData.primaryContact || '-'}</div>
          </div>
          {/* Payment Card */}
          <div className="border rounded p-4 bg-gray-50 relative">
            <div className="absolute top-2 right-2 text-gray-400 cursor-pointer" title="Edit"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 1 1 2.828 2.828L11.828 15.828a4 4 0 0 1-1.414.828l-4.243 1.414 1.414-4.243a4 4 0 0 1 .828-1.414z"/></svg></div>
            <div className="font-semibold mb-2">Payment :</div>
            <div className="text-xs mb-1">Card Ending : {formData.cardNumber ? formData.cardNumber.slice(-4) : '-'}</div>
            <div className="text-xs mb-1">Acc : {formData.cardNumber || '-'}</div>
            <div className="text-xs mb-1">BSB / Pay Pal : 062 - 000 / {formData.contactEmail || formData.email || '-'}</div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
          <button className="border px-4 py-2 rounded w-full sm:w-auto" onClick={handleBack}>Previous</button>
          <button className="bg-[#11344D] text-white px-4 py-2 rounded w-full sm:w-auto" onClick={handleCreateContractor}>
            Create Contractor
          </button>
        </div>
      </div>
    );
  } else {
    stepContent = (
      <div className="text-center text-gray-400">Step coming soon...</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 w-full z-20 bg-white shadow-sm flex flex-row items-center justify-between px-2 sm:px-8 py-2 gap-2" style={{minHeight: 64}}>
        {/* Logo */}
        <div className="flex items-center h-12 sm:h-16 flex-shrink-0">
          <Link href="/login" className="cursor-pointer">
          <span className="font-bold text-lg sm:text-2xl text-[#11344D]">Same<span className="text-black">Page</span></span>
          </Link>
        </div>
        {/* Search input or icon */}
        <div className="flex items-center flex-1 justify-center">
          <div className="w-full max-w-xs sm:max-w-md flex items-center justify-center">
            <input className="border rounded px-3 py-1 w-full" placeholder="Search help or settings" />
          </div>
        </div>
        {/* Profile section */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-xs text-gray-600">Multi - contractor</span>
          <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="avatar" className="w-8 h-8 rounded-full" />
        </div>
      </header>
      {/* Wizard below header */}
      <main className="pt-20 flex flex-col items-center">
        {/* Stepper */}
        <div className="w-full flex justify-center bg-white shadow-sm">
          <div className="max-w-4xl w-full px-8">
            <Stepper currentStep={currentStep} />
          </div>
        </div>
        {/* Card */}
        <div className="flex-1 flex justify-center items-start w-full">
      <div className="bg-white rounded shadow-lg mt-8 p-4 sm:p-6 md:p-8 max-w-3xl w-full mx-2">
            <h2 className="text-xl sm:text-2xl font-bold mb-6 text-center">{steps[currentStep]}</h2>
            {stepContent}
            {/* Only show default navigation buttons if not on Review & Create step */}
            {currentStep !== steps.length - 1 && (
              <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
                <button className="border px-4 py-2 rounded w-full sm:w-auto" onClick={handleBack} disabled={currentStep === 0}>Previous</button>
                <button className="bg-[#11344D] text-white px-4 py-2 rounded w-full sm:w-auto" onClick={handleNext}>
                  Save & continue
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default SignupWizard;
