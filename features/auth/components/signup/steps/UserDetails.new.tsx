'use client';

import React, { useRef, useState } from 'react';
import { Mail, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Phone } from 'lucide-react';
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

interface FormData {
  userName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
  otp: string[];
  pin: string[];
  confirmPin: string[];
}

interface ValidationErrors {
  userName?: string;
  email?: string;
  mobile?: string;
  password?: string;
  confirmPassword?: string;
  pin?: string;
  confirmPin?: string;
}

export default function UserDetails({
  onNext,
  onBack,
  form,
  setForm,
  errors
}: {
  onNext: () => void;
  onBack: () => void;
  form: FormData;
  setForm: React.Dispatch<React.SetStateAction<FormData>>;
  errors: Record<string, string>;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const otpRefs = useRef<HTMLInputElement[]>([]);

  const validateEmail = (email: string) => {
    const emailRegex = new RegExp('^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$');
    return emailRegex.test(email);
  };

  const validateMobile = (mobile: string) => {
    const mobileDigits = mobile.replace(/[^0-9]/g, '');
    return (mobileDigits.length === 10 && mobileDigits.startsWith('04')) ||
      (mobileDigits.length === 11 && mobileDigits.startsWith('614'));
  };

  const validatePassword = (password: string) => {
    const hasUpperCase = new RegExp('[A-Z]').test(password);
    const hasNumber = new RegExp('[0-9]').test(password);
    const hasSpecialChar = new RegExp('[!@#$%^&*(),.?":{}|<>]').test(password);
    const isLongEnough = password.length >= 8;

    if (!isLongEnough) return "Password must be at least 8 characters long";
    if (!hasUpperCase) return "Password must contain at least one uppercase letter";
    if (!hasNumber) return "Password must contain at least one number";
    if (!hasSpecialChar) return "Password must contain at least one special character";
    return "";
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    setValidationErrors(prev => ({ ...prev, [name]: '' }));

    switch (name) {
      case 'userName':
        if (value.length > 0 && value.length < 3) {
          setValidationErrors(prev => ({
            ...prev,
            userName: 'Username must be at least 3 characters long'
          }));
        }
        break;
      case 'email':
        if (value.length > 0 && !validateEmail(value)) {
          setValidationErrors(prev => ({
            ...prev,
            email: 'Please enter a valid email address'
          }));
        }
        break;
      case 'mobile':
        if (value.length > 0 && !validateMobile(value)) {
          setValidationErrors(prev => ({
            ...prev,
            mobile: 'Please enter a valid Australian mobile number'
          }));
        }
        break;
      case 'password':
        const passwordError = validatePassword(value);
        if (passwordError) {
          setValidationErrors(prev => ({
            ...prev,
            password: passwordError
          }));
        }
        if (form.confirmPassword && value !== form.confirmPassword) {
          setValidationErrors(prev => ({
            ...prev,
            confirmPassword: 'Passwords do not match'
          }));
        }
        break;
      case 'confirmPassword':
        if (value !== form.password) {
          setValidationErrors(prev => ({
            ...prev,
            confirmPassword: 'Passwords do not match'
          }));
        }
        break;
    }
  };

  const validateForm = () => {
    const newErrors: ValidationErrors = {};

    // Validate all required fields
    if (!form.userName?.trim()) {
      newErrors.userName = 'Username is required';
    } else if (form.userName.length < 3) {
      newErrors.userName = 'Username must be at least 3 characters long';
    }

    if (!form.email?.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(form.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!form.mobile?.trim()) {
      newErrors.mobile = 'Mobile number is required';
    } else if (!validateMobile(form.mobile)) {
      newErrors.mobile = 'Please enter a valid Australian mobile number';
    }

    // Password validation is optional
    if (form.password?.trim()) {
      const passwordError = validatePassword(form.password);
      if (passwordError) {
        newErrors.password = passwordError;
      }

      if (form.confirmPassword?.trim() && form.password !== form.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
    }

    // Update validation errors state
    setValidationErrors(newErrors);

    console.log('Form validation errors:', newErrors);

    // Check if there are any errors
    const hasErrors = Object.keys(newErrors).length > 0;
    console.log('Has validation errors:', hasErrors);

    return !hasErrors;
  };

  const handleBack = () => {
    // Save current form data before going back
    console.log('Saving user details form data before going back');
    const currentData = {
      userName: form.userName,
      email: form.email,
      mobile: form.mobile,
      password: form.password,
      confirmPassword: form.confirmPassword,
      otp: form.otp,
      pin: form.pin,
      confirmPin: form.confirmPin
    };
    // You might want to store this data in the parent component
    onBack();
  };

  const handleNext = () => {
    console.log('Attempting to navigate to next step from UserDetails...');
    setIsSubmitting(true);
    const isValid = validateForm();
    console.log('Form validation result:', isValid);

    if (!isValid) {
      const firstError = document.querySelector('.text-red-500');
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setIsSubmitting(false);
      return;
    }

    console.log('UserDetails form is valid, proceeding to next step');
    onNext();
  };

  return (
    <div className="max-w-4xl mx-auto px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">SamePage</h1>
        <h2 className="text-xl font-medium text-gray-800">Create an account</h2>
      </div>

      {/* Progress Steps */}
      <div className="flex justify-between mb-12">
        {['Account Details', 'Company Details', 'Plan Details', 'Payment Details', 'Review & Create'].map((step, index) => (
          <div key={index} className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${index === 0 ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
              {index + 1}
            </div>
            <span className={`text-sm ${index === 0 ? 'text-blue-500' : 'text-gray-500'}`}>{step}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-12">
        {/* Left Column - Account Details */}
        <div className="space-y-6">
          <div className="space-y-1">
            <label className="text-sm text-gray-700">
              Username <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <HelpCircle className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                className={`pl-10 pr-10 h-11 w-full rounded-lg border ${validationErrors.userName ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                name="userName"
                placeholder="Enter username"
                value={form.userName}
                onChange={handleInputChange}
              />
              {validationErrors.userName && (
                <div className="flex items-start gap-1 mt-1">
                  <p className="text-xs text-red-500">{validationErrors.userName}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm text-gray-700">
              Email <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <HelpCircle className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                className={`pl-10 pr-10 h-11 w-full rounded-lg border ${validationErrors.email ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                name="email"
                placeholder="example@email.com"
                value={form.email}
                onChange={handleInputChange}
              />
              {validationErrors.email && (
                <div className="flex items-start gap-1 mt-1">
                  <p className="text-xs text-red-500">{validationErrors.email}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm text-gray-700">
              Mobile <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <HelpCircle className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                className={`pl-10 pr-10 h-11 w-full rounded-lg border ${validationErrors.mobile ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                name="mobile"
                placeholder="0400 123 456"
                value={form.mobile}
                onChange={handleInputChange}
              />
              {validationErrors.mobile && (
                <div className="flex items-start gap-1 mt-1">
                  <p className="text-xs text-red-500">{validationErrors.mobile}</p>
                </div>
              )}
            </div>
          </div>

          {/* OTP Section */}
          <div className="space-y-1">
            <label className="text-sm text-gray-700">
              OTP <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2 mb-3">
              {form.otp.map((digit: string, i: number) => (
                <Input
                  key={i}
                  ref={(el) => {
                    if (el) otpRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  className="w-12 h-12 text-center text-lg rounded-lg border-gray-200 focus:ring-blue-500 focus:border-blue-500"
                />
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full h-11 border-blue-500 text-blue-500 hover:bg-blue-50"
              onClick={() => { }}
            >
              <RefreshCcw className="w-4 h-4 mr-2" />
              Generate OTP
            </Button>
          </div>
        </div>

        {/* Right Column - Password & PIN */}
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-2">Create a New Password <span className="text-red-500">*</span></h2>
            <p className="text-sm text-gray-500">
              Type and confirm a secure new password for the account
            </p>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter New Password"
                className={`pl-10 pr-10 h-11 w-full rounded-lg border ${validationErrors.password ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                value={form.password}
                onChange={handleInputChange}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 focus:outline-none"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm New Password"
                className={`pl-10 pr-10 h-11 w-full rounded-lg border ${validationErrors.confirmPassword ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                value={form.confirmPassword}
                onChange={handleInputChange}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 focus:outline-none"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>

            {(validationErrors.password || validationErrors.confirmPassword) && (
              <div className="flex items-start gap-1 mt-1">
                <p className="text-xs text-red-500">
                  {validationErrors.password || validationErrors.confirmPassword}
                </p>
              </div>
            )}

            <div className="text-sm text-gray-500 space-y-1">
              <p className="font-medium">Password Must Contain:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Minimum 8 characters long</li>
                <li>Contains at least one uppercase letter</li>
                <li>Contains at least one number</li>
                <li>Contains at least one special character</li>
              </ul>
            </div>

            <Button
              className="w-full h-11 bg-black text-white hover:bg-gray-800"
              onClick={handleNext}
              disabled={isSubmitting}
            >
              Create Password
            </Button>
          </div>

          <div className="space-y-4 mt-8">
            <div>
              <h3 className="text-lg font-semibold mb-2">Create a New PIN <span className="text-red-500">*</span></h3>
              <p className="text-sm text-gray-500">Create a 4-digit PIN to secure your account</p>
            </div>

            <div className="space-y-4">
              <div className="flex gap-2 justify-start">
                {Array(4).fill('').map((_, index) => (
                  <Input
                    key={index}
                    type="text"
                    maxLength={1}
                    className="w-12 h-12 text-center text-lg rounded-lg border-gray-200 focus:ring-blue-500 focus:border-blue-500"
                  />
                ))}
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Confirm 4-digit PIN</h3>
                <div className="flex gap-2 justify-start">
                  {Array(4).fill('').map((_, index) => (
                    <Input
                      key={index}
                      type="text"
                      maxLength={1}
                      className="w-12 h-12 text-center text-lg rounded-lg border-gray-200 focus:ring-blue-500 focus:border-blue-500"
                    />
                  ))}
                </div>
              </div>

              <Button
                className="w-full h-11 bg-black text-white hover:bg-gray-800"
                onClick={handleNext}
                disabled={isSubmitting}
              >
                Create PIN
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between mt-8">
        <Button
          variant="outline"
          className="w-1/4 mt-4 h-11 bg-[#9E9E9E] text-white hover:bg-[#7e7e7e]"
          onClick={handleBack}
        >
          Back
        </Button>
        <Button
          className="w-1/4 mt-4 h-11 bg-[#0089ED] text-white hover:bg-[#0077d1]"
          onClick={handleNext}
          disabled={isSubmitting || Object.keys(validationErrors).length > 0}
        >
          Save & Continue
        </Button>
      </div>
    </div>
  );
}