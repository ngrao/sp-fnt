"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { API_BASE_URL, API_ENDPOINTS } from '@/shared/lib/config/config';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { FormInput, FormPassword, FormButton, FormOtp } from '@/shared/ui/form-components';
import { Facebook, Apple, Chrome, User, Lock, Eye, EyeOff, HelpCircle, X, CheckCircle, RefreshCcw, Mail } from "lucide-react";
import {
  validateEmail as globalValidateEmail,
  validatePhone
} from '@/shared/lib/validation/validationMessages';

export default function Reset() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiErrors, setApiErrors] = useState<string>('');
  const [showApiError, setShowApiError] = useState(false);
  const [showOtpSent, setShowOtpSent] = useState(false);
  const [showResetSuccess, setShowResetSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState<any>({});

  const [formData, setFormData] = useState({
    emailOrPhone: '',
    otp: Array(6).fill(""),
    password: '',
    confirmPassword: '',
  });

  const otpRefs = useRef<HTMLInputElement[]>([]);

  React.useEffect(() => {
    setShowOtpSent(otpSent);
  }, [otpSent]);

  React.useEffect(() => {
    if (apiErrors) {
      setShowApiError(true);
    }
  }, [apiErrors]);

  const handleOtpChange = (value: string, index: number) => {
    if (!/^[0-9]?$/.test(value)) return;

    const newOtp = [...formData.otp];
    newOtp[index] = value;
    setFormData({ ...formData, otp: newOtp });

    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    if (e.key === "Backspace" && !formData.otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (validationErrors[name]) {
      setValidationErrors((prev: any) => ({ ...prev, [name]: '' }));
    }
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateMobile = (mobile: string) => {
    const mobileDigits = mobile.replace(/\D/g, '');
    return (mobileDigits.length === 10 && mobileDigits.startsWith('04')) ||
      (mobileDigits.length === 11 && mobileDigits.startsWith('614'));
  };

  const validateUsername = (username: string) => {
    return username.length > 1
  };

  const isEmailOrMobile = (input: string) => {
    return validateEmail(input) || validateMobile(input) || validateUsername(input);
  };

  const validateField = (name: string, value: string) => {
    const emailResult = globalValidateEmail(value);
    if (emailResult.isValid) return emailResult;

    const phoneResult = validatePhone(value);
    if (phoneResult.isValid) return phoneResult;

    // New: Name validation (basic check for non-empty + reasonable length)
    if (value.trim().length >= 2 && value.trim().length <= 50) {
      return {
        isValid: true,
        message: '',
        type: 'success',
        cssClass: 'form-validation-success'
      };
    }

    return {
      isValid: false,
      message: 'Please enter a valid email address, mobile number, or username',
      type: 'error',
      cssClass: 'form-validation-error'
    };
  }
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    setApiErrors('');
    setValidationErrors({});

    const errors: any = {};
    if (!formData.emailOrPhone?.trim()) {
      errors.emailOrPhone = 'Email or mobile number is required to send OTP';
    } else if (!isEmailOrMobile(formData.emailOrPhone)) {
      errors.emailOrPhone = 'Please enter a valid email address or Australian mobile number';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
      // const isEmail = validateEmail(formData.emailOrPhone);
      const requestBody: any = {};

      // if (isEmail) {
      //   requestBody.email = formData.emailOrPhone;
      //   // requestBody.method = 'email';
      // } else {
      //   requestBody.mobile = formData.emailOrPhone;
      //   // requestBody.method = 'sms';
      // }
      requestBody.loginId = formData.emailOrPhone;
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.auth.resetPassword}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json();
        } else {
          const htmlText = await response.text();
          throw new Error(`Server error (${response.status}): API endpoint not found or server not responding`);
        }

        if (response.status === 404) {
          throw new Error('No account found with this email or mobile number. Please check your details or contact support.');
        } else if (response.status === 429) {
          throw new Error('Too many OTP requests. Please wait a moment before trying again.');
        } else {
          throw new Error(errorData?.message || 'Failed to send OTP for password reset. Please try again.');
        }
      }

      const data = await response.json();
      setOtpSent(true);
      setFormData(prev => ({ ...prev, otp: Array(6).fill("") }));
      setValidationErrors({});
      console.log('Password reset OTP sent successfully:', data);
    } catch (error: any) {
      console.error('Send password reset OTP error:', error);

      if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        setApiErrors('Network error: Please check your internet connection and API server status');
      } else if (error.message.includes('timeout')) {
        setApiErrors('Request timeout: Please try again in a moment');
      } else if (error.message.includes('API endpoint not found')) {
        setApiErrors('API Error: Password reset OTP endpoint not implemented yet. Expected: POST /auth/login');
      } else {
        setApiErrors(error.message || 'Failed to send OTP for password reset. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    setApiErrors('');
    setValidationErrors({});

    const errors: any = {};
    const otpCode = formData.otp.join('');

    if (!otpCode.trim()) {
      errors.otp = 'Please enter the OTP code sent to your email/mobile';
    } else if (otpCode.length < 4) {
      errors.otp = 'OTP must be at least 4 characters long';
    } else if (otpCode.length > 6) {
      errors.otp = 'OTP should not exceed 6 characters';
    } else if (!/^\d+$/.test(otpCode)) {
      errors.otp = 'OTP should contain only numbers';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
      // const isEmail = validateEmail(formData.emailOrPhone);
      
      // if (isEmail) {
      //   requestBody.email = formData.emailOrPhone;
      //   // requestBody.method = 'email';
      // } else {
      //   requestBody.mobile = formData.emailOrPhone;
      //   // requestBody.method = 'sms';
      // }
      const requestBody: any = {
        otp: otpCode,
        loginId: formData.emailOrPhone
      };

      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.auth.verifyLoginOtp}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json();
        } else {
          const htmlText = await response.text();
          throw new Error(`Server error (${response.status}): API endpoint not found or server not responding`);
        }

        if (response.status === 400) {
          throw new Error('Invalid OTP code or request. Please check your OTP and try again.');
        } else if (response.status === 408 || errorData?.message?.includes('expired')) {
          throw new Error('OTP has expired. Please request a new OTP.');
        } else if (response.status === 429) {
          throw new Error('Too many attempts. Please wait a moment before trying again.');
        } else {
          throw new Error(errorData?.message || 'Password reset failed. Please try again.');
        }
      }

      const data = await response.json();
      if (data.user) {
        setShowResetSuccess(true);
        setValidationErrors({});
        setOtpVerified(true)
        console.log('Password reset successful:', data);
      }

    } catch (error: any) {
      console.error('Password reset error:', error);

      if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        setApiErrors('Network error: Please check your internet connection and API server status');
      } else if (error.message.includes('timeout')) {
        setApiErrors('Request timeout: Please try again in a moment');
      } else if (error.message.includes('API endpoint not found')) {
        setApiErrors('API Error: Password reset endpoint not implemented yet. Expected: POST /auth/change-password');
      } else {
        setApiErrors(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    setApiErrors('');
    setValidationErrors({});

    const errors: any = {};
    const otpCode = formData.otp.join('');

    if (!formData.password?.trim()) {
      errors.password = 'New password is required';
    } else if (formData.password.length < 4) {
      errors.password = 'Password must be at least 4 characters long';
    }

    if (!formData.confirmPassword?.trim()) {
      errors.confirmPassword = 'Please confirm your new password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
      // const isEmail = validateEmail(formData.emailOrPhone);
      
      // if (isEmail) {
      //   requestBody.email = formData.emailOrPhone;
      //   // requestBody.method = 'email';
      // } else {
      //   requestBody.mobile = formData.emailOrPhone;
      //   // requestBody.method = 'sms';
      // }
      const requestBody: any = {
        newPassword: formData.password,
        loginId: formData.emailOrPhone
      };

      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.auth.verifyResetOtp}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json();
        } else {
          const htmlText = await response.text();
          throw new Error(`Server error (${response.status}): API endpoint not found or server not responding`);
        }

        if (response.status === 400) {
          throw new Error('Invalid OTP code or request. Please check your OTP and try again.');
        } else if (response.status === 408 || errorData?.message?.includes('expired')) {
          throw new Error('OTP has expired. Please request a new OTP.');
        } else if (response.status === 429) {
          throw new Error('Too many attempts. Please wait a moment before trying again.');
        } else {
          throw new Error(errorData?.message || 'Password reset failed. Please try again.');
        }
      }

      const data = await response.json();
      setShowResetSuccess(true);
      setValidationErrors({});
      console.log('Password reset successful:', data);

      setTimeout(() => {
        window.location.href = '/login';
      }, 3000);

    } catch (error: any) {
      console.error('Password reset error:', error);

      if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        setApiErrors('Network error: Please check your internet connection and API server status');
      } else if (error.message.includes('timeout')) {
        setApiErrors('Request timeout: Please try again in a moment');
      } else if (error.message.includes('API endpoint not found')) {
        setApiErrors('API Error: Password reset endpoint not implemented yet. Expected: POST /auth/change-password');
      } else {
        setApiErrors(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const isFormFilled = formData.emailOrPhone.trim() !== "";

  return (
    // <div className="min-h-screen bg-[#f6f8fb] flex flex-col lg:flex-row font-sans">
    //   {/* Left Side - Illustration Image */}
    //   <div className="w-full lg:w-1/2 bg-[#f6f8fb] hidden lg:flex items-center justify-center p-0 min-h-[300px] lg:min-h-screen">
    //     <img
    //       src="/image.png"
    //       alt="Illustration"
    //       className="w-full max-w-md lg:max-w-lg h-auto object-contain rounded-xl"
    //       style={{ backgroundColor: '#f6f8fb' }}
    //     />
    //   </div>
    //   {/* Right Side - Reset Form */}
    //   <div className="w-full lg:w-1/2 flex items-center justify-center p-4 lg:p-0 bg-white min-h-screen">
    //     <div className="w-full max-w-lg">
    //       <div className="mb-10">
    //         <h1 className="text-center text-2xl font-bold text-slate-800">SamePage</h1>
    //       </div>

    //       {/* API Error Message */}
    //       {showApiError && apiErrors && (
    //         <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
    //           <div className="flex items-start">
    //             <X className="h-5 w-5 text-red-400 mt-0.5 mr-3 flex-shrink-0" />
    //             <div className="flex-1">
    //               <h3 className="text-sm font-medium text-red-800 mb-1">Error</h3>
    //               <p className="text-sm text-red-700">{apiErrors}</p>
    //             </div>
    //             <button
    //               onClick={() => setShowApiError(false)}
    //               className="ml-3 flex-shrink-0 text-red-400 hover:text-red-600 transition-colors"
    //             >
    //               <X className="h-4 w-4" />
    //             </button>
    //           </div>
    //         </div>
    //       )}

    //       {/* OTP Sent Success Message */}
    //       {showOtpSent && (
    //         <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
    //           <div className="flex items-start">
    //             <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 mr-3 flex-shrink-0" />
    //             <div className="flex-1">
    //               <h3 className="text-sm font-medium text-green-800 mb-1">OTP Sent Successfully</h3>
    //               <p className="text-sm text-green-700">
    //                 Please check your {validateEmail(formData.emailOrPhone) ? 'email' : 'mobile'} for the verification code.
    //               </p>
    //             </div>
    //             <button
    //               onClick={() => setShowOtpSent(false)}
    //               className="ml-3 flex-shrink-0 text-green-400 hover:text-green-600 transition-colors"
    //             >
    //               <X className="h-4 w-4" />
    //             </button>
    //           </div>
    //         </div>
    //       )}

    //       {/* Password Reset Success Message */}
    //       {showResetSuccess && (
    //         <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
    //           <div className="flex items-start">
    //             <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 mr-3 flex-shrink-0" />
    //             <div className="flex-1">
    //               <h3 className="text-sm font-medium text-green-800 mb-1">Password Reset Successful</h3>
    //               <p className="text-sm text-green-700">
    //                 Your password has been updated successfully. Redirecting to login page...
    //               </p>
    //             </div>
    //           </div>
    //         </div>
    //       )}

    //       {!otpSent ? (
    //         // Step 1: Request OTP
    //         <form onSubmit={handleSendOtp} className="space-y-6">
    //           <div>
    //             <label className="block text-base font-medium text-slate-800 mb-2">
    //               Email ID/ User ID / Mobile Number
    //             </label>
    //             <div className="relative">
    //               <input
    //                 type="text"
    //                 name="emailOrPhone"
    //                 value={formData.emailOrPhone}
    //                 onChange={handleInputChange}
    //                 placeholder="name@company.com or +61 123456789"
    //                 className={`w-full px-4 py-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 text-base pr-12 ${
    //                   validationErrors.emailOrPhone ? 'border-red-300 bg-red-50' : 'border-slate-300'
    //                 }`}
    //               />
    //               <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
    //                 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12A4 4 0 1 1 8 12a4 4 0 0 1 8 0Zm0 0v1a4 4 0 0 1-4 4H7m9 0h-1a4 4 0 0 1-4-4v-1" /></svg>
    //               </span>
    //             </div>
    //             {validationErrors.emailOrPhone && (
    //               <p className="mt-1 text-sm text-red-600">{validationErrors.emailOrPhone}</p>
    //             )}
    //           </div>
    //           <div className="pt-2">
    //             <button
    //               type="submit"
    //               disabled={loading}
    //               className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-md text-lg transition duration-200 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
    //             >
    //               {loading ? 'Sending OTP...' : 'Send OTP'}
    //             </button>
    //           </div>
    //         </form>
    //       ) : (
    //         // Step 2: Enter OTP and Set New Password
    //         <form onSubmit={handleResetPassword} className="space-y-6">
    //           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    //             {/* OTP Input */}
    //             <div>
    //               <label className="block text-base font-medium text-slate-800 mb-2">
    //                 OTP / if using mobile
    //               </label>
    //               <div className="relative">
    //                 <input
    //                   type="text"
    //                   name="otp"
    //                   value={formData.otp}
    //                   onChange={handleInputChange}
    //                   placeholder="6 - digit code"
    //                   className={`w-full px-4 py-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 text-base pr-12 ${
    //                     validationErrors.otp ? 'border-red-300 bg-red-50' : 'border-slate-300'
    //                   }`}
    //                   maxLength={6}
    //                 />
    //                 <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
    //                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" /></svg>
    //                 </span>
    //               </div>
    //               {validationErrors.otp && (
    //                 <p className="mt-1 text-sm text-red-600">{validationErrors.otp}</p>
    //               )}
    //             </div>
    //             {/* Empty div for spacing */}
    //             <div></div>
    //           </div>
    //           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    //             {/* New Password Input */}
    //             <div>
    //               <label className="block text-base font-medium text-slate-800 mb-2">
    //                 New password / PIN
    //               </label>
    //               <div className="relative">
    //                 <input
    //                   type={showPassword ? "text" : "password"}
    //                   name="password"
    //                   value={formData.password}
    //                   onChange={handleInputChange}
    //                   placeholder="Create New Credential"
    //                   className={`w-full px-4 py-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 text-base pr-12 ${
    //                     validationErrors.password ? 'border-red-300 bg-red-50' : 'border-slate-300'
    //                   }`}
    //                 />
    //                 <button
    //                   type="button"
    //                   onClick={() => setShowPassword(!showPassword)}
    //                   className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
    //                 >
    //                   {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
    //                 </button>
    //               </div>
    //               {validationErrors.password && (
    //                 <p className="mt-1 text-sm text-red-600">{validationErrors.password}</p>
    //               )}
    //             </div>
    //             {/* Confirm Password Input */}
    //             <div>
    //               <label className="block text-base font-medium text-slate-800 mb-2">
    //                 Confirm new password / PIN
    //               </label>
    //               <div className="relative">
    //                 <input
    //                   type={showConfirmPassword ? "text" : "password"}
    //                   name="confirmPassword"
    //                   value={formData.confirmPassword}
    //                   onChange={handleInputChange}
    //                   placeholder="Confirm Credential"
    //                   className={`w-full px-4 py-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 text-base pr-12 ${
    //                     validationErrors.confirmPassword ? 'border-red-300 bg-red-50' : 'border-slate-300'
    //                   }`}
    //                 />
    //                 <button
    //                   type="button"
    //                   onClick={() => setShowConfirmPassword(!showConfirmPassword)}
    //                   className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
    //                 >
    //                   {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
    //                 </button>
    //               </div>
    //               {validationErrors.confirmPassword && (
    //                 <p className="mt-1 text-sm text-red-600">{validationErrors.confirmPassword}</p>
    //               )}
    //             </div>
    //           </div>
    //           <div className="flex space-x-4">
    //             <button
    //               type="button"
    //               onClick={() => setOtpSent(false)}
    //               className="flex-1 py-3 px-4 border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 font-semibold rounded-md transition duration-200"
    //             >
    //               Back
    //             </button>
    //             <button
    //               type="submit"
    //               disabled={loading}
    //               className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-md transition duration-200 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
    //             >
    //               {loading ? 'Resetting...' : 'Reset Password'}
    //             </button>
    //           </div>
    //         </form>
    //       )}
    //       <div className="text-right mt-12 pr-2">
    //         <p className="text-xs text-slate-400">© Copyright 2025 SamePage</p>
    //       </div>
    //     </div>
    //   </div>
    // </div>

    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-[471px] shadow-lg rounded-2xl p-6">
        <CardHeader className='pb-1'>
          <CardTitle className="text-2xl text-center tracking-wide">
            Same<strong>Page</strong>
          </CardTitle>
          <p className="text-center font-medium text-[25px] leading-[36px] font-inter mt-4">
            {!otpSent ? 'Forgot Password' : 'Set New Password'}
          </p>
        </CardHeader>

        <CardContent>
          <div className="space-y-7">
            <p className="text-sm text-center">
              {!otpSent
                ? 'Please enter your details to reset the password'
                : `We sent a reset code to ${formData.emailOrPhone}. Enter the 6-digit code and set your new password.`
              }
            </p>
            {!otpSent ? (
              // Step 1: Enter email/phone for OTP
              <>
                <FormInput
                  label="Email ID / Mobile / Username"
                  name="emailOrPhone"
                  placeholder="Enter Email Id/Mobile"
                  value={formData.emailOrPhone}
                  onChange={handleInputChange}
                  error={validationErrors.emailOrPhone}
                  required
                  leftIcon={<Mail className="w-4 h-4 text-gray-400" />}
                />
                <FormButton
                  disabled={!isFormFilled || loading}
                  onClick={handleSendOtp}
                  loading={loading}
                  loadingText="Sending OTP..."
                  className="form-button-compact"
                  fullWidth
                >
                  Send Reset Code
                </FormButton>

                {/* Login Link */}
                <div className="text-center mt-4">
                  <span className="text-sm text-gray-600">Remember your password? </span>
                  <Link href="/login" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                    Back to Login
                  </Link>
                </div>
              </>
            ) : (
              // Step 2: Enter OTP and new password
              <>
                {
                  !otpVerified ? 
                
                <>
                  <FormOtp
                    label="Verification Code"
                    description="Enter the 6-digit code sent to your email/mobile"
                    required
                    length={6}
                    value={formData.otp}
                    onChange={handleOtpChange}
                    onKeyDown={handleOtpKeyDown}
                    error={validationErrors.otp}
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
                  <FormButton
                    disabled={!formData.otp.every(digit => digit !== "") || loading}
                    onClick={handleVerifyOtp}
                    loading={loading}
                    loadingText="Resetting Password..."
                    className="form-button-compact"
                    fullWidth
                  >
                    Verify
                  </FormButton>
                </>
                :
                <>
                  <FormPassword
                    label="New Password"
                    name="password"
                    placeholder="Enter your new password"
                    value={formData.password}
                    onChange={handleInputChange}
                    error={validationErrors.password}
                    required
                    leftIcon={<Lock className="w-4 h-4 text-gray-400" />}
                  />

                  <FormPassword
                    label="Confirm Password"
                    name="confirmPassword"
                    placeholder="Confirm your new password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    error={validationErrors.confirmPassword}
                    required
                    leftIcon={<Lock className="w-4 h-4 text-gray-400" />}
                  />

                  <FormButton
                    disabled={!formData.otp.every(digit => digit !== "") || !formData.password || !formData.confirmPassword || loading}
                    onClick={handleResetPassword}
                    loading={loading}
                    loadingText="Resetting Password..."
                    className="form-button-compact"
                    fullWidth
                  >
                    Reset Password
                  </FormButton>
                </>
                

                
                }
                {/* Login Link */}
                <div className="text-center mt-4">
                  <span className="text-sm text-gray-600">Remember your password? </span>
                  <Link href="/login" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                    Back to Login
                  </Link>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
