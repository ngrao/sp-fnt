'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Mail, User, Lock, Phone } from 'lucide-react';
import { FormInput, FormPassword, FormButton, FormPin } from '@/shared/ui/form-components';
import { API_BASE_URL } from '@/shared/lib/config/config';
import {
  validateLength,
  validatePasswordStrength,
  validatePasswordMatch,
  VALIDATION_MESSAGES,
} from '@/shared/lib/validation/validationMessages';

interface ContactData {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  tenantId: string;
}

interface ValidationErrors {
  username?: string;
  password?: string;
  confirmPassword?: string;
  pin?: string;
  confirmPin?: string;
}

function ContactSignup() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const contactId = searchParams.get('contactId');
  const tenantId = searchParams.get('tenantId');

  const [contact, setContact] = useState<ContactData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pin, setPin] = useState<string[]>(Array(4).fill(''));
  const [confirmPin, setConfirmPin] = useState<string[]>(Array(4).fill(''));
  const [activeTab, setActiveTab] = useState<'password' | 'pin'>('password');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [pinSuccess, setPinSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [showMissingErrors, setShowMissingErrors] = useState(false);

  const pinRefs = useRef<HTMLInputElement[]>([]);
  const confirmPinRefs = useRef<HTMLInputElement[]>([]);

  // Fetch contact details
  useEffect(() => {
    const fetchContact = async () => {
      if (!contactId) {
        setFetchError('No contact ID provided in the URL');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/contact/${contactId}`);
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.message || 'Contact not found');
        }

        const data = await response.json();
        setContact(data);
      } catch (err: any) {
        setFetchError(err.message || 'Failed to fetch contact details');
      } finally {
        setLoading(false);
      }
    };

    fetchContact();
  }, [contactId]);

  const handlePinChange = (value: string, index: number, isConfirm: boolean) => {
    if (!/^[0-9]?$/.test(value)) return;

    const refs = isConfirm ? confirmPinRefs : pinRefs;
    if (isConfirm) {
      const newPin = [...confirmPin];
      newPin[index] = value;
      setConfirmPin(newPin);
    } else {
      const newPin = [...pin];
      newPin[index] = value;
      setPin(newPin);
    }

    if (value && index < 3) refs.current[index + 1]?.focus();
  };

  const handleSubmit = async () => {
    setShowMissingErrors(true);
    setSubmitError(null);

    const errors: ValidationErrors = {};

    // Validate username
    const usernameValidation = validateLength(username, 3, undefined, 'Username');
    if (!usernameValidation.isValid) {
      errors.username = usernameValidation.message;
    }

    // Validate password
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.message;
    }

    const passwordMatchValidation = validatePasswordMatch(password, confirmPassword);
    if (!passwordMatchValidation.isValid) {
      errors.confirmPassword = passwordMatchValidation.message;
    }

    // Validate PIN
    const pinStr = pin.join('');
    const confirmPinStr = confirmPin.join('');
    const pinValidation = validateLength(pinStr, 4, 4, 'PIN');
    if (!pinValidation.isValid) {
      errors.pin = pinValidation.message;
    }

    if (pinStr !== confirmPinStr) {
      errors.confirmPin = VALIDATION_MESSAGES.PASSWORD_MATCH.replace('Passwords', 'PINs');
    }

    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/contact-signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactId,
          tenantId,
          username,
          password,
          pin: pinStr,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create account');
      }

      setSubmitSuccess('Account created successfully! Redirecting to login...');
      setPasswordSuccess(true);
      setPinSuccess(true);

      // Store token and redirect
      if (data.access_token) {
        localStorage.setItem('otpToken', data.access_token);
        localStorage.setItem('userId', data.userId);
      }

      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to create account');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">Loading contact details...</div>
      </div>
    );
  }

  if (fetchError || !contact) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-lg shadow p-8 max-w-md w-full text-center">
          <div className="text-red-500 text-lg font-medium mb-2">Error</div>
          <p className="text-gray-600">{fetchError || 'Contact not found'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full p-6 sm:p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome to SamePage</h1>
          <p className="text-sm text-gray-500 mt-2">Set up your account to get started</p>
        </div>

        {/* Status Messages */}
        <div className="mb-6 space-y-2">
          {submitSuccess && (
            <div className="form-success">
              <svg className="form-success-icon" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" className="fill-green-100" />
                <path d="M8 12l2 2 4-4" className="stroke-green-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="form-success-text">{submitSuccess}</span>
            </div>
          )}
          {submitError && (
            <div className="form-error-container">
              <svg className="form-error-icon" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" className="fill-red-100" />
                <path d="M12 8v4m0 4h.01" className="stroke-red-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="form-error-text">{submitError}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left Column - Contact Details */}
          <div className="space-y-4">
            <FormInput
              label="Username"
              name="username"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setValidationErrors(prev => ({ ...prev, username: '' }));
              }}
              error={validationErrors.username}
              required
              leftIcon={<User className="h-5 w-5 text-gray-400" />}
            />

            <FormInput
              label="Email"
              name="email"
              placeholder="Email"
              value={contact.email || ''}
              onChange={() => {}}
              required
              disabled
              leftIcon={<Mail className="h-5 w-5 text-gray-400" />}
            />

            <FormInput
              label="Phone Number"
              name="phone"
              placeholder="Phone Number"
              value={contact.phone || ''}
              onChange={() => {}}
              disabled
              leftIcon={<Phone className="h-5 w-5 text-gray-400" />}
            />

            <FormInput
              label="Name"
              name="name"
              placeholder="Name"
              value={contact.name || ''}
              onChange={() => {}}
              disabled
              leftIcon={<User className="h-5 w-5 text-gray-400" />}
            />
          </div>

          {/* Right Column - Password & PIN */}
          <div className="space-y-6 border rounded-lg p-6">
            <div>
              <div className="flex mb-6 border-b border-gray-200" role="tablist">
                <div
                  role="tab"
                  tabIndex={activeTab === 'password' ? 0 : -1}
                  aria-selected={activeTab === 'password'}
                  onClick={() => setActiveTab('password')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTab('password');
                    }
                  }}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    activeTab === 'password'
                      ? 'text-blue-600 border-blue-600 bg-blue-50'
                      : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Create Password
                </div>
                <div
                  role="tab"
                  tabIndex={activeTab === 'pin' ? 0 : -1}
                  aria-selected={activeTab === 'pin'}
                  onClick={() => setActiveTab('pin')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTab('pin');
                    }
                  }}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    activeTab === 'pin'
                      ? 'text-blue-600 border-blue-600 bg-blue-50'
                      : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Create PIN
                </div>
              </div>

              {activeTab === 'password' ? (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    Type and confirm a secure new password for the account
                  </p>

                  <FormPassword
                    label="Password"
                    name="password"
                    placeholder="Enter New Password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setValidationErrors(prev => ({ ...prev, password: '' }));
                      if (confirmPassword) {
                        const matchValidation = validatePasswordMatch(e.target.value, confirmPassword);
                        if (!matchValidation.isValid) {
                          setValidationErrors(prev => ({ ...prev, confirmPassword: matchValidation.message }));
                        } else {
                          setValidationErrors(prev => ({ ...prev, confirmPassword: '' }));
                        }
                      }
                    }}
                    error={validationErrors.password}
                    leftIcon={<Lock className="h-5 w-5 text-gray-400" />}
                    containerClassName="mb-4"
                    showStrengthIndicator={true}
                    showRequirements={true}
                  />

                  <FormPassword
                    label="Confirm Password"
                    name="confirmPassword"
                    placeholder="Confirm New Password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      const matchValidation = validatePasswordMatch(password, e.target.value);
                      if (!matchValidation.isValid && e.target.value.length > 0) {
                        setValidationErrors(prev => ({ ...prev, confirmPassword: matchValidation.message }));
                      } else {
                        setValidationErrors(prev => ({ ...prev, confirmPassword: '' }));
                      }
                    }}
                    error={validationErrors.confirmPassword}
                    leftIcon={<Lock className="h-5 w-5 text-gray-400" />}
                    showToggle={false}
                  />

                  {passwordSuccess && (
                    <div className="form-success justify-center">
                      <svg className="form-success-icon" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" className="fill-green-100" />
                        <path d="M8 12l2 2 4-4" className="stroke-green-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="form-success-text">Password set</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">Create a 4-digit PIN to secure your account</p>

                  <div className="space-y-2">
                    <FormPin
                      label="Create a New PIN"
                      description="Enter 4 digits"
                      required
                      length={4}
                      value={pin}
                      onChange={(value, index) => handlePinChange(value, index, false)}
                      error={validationErrors.pin}
                      ref={(ref) => {
                        if (ref) {
                          for (let i = 0; i < 4; i++) {
                            const inputRef = ref.getInputRef(i);
                            if (inputRef) {
                              pinRefs.current[i] = inputRef;
                            }
                          }
                        }
                      }}
                    />
                  </div>

                  <div className="space-y-2">
                    <FormPin
                      label="Confirm 4-digit PIN"
                      description="Re-enter the same 4 digits"
                      length={4}
                      value={confirmPin}
                      onChange={(value, index) => handlePinChange(value, index, true)}
                      error={validationErrors.confirmPin}
                      ref={(ref) => {
                        if (ref) {
                          for (let i = 0; i < 4; i++) {
                            const inputRef = ref.getInputRef(i);
                            if (inputRef) {
                              confirmPinRefs.current[i] = inputRef;
                            }
                          }
                        }
                      }}
                    />
                  </div>

                  {pinSuccess && (
                    <div className="form-success justify-center">
                      <svg className="form-success-icon" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" className="fill-green-100" />
                        <path d="M8 12l2 2 4-4" className="stroke-green-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="form-success-text">PIN set</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submit Section */}
        <div className="mt-8 pt-6">
          {showMissingErrors && (() => {
            const missing: string[] = [];
            if (!username.trim()) missing.push('Username');
            if (!password) missing.push('Password');
            if (!confirmPassword || password !== confirmPassword) missing.push('Confirm Password');
            if (pin.join('').length !== 4) missing.push('PIN');
            if (confirmPin.join('').length !== 4 || pin.join('') !== confirmPin.join('')) missing.push('Confirm PIN');
            if (missing.length === 0) return null;
            return (
              <div className="mb-3 text-sm text-red-500">
                <p className="font-medium">Please complete the following to continue:</p>
                <ul className="list-disc pl-5 mt-1 space-y-0.5">
                  {missing.map((item) => (
                    <li key={item}>{item} is required</li>
                  ))}
                </ul>
              </div>
            );
          })()}

          <div className="flex justify-end">
            <FormButton
              onClick={handleSubmit}
              disabled={isSubmitting || !!submitSuccess}
              loading={isSubmitting}
              loadingText="Creating Account..."
              className="h-11 px-8"
            >
              Create Account
            </FormButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContactSignupPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ContactSignup />
        </Suspense>
    );
}