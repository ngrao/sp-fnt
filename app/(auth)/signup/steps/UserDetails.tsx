'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mail, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Phone } from 'lucide-react';
import { FormInput, FormPassword, FormButton, FormOtp, FormPin } from '@/shared/ui/form-components';
import { API_BASE_URL } from '@/shared/lib/config/config';
import { toast } from 'react-hot-toast';
import {
  validateEmail,
  validatePhone,
  validateRequired,
  validateLength,
  validatePasswordStrength,
  validatePasswordMatch,
  VALIDATION_MESSAGES,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';


interface FormData {
  tenantId: string;
  userName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
  otp: string[];
  pin: string[];
  confirmPin: string[];
  otpMethod: string;
  companyName: string;
  abn: string;
  primaryContact: string;
  contactEmail: string;
  phone: string;
  billingContact: string;
  plan: string;
  paymentMethod: string;
  cardholder: string;
  cardNumber: string;
  expiry: string;
  cvc: string;
  promocode: string;
}

interface ValidationErrors {
  userName?: string;
  email?: string;
  mobile?: string;
  password?: string;
  confirmPassword?: string;
  pin?: string;
  confirmPin?: string;
  otp?: string;
}

export default function UserDetails({
  form,
  setForm,
  errors,
  onNext,
  onCancel,
  otpSent = false,
  otpVerified = false,
  setOtpVerified,
  handleValidateOtp
}: {
  form: FormData;
  setForm: React.Dispatch<React.SetStateAction<FormData>>;
  errors: Record<string, string>;
  onNext: () => void;
  onCancel?: () => void;
  otpSent?: boolean;
  otpVerified?: boolean;
  setOtpVerified: (verified: boolean) => void;
  handleValidateOtp: () => void;
}) {
  // Initialize form arrays if they don't exist
  React.useEffect(() => {
    setForm(prev => ({
      ...prev,
      otp: prev.otp || Array(6).fill(''),
      pin: prev.pin || Array(4).fill(''),
      confirmPin: prev.confirmPin || Array(4).fill('')
    }));
  }, []);

  // Sync otpVerified from parent - maintain verification state when navigating back
  React.useEffect(() => {
    if (otpVerified && !otpVerifySuccess) {
      setOtpVerifySuccess('OTP verified successfully!');
    }
  }, [otpVerified]);

  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMissingErrors, setShowMissingErrors] = useState(false);
  const [activeTab, setActiveTab] = useState<'password' | 'pin'>('password');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpVerifyLoading, setOtpVerifyLoading] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpVerifyError, setOtpVerifyError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);
  const [otpVerifySuccess, setOtpVerifySuccess] = useState<string | null>(null);
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [validationStates, setValidationStates] = useState({
    email: null as ValidationResult | null,
    mobile: null as ValidationResult | null,
    userName: null as ValidationResult | null,
    password: null as ValidationResult | null,
    confirmPassword: null as ValidationResult | null
  });
  const otpRefs = useRef<HTMLInputElement[]>([]);
  const pinRefs = useRef<HTMLInputElement[]>([]);
  const confirmPinRefs = useRef<HTMLInputElement[]>([]);

  const clearFieldError = (field: keyof ValidationErrors) => {
    setValidationErrors(prev => {
      const { [field]: _removed, ...rest } = prev;
      return rest;
    });
  };

  // Fetch user by username when coming from dashboard (form.tenantId exists)
  const fetchUserByUsername = useCallback(async () => {
    if (!form.tenantId || !form.userName) return;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/user-by-username?username=${encodeURIComponent(form.userName)}`);
      if (response.ok) {
        const data = await response.json();
        if (data?.id) {
          setUserId(data.id);
          setOtpToken(data.access_token || 'dashboard-edit');
          setOtpVerifySuccess('Editing existing user');
        }
      }
    } catch (error) {
      console.error('Error fetching user by username:', error);
    }
  }, [form.tenantId, form.userName]);

  useEffect(() => {
    if (form.tenantId) {
      fetchUserByUsername();
    }
  }, [form.tenantId, fetchUserByUsername]);

  // Update user email and mobile when saving from dashboard
  const updateUserDetails = async (uid: string) => {
    if (!form.tenantId || !uid) return;

    try {
      await fetch(`${API_BASE_URL}/auth/update-user-details`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: uid,
          email: form.email,
          mobile: form.mobile,
        }),
      });
    } catch (error) {
      console.error('Error updating user details:', error);
    }
  };

  const verifyOtpVerified = async () => {
    const token = await localStorage.getItem('otpToken')
    const uid = await localStorage.getItem('userId')
    console.log("token")
    console.log(token)
    if(token) {
      setOtpToken(token)
      setUserId(uid)
    }
  }
  useEffect(() => {
    console.log("checking verifed ...")
    if (!form.tenantId) {
      verifyOtpVerified()
    }
  }, [])
  // Send OTP API call
  const handleSendOtp = async () => {
    // if (!form.email) {
    //   setOtpError('Please enter your email address first');
    //   return;
    // }
    setOtpLoading(true);
    setOtpError(null);
    setOtpSuccess(null);

    try {
      const errors: Record<string, string> = {};
      let validation: any;
      validation = validateField('username', form.userName);
      if (!validation.isValid) {
        errors.userName = validation.message;
      } 
      validation = validateField('email', form.email);
      if (!validation.isValid) {
        errors.email = validation.message;
      } 
      validation = validateField('mobile', form.mobile);
      if (!validation.isValid) {
        errors.mobile = validation.message;
      }

      setValidationErrors(errors);
      if(Object.keys(errors).length > 0) {
        setOtpLoading(false);
        return;
      }
      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, username: form.userName, mobile: form.mobile })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to send OTP');
      } 
      const data = await res.json().catch(() => ({}));
      if(!data.success) {
        throw new Error(data.message || 'Failed to send OTP');
      }

      setOtpSuccess('OTP sent successfully! Please check your email.');
      
    } catch (err: any) {
      setOtpError(err.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  // Update PIN API call
  const handleUpdatePin = async () => {
    if (!otpToken && !form.tenantId) {
      setValidationErrors(prev => ({
        ...prev,
        pin: VALIDATION_MESSAGES.REQUIRED
      }));
      return;
    }

    const pin = form.pin.join('');
    const confirmPin = form.confirmPin.join('');

    // Validate PIN using global validation
    const pinValidation = validateLength(pin, 4, 4, 'PIN');
    if (!pinValidation.isValid) {
      setValidationErrors(prev => ({
        ...prev,
        pin: pinValidation.message
      }));
      return;
    }

    const confirmPinValidation = validateLength(confirmPin, 4, 4, 'PIN confirmation');
    if (!confirmPinValidation.isValid) {
      setValidationErrors(prev => ({
        ...prev,
        confirmPin: confirmPinValidation.message
      }));
      return;
    }

    if (pin !== confirmPin) {
      setValidationErrors(prev => ({
        ...prev,
        confirmPin: VALIDATION_MESSAGES.PASSWORD_MATCH
      }));
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/update-user-pin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${otpToken}`
        },
        body: JSON.stringify({
          newPin: pin,
          userId: userId
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to update PIN');
      }

      // PIN update successful
      setValidationErrors({});
      setPinSuccess('PIN updated successfully');

      // Update email and mobile if in edit mode
      if (form.tenantId && userId) {
        await updateUserDetails(userId);
      }

    } catch (error: any) {
      setValidationErrors(prev => ({
        ...prev,
        pin: error.message || 'Failed to update PIN'
      }));
    }
  };

  // Update Password API call
  const handleUpdatePassword = async () => {

    console.log('handleUpdatePassword called', { otpToken, userId });

    if (!otpToken && !form.tenantId) {
      setValidationErrors(prev => ({
        ...prev,
        password: VALIDATION_MESSAGES.REQUIRED
      }));
      return;
    }

    // Validate password using global validation system
    const passwordValidation = validatePasswordStrength(form.password || '');
    if (!passwordValidation.isValid) {
      setValidationErrors(prev => ({
        ...prev,
        password: passwordValidation.message
      }));
      return;
    }

    // Validate password match
    const passwordMatchValidation = validatePasswordMatch(form.password || '', form.confirmPassword || '');
    if (!passwordMatchValidation.isValid) {
      setValidationErrors(prev => ({
        ...prev,
        confirmPassword: passwordMatchValidation.message
      }));
      return;
    }

    try {
      const url = `${API_BASE_URL}/auth/update-user-password`;
      console.log('Making API call to:', url);

      const body = {
        newPassword: form.password,
        userId: userId
      };
      console.log('Request body:', body);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${otpToken}`
        },
        body: JSON.stringify(body)
      });

      console.log('API Response status:', response.status);

      const data = await response.json();
      console.log('API Response data:', data);

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update password');
      }

      // Password update successful
      setValidationErrors({});
      setPasswordSuccess('Password updated successfully');
      console.log('Password update successful');

      // Update email and mobile if in edit mode
      if (form.tenantId && userId) {
        await updateUserDetails(userId);
      }

    } catch (error: any) {
      setValidationErrors(prev => ({
        ...prev,
        password: error.message || 'Failed to update password'
      }));
    }
  };

  // OTP verify API call
  const handleVerifyOtp = async () => {
    const otp = form.otp.join('');
    if (!otp || otp.length !== 6) {
      setOtpVerifyError('Please enter the complete 6-digit OTP');
      return;
    }

    setOtpVerifyLoading(true);
    setOtpVerifyError(null);
    setOtpVerifySuccess(null);
    toast.loading('Verifying OTP...');

    try {
      const res = await fetch(`${API_BASE_URL}/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          username: form.userName,
          mobile: form.mobile,
          otp: otp
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'OTP verification failed');
      }

      const data = await res.json();
      const token = data.access_token;
      const uid = data.userId;

      if (!token) {
        throw new Error('Invalid server response');
      }

      setOtpToken(token);
      setUserId(uid);
      setOtpSuccess(null); // Clear the OTP sent message
      setOtpVerifySuccess('OTP verified successfully!');
      setOtpVerified(true); // Update parent's state
      handleValidateOtp(); // Call parent's handler
      setValidationErrors({});
      // Clear any existing toast messages
      localStorage.setItem('otpToken', token ? token : '')
      localStorage.setItem('userId', uid ? uid : '')
      toast.dismiss();
      toast.success('OTP verified successfully!');
    } catch (err: any) {
      setOtpVerifyError(err.message || 'OTP verification failed');
      setOtpToken(null);
    } finally {
      setOtpVerifyLoading(false);
    }
  };
  const handleOtpChange = (value: string, index: number) => {
    if (!/^[0-9]?$/.test(value)) return;

    const newOtp = [...form.otp];
    newOtp[index] = value;
    setForm({ ...form, otp: newOtp });

    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handlePinChange = (value: string, index: number, isConfirm: boolean) => {
    if (!/^[0-9]?$/.test(value)) return;

    const refs = isConfirm ? confirmPinRefs : pinRefs;
    const pinKey = isConfirm ? 'confirmPin' : 'pin';
    const newPin = [...form[pinKey]];
    newPin[index] = value;
    setForm({ ...form, [pinKey]: newPin });

    if (value && index < 3) refs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && !form.otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const validateField = (name: string, value: string): ValidationResult => {
      console.log(name, value)
      switch (name) {
        case 'email':
          const emailResult = validateEmail(value);
          if (emailResult.isValid) return emailResult;
  
          return {
            isValid: false,
            message: 'Please enter a valid email',
            type: 'error',
            cssClass: 'form-validation-error'
          };
        case 'mobile':
          const phoneResult = validatePhone(value);
          if (phoneResult.isValid) return phoneResult;
  
          return {
            isValid: false,
            message: 'Please enter a valid mobile ',
            type: 'error',
            cssClass: 'form-validation-error'
          };
        
        case 'username':
          // New: Name validation (basic check for non-empty + reasonable length)
          if (value.trim().length >= 2 && value.trim().length <= 50) {
            console.log("in user name validation field check ....")
            return {
              isValid: true,
              message: '',
              type: 'success',
              cssClass: 'form-validation-success'
            };
          }
          return {
            isValid: false,
            message: 'Please enter a valid username ',
            type: 'error',
            cssClass: 'form-validation-error'
          };
  
  
        case 'password':
          const requiredResult = validateRequired(value, 'Password');
          if (!requiredResult.isValid) return requiredResult;
  
          return validateLength(value, 6, undefined, 'Password');
  
        case 'otp':
          const otpRequired = validateRequired(value, 'OTP');
          if (!otpRequired.isValid) return otpRequired;
  
          if (!/^\d+$/.test(value)) {
            return {
              isValid: false,
              message: 'OTP should contain only numbers',
              type: 'error',
              cssClass: 'form-validation-error'
            };
          }
  
          return validateLength(value, 4, 6, 'OTP');
  
        default:
          return {
            isValid: true,
            message: '',
            type: 'success',
            cssClass: 'form-validation-success'
          };
      }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    // Clear errors when user starts typing
    setValidationErrors(prev => ({ ...prev, [name]: '' }));

    // Real-time validation using global validation system
    let validation: ValidationResult;

    switch (name) {
      case 'userName':
        validation = validateLength(value, 3, undefined, 'Username');
        setValidationStates(prev => ({ ...prev, userName: validation }));
        if (!validation.isValid && value.length > 0) {
          setValidationErrors(prev => ({ ...prev, userName: validation.message }));
        } else {
          setValidationErrors(prev => ({ ...prev, userName: '' }));
        }
        break;
      case 'email':
        validation = validateEmail(value);
        setValidationStates(prev => ({ ...prev, email: validation }));
        if (!validation.isValid && value.length > 0) {
          setValidationErrors(prev => ({ ...prev, email: validation.message }));
        } else {
          setValidationErrors(prev => ({ ...prev, email: '' }));
        }
        break;
      case 'mobile':
        validation = validatePhone(value);
        setValidationStates(prev => ({ ...prev, mobile: validation }));
        if (!validation.isValid && value.length > 0) {
          setValidationErrors(prev => ({ ...prev, mobile: validation.message }));
        } else {
          setValidationErrors(prev => ({ ...prev, mobile: '' }));
        }
        break;
      case 'password':
        validation = validatePasswordStrength(value);
        setValidationStates(prev => ({ ...prev, password: validation }));
        if (!validation.isValid && value.length > 0) {
          setValidationErrors(prev => ({ ...prev, password: validation.message }));
        } else {
          setValidationErrors(prev => ({ ...prev, password: '' }));
        }
        // Check confirm password match
        if (form.confirmPassword) {
          const matchValidation = validatePasswordMatch(value, form.confirmPassword);
          if (!matchValidation.isValid) {
            setValidationErrors(prev => ({ ...prev, confirmPassword: matchValidation.message }));
          } else {
            setValidationErrors(prev => ({ ...prev, confirmPassword: '' }));
          }
        }
        break;
      case 'confirmPassword':
        validation = validatePasswordMatch(form.password || '', value);
        setValidationStates(prev => ({ ...prev, confirmPassword: validation }));
        if (!validation.isValid && value.length > 0) {
          setValidationErrors(prev => ({ ...prev, confirmPassword: validation.message }));
        } else {
          setValidationErrors(prev => ({ ...prev, confirmPassword: '' }));
        }
        break;
    }
  };

  const validateFields = async () => {
    const errors: ValidationErrors = {};

    // Validate using global validation functions
    const userNameValidation = validateRequired(form.userName || '', 'Username');
    if (!userNameValidation.isValid) {
      errors.userName = userNameValidation.message;
    } else {
      const lengthValidation = validateLength(form.userName, 3, undefined, 'Username');
      if (!lengthValidation.isValid) {
        errors.userName = lengthValidation.message;
      }
    }

    const emailValidation = validateEmail(form.email || '');
    if (!emailValidation.isValid) {
      errors.email = emailValidation.message;
    }

    const mobileValidation = validatePhone(form.mobile || '');
    if (!mobileValidation.isValid) {
      errors.mobile = mobileValidation.message;
    }

    // Validate password only if it's partially filled
    if (form.password?.trim() || form.confirmPassword?.trim()) {
      if (form.password?.trim()) {
        const passwordValidation = validatePasswordStrength(form.password);
        if (!passwordValidation.isValid) {
          errors.password = passwordValidation.message;
        }
      }
      if (form.confirmPassword?.trim()) {
        const matchValidation = validatePasswordMatch(form.password || '', form.confirmPassword);
        if (!matchValidation.isValid) {
          errors.confirmPassword = matchValidation.message;
        }
      }
    }

    // Validate PIN only if it's partially filled
    const pin = form.pin.join('');
    const confirmPin = form.confirmPin.join('');
    if (pin || confirmPin) {
      if (pin) {
        const pinValidation = validateLength(pin, 4, 4, 'PIN');
        if (!pinValidation.isValid) {
          errors.pin = pinValidation.message;
        }
      }
      if (pin && confirmPin && pin !== confirmPin) {
        errors.confirmPin = VALIDATION_MESSAGES.PASSWORD_MATCH.replace('Passwords', 'PINs');
      }
    }

    setValidationErrors(errors);
    const hasErrors = Object.keys(errors).length > 0;

    // Show first error if any
    if (hasErrors) {
      const firstError = document.querySelector('.form-validation-error');
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return !hasErrors;
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      {/* Status Messages - All at the top */}
      <div className="mb-8 space-y-2">
        {passwordSuccess && (
          <div className="form-success">
            <svg className="form-success-icon" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" className="fill-green-100" />
              <path d="M8 12l2 2 4-4" className="stroke-green-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="form-success-text">{passwordSuccess}</span>
          </div>
        )}
        {pinSuccess && (
          <div className="form-success">
            <svg className="form-success-icon" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" className="fill-green-100" />
              <path d="M8 12l2 2 4-4" className="stroke-green-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="form-success-text">{pinSuccess}</span>
          </div>
        )}
        {(otpError || otpVerifyError) && (
          <div className="form-error-container">
            <svg className="form-error-icon" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" className="fill-red-100" />
              <path d="M12 8v4m0 4h.01" className="stroke-red-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="form-error-text">{otpError || otpVerifyError}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Column - User Details */}
        <div className="space-y-4">
          <FormInput
            label="Username"
            name="userName"
            placeholder="Enter username"
            value={form.userName}
            onChange={handleInputChange}
            error={validationErrors.userName}
            required
            leftIcon={<User className="h-5 w-5 text-gray-400" />}
            rightIcon={<HelpCircle className="h-5 w-5 text-gray-400" />}
            disabled={form.tenantId ? true : false}
          />
          <FormInput
            label="Email"
            name="email"
            placeholder="example@email.com"
            value={form.email}
            onChange={handleInputChange}
            error={validationErrors.email}
            required
            leftIcon={<Mail className="h-5 w-5 text-gray-400" />}
            rightIcon={<HelpCircle className="h-5 w-5 text-gray-400" />}
          />

          <FormInput
            label="Phone Number"
            name="mobile"
            placeholder="Phone Number"
            value={form.mobile}
            onChange={handleInputChange}
            error={validationErrors.mobile}
            required
            leftIcon={<Phone className="h-5 w-5 text-gray-400" />}
            rightIcon={<HelpCircle className="h-5 w-5 text-gray-400" />}
          />
          { !form.tenantId && 
          <div>
          {/* OTP Section */}
          {!otpVerifySuccess && otpSuccess && (
            <div className="space-y-4">
              <FormOtp
                label="OTP"
                description="Enter the 6-digit code sent to your email"
                required
                length={6}
                value={form.otp}
                onChange={handleOtpChange}
                onKeyDown={handleOtpKeyDown}
                error={otpVerifyError || undefined}
                ref={(ref) => {
                  if (ref) {
                    for (let i = 0; i < 6; i++) {
                      const inputRef = ref.getInputRef(i);
                      if (inputRef) {
                        otpRefs.current[i] = inputRef;
                      }
                    }
                  }
                }}
              />

              
            </div>
          )}

          {!otpSuccess && (
            <div className="flex justify-center mt-6">
              <FormButton
                onClick={handleSendOtp}
                disabled={otpLoading}
                loading={otpLoading}
                loadingText="Sending OTP..."
                fullWidth
                className="h-11 flex items-center justify-center"
                variant='destructive'
              >
                Generate OTP
              </FormButton>
            </div>
          )}

          {otpSuccess && (
            <div className="space-y-2">
              <p className="text-xs text-green-500 text-center">{otpSuccess}</p>
              <FormButton
                onClick={handleVerifyOtp}
                disabled={otpVerifyLoading}
                loading={otpVerifyLoading}
                loadingText="Verifying OTP..."
                fullWidth
                className="h-11"
                variant='destructive'
              >
                Verify OTP
              </FormButton>
            </div>
          )}

          {otpVerifySuccess && (
            <div className="form-success justify-center">
              <svg className="form-success-icon" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" className="fill-green-100" />
                <path d="M8 12l2 2 4-4" className="stroke-green-500 stroke-2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="form-success-text">OTP Verified</span>
            </div>
          )}
          </div>
        }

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
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${activeTab === 'password'
                    ? 'text-blue-600 border-tabblue-600 bg-blue-50'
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
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${activeTab === 'pin'
                    ? 'text-blue-600 border-tabblue-600 bg-blue-50'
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
                  value={form.password}
                  onChange={handleInputChange}
                  error={validationErrors.password}
                  disabled={!otpVerifySuccess}
                  leftIcon={<Lock className="h-5 w-5 text-gray-400" />}
                  containerClassName="mb-4"
                  showStrengthIndicator={true}
                  showRequirements={true}
                  onValidationChange={(validation) => {
                    setValidationStates(prev => ({ ...prev, password: validation }));
                  }}
                />

                <FormPassword
                  label="Confirm Password"
                  name="confirmPassword"
                  placeholder="Confirm New Password"
                  value={form.confirmPassword}
                  onChange={handleInputChange}
                  error={validationErrors.confirmPassword}
                  disabled={!otpVerifySuccess}
                  leftIcon={<Lock className="h-5 w-5 text-gray-400" />}
                  showToggle={false}
                />

                {/* <div className="text-sm text-gray-600 space-y-1">
                  <p className="font-medium">Password Must Contain:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Minimum 8 characters long</li>
                    <li>Contains at least one uppercase letter</li>
                    <li>Contains at least one number</li>
                    <li>Contains at least one special character</li>
                  </ul>
                </div> */}

                {!passwordSuccess && (
                  <FormButton
                    onClick={handleUpdatePassword}
                    disabled={!otpVerifySuccess || !form.password || !form.confirmPassword || form.password !== form.confirmPassword}
                    fullWidth
                    className="h-11"
                    variant='destructive'
                  >
                    Create Password
                  </FormButton>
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
                    value={form.pin}
                    onChange={(value, index) => handlePinChange(value, index, false)}
                    error={validationErrors.pin}
                    disabled={!otpVerifySuccess}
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
                    value={form.confirmPin}
                    onChange={(value, index) => handlePinChange(value, index, true)}
                    error={validationErrors.confirmPin}
                    disabled={!otpVerifySuccess}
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

                {!pinSuccess && (
                  <FormButton
                    onClick={handleUpdatePin}
                    disabled={!otpVerifySuccess || !form.pin.join('') || !form.confirmPin.join('') || form.pin.join('') !== form.confirmPin.join('')}
                    fullWidth
                    className="h-11"
                    variant='destructive'
                  >
                    Create PIN
                  </FormButton>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Section */}
      <div className="mt-8 pt-6 ">
        {/* Missing requirements message - only shown after clicking the button */}
        <div className='flex justify-end'>
            {showMissingErrors && (() => {
            const missing: string[] = [];
            if (!form.userName?.trim()) missing.push('Username');
            if (!form.email?.trim()) missing.push('Email');
            if (!form.mobile?.trim()) missing.push('Phone Number');
            if (!otpVerified) missing.push('OTP Verification');
            if (!passwordSuccess) missing.push('Password');
            if (!pinSuccess) missing.push('PIN');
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
        </div>
        
        <div className="flex justify-between">
          {!form.tenantId && onCancel && (
            <FormButton
              onClick={onCancel}
              className="h-11 px-6 form-button-secondary"
            >
              Cancel
            </FormButton>
          )}
          <FormButton
            onClick={async () => {
              setShowMissingErrors(true);

              // Validate all fields
              const isValid = await validateFields();

              // Check required fields
              if (!form.userName?.trim() || !form.email?.trim() || !form.mobile?.trim() || !pinSuccess || !passwordSuccess) {
                return;
              }

              // Check required fields and OTP verification
              if (!otpVerified) {
                return;
              }

              // All mandatory fields are filled and OTP is verified, we can proceed
              if (isValid) {
                // PIN and Password are optional
                onNext();
              }
            }}
            className="h-11 px-6"
          >
            Save & Continue
          </FormButton>
        </div>
      </div>
    </div>
  );
}