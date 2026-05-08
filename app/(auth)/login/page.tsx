"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { API_BASE_URL, API_ENDPOINTS } from '@/shared/lib/config/config';
import { useUserStore } from '@/shared/store/useUserStore';
import { useTenantSettingsStore } from '@/shared/store/useTenantSettingsStore';
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group"
import { Label } from "@/shared/ui/label"
import { FormInput, FormPassword, FormButton, FormOtp, formValidation } from '@/shared/ui/form-components';
import { Facebook, Apple, Chrome, User, Lock, Eye, EyeOff, HelpCircle, X, CheckCircle, RefreshCcw } from "lucide-react";
import {
  validateEmail as globalValidateEmail,
  validatePhone,
  validateRequired,
  validateLength,
  validatePasswordStrength,
  VALIDATION_MESSAGES,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [apiErrors, setApiErrors] = useState<string>('');
  const [showApiError, setShowApiError] = useState(false);
  const [showOtpSent, setShowOtpSent] = useState(false);
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState<any>({});
  const [useOtpLogin, setUseOtpLogin] = useState(false);
  const [selectedPage, setSelectedPage] = useState('Portal');
  const [validationStates, setValidationStates] = useState({
    emailOrPhone: null as ValidationResult | null,
    password: null as ValidationResult | null,
    otp: null as ValidationResult | null
  });

  const [formData, setFormData] = useState({
    emailOrPhone: '',
    password: '',
    otp: Array(6).fill(""),
    rememberMe: false,
  });

  const otpRefs = useRef<HTMLInputElement[]>([]);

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

  React.useEffect(() => {
    setShowOtpSent(otpSent);
  }, [otpSent]);

  React.useEffect(() => {
    if (apiErrors) {
      setShowApiError(true);
    }
  }, [apiErrors]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Clear previous errors
    setValidationErrors((prev: any) => ({ ...prev, [name]: '' }));
    setValidationStates(prev => ({ ...prev, [name]: null }));
    setApiErrors('');

    // Real-time validation for email/phone field
    if (name === 'emailOrPhone' && value.length > 0) {
      const validation = validateField(name, value);
      setValidationStates(prev => ({ ...prev, [name]: validation }));

      if (!validation.isValid) {
        setValidationErrors((prev: any) => ({
          ...prev,
          [name]: validation.message
        }));
      }
    }
  };

  const validateEmail = (email: string) => {
    const result = globalValidateEmail(email);
    return result.isValid;
  };

  const validateMobile = (mobile: string) => {
    const result = validatePhone(mobile);
    return result.isValid;
  };

  const isEmailOrMobile = (input: string) => {
    return validateEmail(input) || validateMobile(input);
  };

  const validateField = (name: string, value: string): ValidationResult => {
    switch (name) {
      case 'emailOrPhone':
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

      case 'password':
        const requiredResult = validateRequired(value, 'Password');
        if (!requiredResult.isValid) return requiredResult;

        return validateLength(value, 4, undefined, 'Password');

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

  const handleSendOtp = async (e: React.FormEvent) => {

    e.preventDefault();

    setApiErrors('');
    setValidationErrors({});

    const errors: any = {};

    // Use global validation system
    if (!formData.emailOrPhone?.trim()) {
      const validation = validateRequired(formData.emailOrPhone, 'Email or mobile number');
      errors.emailOrPhone = validation.message;
    } else {
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoadingOtp(true);

    try {
      // const isEmail = validateEmail(formData.emailOrPhone);
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
      const requestBody: any = {
        loginId: formData.emailOrPhone
      };
      
      // if (isEmail) {
      //   // requestBody.method = 'email';
      // } else {
      //   // requestBody.method = 'sms';
      // }

      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.auth.login}`, {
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
          throw new Error('No account found with this email or mobile number. Please check your details or sign up for a new account.');
        } else if (response.status === 429) {
          throw new Error('Too many OTP requests. Please wait a moment before trying again.');
        } else {
          throw new Error(errorData?.message || 'Failed to send OTP. Please try again.');
        }
      }

      const data = await response.json();
      setOtpSent(true);
      setFormData(prev => ({ ...prev, password: '', otp: Array(6).fill("") }));
      setValidationErrors({});
    } catch (error: any) {
      console.error('Send login OTP error:', error);

      if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        setApiErrors('Network error: Please check your internet connection and API server status');
      } else if (error.message.includes('timeout')) {
        setApiErrors('Request timeout: Please try again in a moment');
      } else if (error.message.includes('API endpoint not found')) {
        setApiErrors('API Error: Login OTP endpoint not implemented yet. Please contact support or use password login.');
      } else {
        setApiErrors(error.message || 'Failed to send OTP. Please try again.');
      }
    } finally {
      setLoadingOtp(false);
    }
  };

  const gotoPortalOld = (user: any) => {
    let pageName = 'dashboard';
    if (user?.isSuperAdmin) {
      window.location.href = '/' + pageName;
    } else if (user?.userTenants && user.userTenants.length > 0) {
      const tenantId = user.userTenants[0].tenantId;
      if (selectedPage == 'JobApp') {
        pageName = 'calendar/jobDashboard';
      } else if (selectedPage == 'QuoteApp') {
        pageName = 'quotes/quotes-dashboard';
      } else {
        pageName = 'contractor-dashboard';
      }
      if (user.userType == null || user.userType == '' || user.userType == 'Contractor') {
        window.location.href = `/${pageName}?tenantId=${tenantId}`;
      } else {
        window.location.href = `/${pageName}?tenantId=${tenantId}`;
      }
    } else {
      window.location.href = '/dashboard';
    }
  }

  const gotoPortal = (user: any, permissions: any) => {
    if (user?.isSuperAdmin) {
      window.location.href = '/dashboard';
      return;
    }

    if (user?.userTenants && user.userTenants.length > 0) {
      const userTenant = user.userTenants[0];
      const tenantId = userTenant.tenantId;

      // Determine page based on selected radio button
      let pageName: string;
      if (selectedPage === 'JobApp') {
        pageName = 'calendar/jobDashboard';
      } else if (selectedPage === 'QuoteApp') {
        pageName = 'quotes/quotes-dashboard';
      } else {
        // Use role's landingPage for Portal selection, fallback to 'contractor-dashboard'
        const roleLandingPage = userTenant.role?.landingPage;
        pageName = roleLandingPage && roleLandingPage !== 'dashboard'
          ? roleLandingPage
          : 'contractor-dashboard';
        console.log(pageName)
        if(pageName == 'contractor-dashboard' && !permissions.includes("dashboard.manage")){
          setApiErrors("You don't have permission to access Portal");
          setShowLoginSuccess(false);
          setLoadingOtp(false);
          return;
        }
      }

      window.location.href = `/${pageName}?tenantId=${tenantId}`;
    } else {
      window.location.href = '/dashboard';
    }
  }
  const handleVerifyLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setApiErrors('');
    setValidationErrors({});

    const errors: any = {};
    const otpCode = formData.otp.join('');

    // Use global validation system
    if (!otpCode.trim()) {
      const validation = validateRequired(otpCode, 'OTP');
      errors.otp = validation.message;
    } else {
      const validation = validateField('otp', otpCode);
      if (!validation.isValid) {
        errors.otp = validation.message;
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoadingOtp(true);

    try {
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
      const requestBody: any = {
        loginId: formData.emailOrPhone,
        otp: otpCode
      };

      // if (isEmail) {
      //   //  requestBody.method = 'email';
      // } else {
      //   //   requestBody.method = 'sms';
      // }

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
          throw new Error('Invalid OTP code. Please check and try again.');
        } else if (response.status === 408 || errorData?.message?.includes('expired')) {
          throw new Error('OTP has expired. Please request a new OTP.');
        } else if (response.status === 429) {
          throw new Error('Too many attempts. Please wait a moment before trying again.');
        } else {
          throw new Error(errorData?.message || 'Login verification failed. Please try again.');
        }
      }

      const data = await response.json();

      if (data.access_token) {
        localStorage.setItem('accessToken', data.access_token);
      }
      if (data.refreshToken) {
        localStorage.setItem('refreshToken', data.refreshToken);
      }
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      const { setAuth } = useUserStore.getState();
      setAuth(data.user, data.access_token, data.refreshToken);

      const tenantId = data.user?.userTenants?.[0]?.tenantId;
      if (tenantId) {
        useTenantSettingsStore.getState().fetchTenantSettings(tenantId, data.access_token);
      }

      setShowLoginSuccess(true);
      setValidationErrors({});
      console.log('Login successful:', data);

      // Check permissions before redirect
      const user = data.user;
      const permissions = await getPermissions(user.id, data.access_token);

      if (!user?.isSuperAdmin && user?.userTenants && user.userTenants.length > 0) {
        if (selectedPage === 'JobApp' && !permissions.includes("jobapp.manage")) {
          setApiErrors("You don't have permission to access Job App");
          setShowLoginSuccess(false);
          setLoadingOtp(false);
          return;
        }
        if (selectedPage === 'QuoteApp' && !permissions.includes("quoteapp.manage")) {
          setApiErrors("You don't have permission to access Quote App");
          setShowLoginSuccess(false);
          setLoadingOtp(false);
          return;
        }
      }

      setTimeout(() => {
        gotoPortal(user, permissions)
      }, 500);

    } catch (error: any) {
      console.error('Verify login OTP error:', error);

      if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        setApiErrors('Network error: Please check your internet connection and API server status');
      } else if (error.message.includes('timeout')) {
        setApiErrors('Request timeout: Please try again in a moment');
      } else if (error.message.includes('API endpoint not found')) {
        setApiErrors('API Error: Login OTP verification endpoint not implemented yet. Please contact support.');
      } else {
        setApiErrors(error.message);
      }
    } finally {
      setLoadingOtp(false);
    }
  };

  const getPermissions = async (userId: string, accessToken: string) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
        // const accessToken = localStorage.getItem("accessToken");
        // Build query params: tenantId and/or userId
        const params = new URLSearchParams();
        if (userId) params.set("userId", userId);
        const permQuery = params.toString() ? `?${params.toString()}` : '';
        const res = await fetch(`${apiUrl}/auth/get-permissions${permQuery}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        // string[]

        console.log;
        if (res.ok) {
          const { permissions } = await res.json();
          return permissions
        }
    return []
  }

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setApiErrors('');
    setValidationErrors({});

    const errors: any = {};

    // Use global validation system for email/phone
    if (!formData.emailOrPhone?.trim()) {
      const validation = validateRequired(formData.emailOrPhone, 'Email, username or mobile number');
      errors.emailOrPhone = validation.message;
    } else {
      const validation = validateField('emailOrPhone', formData.emailOrPhone);
      if (!validation.isValid) {
        errors.emailOrPhone = validation.message;
      }
    }

    // Use global validation system for password
    if (!formData.password?.trim()) {
      
      const validation = validateRequired(formData.password, 'Password');
      errors.password = validation.message;
      console.log("tttttttt")
    } else {
      const validation = validateField('password', formData.password);
      if (!validation.isValid) {
        errors.password = validation.message;
        console.log("lllllllll")
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.auth.loginPassword}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          loginId: formData.emailOrPhone,
          password: formData.password,
          rememberMe: formData.rememberMe
        })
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

        if (response.status === 401) {
          throw new Error(errorData.message);
          // throw new Error('Invalid credentials. Please check your email/mobile and password.');
        } else if (response.status === 404) {
          throw new Error('No account found with this email or mobile number. Please check your details or sign up for a new account.');
        } else {
          throw new Error(errorData?.message || 'Login failed. Please try again.');
        }
      }

      const data = await response.json();

      if (data.access_token) {
        localStorage.setItem('accessToken', data.access_token);
      }
      if (data.refreshToken) {
        localStorage.setItem('refreshToken', data.refreshToken);
      }
      if (data.user) {
        localStorage.setItem('userEmail', data.user.email.toString());
        localStorage.setItem('userData', JSON.stringify(data.user));
      }

      const { setAuth } = useUserStore.getState();
      setAuth(data.user, data.access_token, data.refreshToken);

      const tenantId = data.user?.userTenants?.[0]?.tenantId;
      if (tenantId) {
        useTenantSettingsStore.getState().fetchTenantSettings(tenantId, data.access_token);
      }

      setShowLoginSuccess(true);
      setValidationErrors({});
      console.log('Login successful:', data);

      // Check permissions before redirect
      const user = data.user;
      const permissions = await getPermissions(user.id, data.access_token);
      console.log(permissions);

      if (!user?.isSuperAdmin && user?.userTenants && user.userTenants.length > 0) {
        if (selectedPage === 'JobApp' && !permissions.includes("jobapp.manage")) {
          setApiErrors("You don't have permission to access Job App");
          setShowLoginSuccess(false);
          setLoading(false);
          return;
        }
        if (selectedPage === 'QuoteApp' && !permissions.includes("quoteapp.manage")) {
          setApiErrors("You don't have permission to access Quote App");
          setShowLoginSuccess(false);
          setLoading(false);
          return;
        }
      }

      setTimeout(() => {
        gotoPortal(user, permissions)
      }, 500);

    } catch (error: any) {
      console.error('Password login error:', error);

      if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        setApiErrors('Network error: Please check your internet connection and API server status');
      } else if (error.message.includes('timeout')) {
        setApiErrors('Request timeout: Please try again in a moment');
      } else if (error.message.includes('API endpoint not found')) {
        setApiErrors('API Error: Password login endpoint not implemented yet. Please use OTP login or contact support.');
      } else {
        setApiErrors(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const isFormFilled = useOtpLogin
    ? formData.emailOrPhone.trim() !== "" && formData.otp.every(digit => digit !== "")
    : formData.emailOrPhone.trim() !== "" && formData.password.trim() !== "";

  return (
    <div className="min-h-screen flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      {/* Center Login Form */}
      <div className="w-full max-w-lg space-y-8">
        <Card className="w-full shadow-xl border-0">
          <CardHeader className="text-center pb-8 pt-8">
            <CardTitle className="text-3xl font-bold mb-2">
              <span className="text-gray-600">Same</span>
              <span className="text-gray-900">Page</span>
            </CardTitle>
            <p className="text-gray-500 text-lg">Sign In</p>
          </CardHeader>

          <CardContent className="px-8 pb-8">
            {/* Error Messages */}
            {apiErrors && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                <div className="flex items-center justify-between">
                  <span className="text-red-700 text-sm">{apiErrors}</span>
                  <button
                    onClick={() => setApiErrors('')}
                    className="text-red-500 hover:text-red-700 ml-3"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Username/Email/Mobile Field */}
            <div className="mb-2">
              {/* OTP Toggle Button */}
              <div className="flex justify-end mb-3">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Login with OTP</span>
                  <button
                    type="button"
                    onClick={() => {
                      setUseOtpLogin(!useOtpLogin);
                      // Reset form when switching
                      setFormData(prev => ({ ...prev, password: '', otp: Array(6).fill("") }));
                      setOtpSent(false);
                      setApiErrors('');
                      setValidationErrors({});
                      setValidationStates({
                        emailOrPhone: null,
                        password: null,
                        otp: null
                      });
                    }}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-600 focus:ring-offset-2 ${useOtpLogin ? 'bg-blue-600' : 'bg-gray-200'
                      }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${useOtpLogin ? 'translate-x-5' : 'translate-x-0'
                        }`}
                    />
                  </button>
                </div>
              </div>

              <FormInput
                label="Username / Email / Mobile"
                name="emailOrPhone"
                placeholder="example@email.com"
                value={formData.emailOrPhone}
                onChange={handleInputChange}
                error={validationErrors.emailOrPhone}
                required
                leftIcon={<User className="w-4 h-4 text-gray-400" />}
                rightIcon={<HelpCircle className="w-4 h-4 text-gray-400" />}
              />
            </div>

            {/* Password Field - Only show if NOT using OTP login */}
            {!useOtpLogin && (
              <div className="mb-3">
                <FormPassword
                  label="Password/Pin"
                  name="password"
                  placeholder="**********"
                  value={formData.password}
                  onChange={handleInputChange}
                  error={validationErrors.password}
                  required
                  leftIcon={<Lock className="w-4 h-4 text-gray-400" />}
                />
              </div>
            )}

            {/* OTP Section */}
            {useOtpLogin && (
              <div className="mb-3">
                {!otpSent ? (
                  <FormButton
                    onClick={handleSendOtp}
                    disabled={!formData.emailOrPhone.trim() || loadingOtp}
                    loading={loadingOtp}
                    loadingText="Sending OTP..."
                    className="form-button-compact"
                    fullWidth
                  >
                    Generate OTP
                  </FormButton>
                ) : (
                  <div className="space-y-2">
                    <div>
                      <FormOtp
                        label="OTP Verification"
                        description={`Enter the 6-digit code sent to ${formData.emailOrPhone || 'your email/mobile'}`}
                        required
                        length={6}
                        value={formData.otp}
                        onChange={handleOtpChange}
                        onKeyDown={handleOtpKeyDown}
                        error={validationErrors.otp}
                        ref={(ref) => {
                          if (ref) {
                            // Store the refs for backward compatibility
                            for (let i = 0; i < 6; i++) {
                              const inputRef = ref.getInputRef(i);
                              if (inputRef) {
                                otpRefs.current[i] = inputRef;
                              }
                            }
                          }
                        }}
                      />

                      <div className="flex justify-between items-center mt-1 mb-2">
                        <span className="text-sm text-gray-500">Code Expires in 00:16</span>
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={loadingOtp}
                          className="text-blue-600 hover:text-blue-700 disabled:text-gray-400 text-sm font-medium min-w-[100px] text-right"
                        >
                          {loadingOtp ? "Sending..." : "Resend Code"}
                        </button>
                      </div>
                    </div>

                    <FormButton
                      onClick={handleVerifyLogin}
                      disabled={!formData.otp.every(digit => digit !== "") || loadingOtp}
                      loading={loadingOtp}
                      loadingText="Verifying OTP..."
                      className="form-button-compact"
                      fullWidth
                    >
                      Verify OTP
                    </FormButton>
                  </div>
                )}
              </div>
            )}
            <div className="mb-4">
              <RadioGroup 
                value={selectedPage} onValueChange={setSelectedPage}
                defaultValue="Portal" 
                className="flex flex-row items-center justify-center space-x-4 p-1"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Portal" id="Portal" />
                  <Label htmlFor="Portal">Portal</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="JobApp" id="JobApp" />
                  <Label htmlFor="JobApp">Job App</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="QuoteApp" id="QuoteApp" />
                  <Label htmlFor="QuoteApp">Quote App</Label>
                </div>
              </RadioGroup>
              
            </div>

            {/* Keep me logged in & Forgot Password */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="keepLogged"
                  checked={formData.rememberMe}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      rememberMe: !!checked,
                    }))
                  }
                  className="w-4 h-4"
                />
                <label
                  htmlFor="keepLogged"
                  className="text-sm text-gray-600 cursor-pointer"
                >
                  Keep me logged in
                </label>
              </div>
              <Link href="/reset" className="text-sm text-blue-600 hover:text-blue-700">
                Forgot Password
              </Link>
            </div>

            {/* Sign In Button - Only show if NOT using OTP login */}
            {!useOtpLogin && (
              <div className="mb-4">
                <FormButton
                  disabled={!isFormFilled || loading}
                  onClick={handlePasswordLogin}
                  loading={loading}
                  loadingText="Signing In..."
                  className="form-button-compact"
                  fullWidth
                >
                  {loading ? "Signing In..." : "Sign In"}
                </FormButton>
              </div>
            )}

            {/* Sign Up Link */}
            <div className="text-center">
              <span className="text-sm text-gray-600">Don't have an account? </span>
              <Link href="/signup" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                Sign Up
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
