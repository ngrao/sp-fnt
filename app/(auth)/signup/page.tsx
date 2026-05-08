'use client';

import { WizardStepper, steps } from './wizardSteps';
import { Mail, MessageSquare, X, CheckCircle, Phone, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Building, FileText, Landmark, Building2, MapPin, CreditCardIcon, CreditCard, Calendar, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SiVisa, SiMastercard, SiPaypal, SiGooglepay, SiApplepay, } from "react-icons/si";
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL, API_ENDPOINTS } from '@/shared/lib/config/config';
import { Card, CardContent } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import Link from "next/link"
import { userDetailsSchema, companyDetailsSchema, planDetailsSchema, paymentDetailsSchema, signupSchema } from "@/shared/lib/validation/signupValidationSchemas";
import { z, ZodError } from "zod";
import UserDetails from './steps/UserDetails';
import CompanyDetails from './steps/CompanyDetails';
import PlanDetails from './steps/PlanDetails';
import PaymentDetails from './steps/PaymentDetails';
import ReviewDetails from './steps/ReviewDetails';
import AccountVerification from './steps/AccountVerification';


export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [stepErrors, setStepErrors] = useState<string>('');
  const [submitSuccess, setSubmitSuccess] = useState<string>('');
  const [submitError, setSubmitError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  const stepTitles = [
    "Create an account",
    "Please fill in the company details",
    "Select the plan that best fits your business needs",
    "Enter your payment information to complete the process",
    "Review your details and create an account",
  ];

  const [form, setForm] = useState({
    tenantId: '',
    userName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: "",
    otp: Array(6).fill(""),
    pin: Array(4).fill(""),
    confirmPin: Array(4).fill(""),
    otpMethod: 'email',
    companyName: '',
    abn: '',
    primaryContact: '',
    contactEmail: '',
    phone: '',
    billingContact: '',
    plan: 'free',
    paymentMethod: '',
    cardholder: '',
    cardNumber: '',
    expiry: '',
    cvc: '',
    promocode: ''
  });

  const formRef = useRef(form);
  const signupCompleteRef = useRef(false);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  // Cleanup inactive user when user leaves the page without completing signup
  useEffect(() => {
    const cleanup = () => {
      const currentForm = formRef.current;
      if (currentForm.userName && !signupCompleteRef.current && !currentForm.tenantId) {
        const payload = JSON.stringify({ username: currentForm.userName });
        navigator.sendBeacon(
          `${API_BASE_URL}${API_ENDPOINTS.users.cleanupInactive}`,
          new Blob([payload], { type: 'application/json' })
        );
        localStorage.removeItem('otpToken');
        localStorage.removeItem('userId');
        localStorage.removeItem('fromEdit');
      }
    };

    window.addEventListener('beforeunload', cleanup);
    return () => {
      window.removeEventListener('beforeunload', cleanup);
    };
  }, []);

  const handleSubmit = async () => {
    setStepErrors('');
    setSubmitError('');
    setSubmitSuccess('');

    setIsSubmitting(true);

    try {
      console.log('Submitting form:', form);

      const submitData = {
        name: form.userName,
        companyName: form.companyName,
        abn: form.abn,
        contactName: form.primaryContact,
        contactEmail: form.contactEmail,
        phone: form.phone,
        billingContact: form.billingContact,
        plan: form.plan,
        email: form.email,

        subdomain: form.companyName?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'tenant',
        status: 'Inactive',

        mobile: form.mobile,
        otpMethod: form.otpMethod,
        paymentMethod: form.paymentMethod,
        cardholder: form.cardholder,
        cardNumber: form.cardNumber,
        expiry: form.expiry,
        cvc: form.cvc,

        otpVerified: otpVerified,
        accountVerified: otpVerified,

        signupSource: 'web-wizard',
        signupDate: new Date().toISOString(),
        userAgent: navigator.userAgent,

        stepsCompleted: (step + 1).toString(),
        formVersion: '1.0',

        promocode: form.promocode || undefined,
      };

      console.log('Mapped submit data:', submitData);

      // Step 1: Create tenant
      const tenantResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.create}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData)
      });

      if (!tenantResponse.ok) {
        const errorData = await tenantResponse.json();
        const errorMessage = errorData.message || 'Failed to create account. Please check your information and try again.';
        setSubmitError(errorMessage);
        console.log('Account creation failed:', errorMessage);
        return;
      }

      const tenantData = await tenantResponse.json();
      const tenantId = tenantData.id;
      console.log('Tenant created successfully!', tenantData);

      // Step 2: Create user with password and tenantId
      const userResponse = await fetch(`${API_BASE_URL}/auth/create-user-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          tenantId: tenantId
        })
      });

      if (!userResponse.ok) {
        const errorData = await userResponse.json();
        const errorMessage = errorData.message || 'Failed to create user account. Please try logging in.';
        console.log('User creation response:', errorMessage);

        // If user already exists, that's OK - they can just login with their credentials
        if (errorMessage.includes('already exists')) {
          console.log('User already exists - this is OK, user can login');
        } else {
          // Rollback: delete the tenant since user creation failed
          // The tenant stays Inactive so next signup attempt will clean it up automatically
          console.log('User creation failed, tenant will be cleaned up on next signup attempt');
          setSubmitError(errorMessage);
          return;
        }
      } else {
        const userData = await userResponse.json();
        console.log('User created successfully with Admin role!', userData);
      }

      setStepErrors('');
      setSubmitError('');
      setSubmitSuccess('🎉 Account created successfully! Welcome to SamePage. You can now start using all features of your selected plan.');

      // Mark signup as complete so beforeunload doesn't clean up the user
      signupCompleteRef.current = true;
      // Move to congratulations step instead of redirecting
      setStep(6);
    } catch (error: any) {
      console.error('Submission error:', error);
      let errorMessage = 'Unable to create account. Please try again.';

      if (error.message?.includes('NetworkError') || error.message?.includes('fetch')) {
        errorMessage = 'Network error: Please check your internet connection and try again.';
      } else if (error.message?.includes('timeout')) {
        errorMessage = 'Request timeout: The server is taking too long to respond. Please try again.';
      } else if (error.name === 'AbortError') {
        errorMessage = 'Request was cancelled. Please try again.';
      }

      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendOtp = () => {
    setOtpSent(true);
  };

  const handleValidateOtp = () => {
    setOtpVerified(true);
  };

  const handleCancel = async () => {
    // If userName exists, try to delete the user record created during OTP verification
    if (form.userName) {
      try {
        await fetch(`${API_BASE_URL}${API_ENDPOINTS.users.deleteByUsername}/${encodeURIComponent(form.userName)}`, {
          method: 'DELETE',
        });
      } catch (error) {
        // Ignore errors - user may not have been created yet
        console.log('User cleanup skipped:', error);
      }
    }
    localStorage.removeItem('otpToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('fromEdit');
    router.push('/login');
  };

  const gotoStep = async () => {
    const isFromReview = await localStorage.getItem('fromEdit')
    if(isFromReview) {
      setStep(5)
    } else {
      setStep(prev => prev + 1)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Centered content */}
      <div className="w-full max-w-4xl mx-auto">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-wide">
            Same<strong>Page</strong>
          </h1>
          {step <= stepTitles.length ? (
            <h2 className="text-lg sm:text-[25px] font-medium leading-normal sm:leading-[36px] font-inter mt-2 px-4">
              {stepTitles[step - 1]}
            </h2>
          ) : (
            <h2 className="text-lg sm:text-[25px] font-medium leading-normal sm:leading-[36px] font-inter mt-2">
              Success
            </h2>
          )}
        </div>

        {/* Progress steps - scrollable on mobile */}
        <div className="w-full overflow-x-auto pb-2 sm:overflow-x-visible">
          <div className="min-w-[600px] sm:min-w-0 flex justify-between mb-5 relative px-4 sm:px-0">
            {steps.map((title, index) => {
              const current = index + 1;
              const isActive = step === current;
              const isCompleted = step > current;

              return (
                <div
                  key={index}
                  className={`flex flex-col items-center text-center w-full relative ${isCompleted ? "cursor-pointer" : ""}`}
                  // onClick={() => isCompleted && setStep(current)}
                  onClick={() => setStep(current)}
                >
                  <div
                    className={`flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 z-10 ${isActive
                      ? "border-blue-600 bg-blue-600 text-white"
                      : isCompleted
                        ? "border-blue-600 bg-blue-100 text-blue-600"
                        : "border-gray-300 text-gray-400"
                      }`}
                  >
                    {current}
                  </div>

                  <span
                    className={`text-[10px] sm:text-xs mt-2 whitespace-nowrap ${isActive ? "text-blue-600 font-medium" : "text-gray-500"
                      }`}
                  >
                    {title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mb-5 w-full h-[2px] bg-gray-300"></div>

        <Card className="w-full shadow-none border-none">
          <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6">
            <div className="w-full mx-auto">
              {step === 1 && (
                <UserDetails
                  form={form}
                  setForm={setForm}
                  onNext={() => {
                    gotoStep()
                  }}
                  onCancel={handleCancel}
                  errors={errors}
                  otpSent={otpSent}
                  otpVerified={otpVerified}
                  setOtpVerified={setOtpVerified}
                  handleValidateOtp={handleValidateOtp}
                />
              )}
              {step === 2 && (
                <CompanyDetails
                  form={form}
                  setForm={setForm}
                  onNext={() => gotoStep()}
                  onBack={() => setStep(prev => prev - 1)}
                  onCancel={handleCancel}
                  errors={errors}
                />
              )}
              {step === 3 && (
                <PlanDetails
                  form={form}
                  setForm={setForm}
                  onNext={() => gotoStep()}
                  onBack={() => setStep(prev => prev - 1)}
                  onCancel={handleCancel}
                  errors={errors}
                />
              )}
              {step === 4 && (
                <PaymentDetails
                  form={form}
                  setForm={setForm}
                  onNext={() => gotoStep()}
                  onBack={() => setStep(prev => prev - 1)}
                  onCancel={handleCancel}
                  errors={errors}
                />
              )}
              {step === 5 && (
                <ReviewDetails
                  form={form}
                  setForm={setForm}
                  onNext={() => gotoStep()}
                  onBack={() => setStep(prev => prev - 1)}
                  onCancel={handleCancel}
                  handleSubmit={handleSubmit}
                  isSubmitting={isSubmitting}
                  onEditStep={(stepNumber: number) => setStep(stepNumber)}
                  submitError={submitError}
                  setSubmitError={setSubmitError}
                />
              )}
              {step === 6 && <AccountVerification />}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}