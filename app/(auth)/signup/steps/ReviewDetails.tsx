
'use client';

import { Mail, MessageSquare, X, CheckCircle, Phone, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Building, FileText, Landmark, Building2, MapPin, CreditCardIcon, CreditCard, Calendar, ShieldCheck, CheckCircle2, Edit } from 'lucide-react';
import React, { useRef, useState } from 'react';
import Image from "next/image";
import { Card, CardContent } from "@/shared/ui/card";
import { FormButton } from '@/shared/ui/form-components';
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import Link from "next/link";
import {
  validateRequired,
  VALIDATION_MESSAGES,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from '@/shared/ui';

export default function ReviewDetails({
  onNext,
  onBack,
  onCancel,
  form,
  setForm,
  handleSubmit,
  isSubmitting,
  onEditStep,
  submitError,
  setSubmitError
}: {
  onNext: () => void;
  onBack: () => void;
  onCancel?: () => void;
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  handleSubmit: () => void;
  isSubmitting: boolean;
  onEditStep?: (step: number) => void;
  submitError?: string;
  setSubmitError?: (error: string) => void;
}) {
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [validationStates, setValidationStates] = useState({
    terms: null as ValidationResult | null
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const validateTerms = (accepted: boolean): ValidationResult => {
    if (!accepted) {
      return {
        isValid: false,
        message: 'Please accept the Terms and Conditions to continue',
        type: 'error',
        cssClass: 'form-validation-error'
      };
    }
    return {
      isValid: true,
      message: 'Terms and conditions accepted',
      type: 'success',
      cssClass: 'form-validation-success'
    };
  };

  const handleTermsChange = (accepted: boolean) => {
    setTermsAccepted(accepted);
    const validation = validateTerms(accepted);
    setValidationStates({ terms: validation });
    if (!validation.isValid) {
      setValidationErrors({ terms: validation.message });
    } else {
      setValidationErrors({});
    }
  };

  const handleSubmitWithValidation = () => {
    const validation = validateTerms(termsAccepted);
    setValidationStates({ terms: validation });

    if (!validation.isValid) {
      setValidationErrors({ terms: validation.message });
      return;
    }

    setValidationErrors({});
    localStorage.removeItem("fromEdit")
    localStorage.removeItem('otpToken')
    localStorage.removeItem('userId')
    handleSubmit();
  };
  // Get plan pricing for display
  const planPricing = {
    free: 0,
    basic: 20,
    standard: 20,
    pro: 50,
    enterprise: 0
  };
  
  const gotoStep = async (step: number) => {
    await localStorage.setItem("fromEdit", 'yes')
    if(onEditStep) {
      onEditStep(step)
    }
    
  }

  const currentAmount = planPricing[form.plan as keyof typeof planPricing] || 0;

  return (
    <div className="review-container">
      {
        !form.tenantId &&
        <div className="review-header">
          <h2 className="review-title">Review your details and create an account</h2>
        </div>
      }
      

      {/* API Error Display */}
      {submitError && (
        <div className="form-error-container mb-6">
          <X className="form-error-icon" />
          <span className="form-error-text">{submitError}</span>
        </div>
      )}

      {/* Review Cards Grid */}
      <div className="review-grid">

        {/* Account Details Card */}
        <Card className="review-card">
          <div className="review-card-header">
            <h3 className="review-card-title">Account details</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Edit className="review-edit-icon" onClick={() => gotoStep?.(1)} />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p>{'Edit'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="review-card-content">
            <div className="review-item">
              <span className="review-item-label">Username:</span>
              <span className="review-item-value">{form.userName || 'Not provided'}</span>
            </div>
            <div className="review-item">
              <span className="review-item-label">Email id:</span>
              <span className="review-item-value">{form.email || 'Not provided'}</span>
            </div>
            <div className="review-item">
              <span className="review-item-label">Contact number:</span>
              <span className="review-item-value">{form.mobile || 'Not provided'}</span>
            </div>
          </div>
        </Card>

        {/* Company Details Card */}
        <Card className="review-card">
          <div className="review-card-header">
            <h3 className="review-card-title">Company details</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Edit className="review-edit-icon" onClick={() => gotoStep?.(2)} />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p>{'Edit'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="review-card-content">
            <div className="review-item">
              <span className="review-item-label">Company name:</span>
              <span className="review-item-value">{form.companyName || 'Not provided'}</span>
            </div>
            <div className="review-item">
              <span className="review-item-label">ABN:</span>
              <span className="review-item-value">{form.abn || 'Not provided'}</span>
            </div>
            <div className="review-item">
              <span className="review-item-label">Contact number:</span>
              <span className="review-item-value">{form.phone || 'Not provided'}</span>
            </div>
          </div>
        </Card>

        {/* Plan Details Card */}
        <Card className="review-card">
          <div className="review-card-header">
            <h3 className="review-card-title">Plan details</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Edit className="review-edit-icon" onClick={() => gotoStep?.(3)} />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p>{'Edit'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="review-card-content">
            <div className="review-item">
              <span className="review-item-label">Plan:</span>
              <span className="review-item-value">{form.plan || 'Free Plan'}</span>
            </div>
            <div className="review-item">
              <span className="review-item-label">Contact:</span>
              <span className="review-item-value">{form.contactEmail || form.email || 'Not provided'}</span>
            </div>
            {currentAmount > 0 && (
              <div className="review-item">
                <span className="review-item-label">Amount:</span>
                <span className="review-item-value">${currentAmount} AUD</span>
              </div>
            )}
          </div>
        </Card>

        {/* Payment Details Card */}
        <Card className="review-card">
          <div className="review-card-header">
            <h3 className="review-card-title">Payment</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Edit className="review-edit-icon" onClick={() => gotoStep?.(4)} />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p>{'Edit'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="review-card-content">
            <div className="review-item">
              <span className="review-item-label">Card ending:</span>
              <span className="review-item-value">
                {form.cardNumber
                  ? `**** **** **** ${form.cardNumber.slice(-4) || '****'}`
                  : '**** 4242'
                }
              </span>
            </div>
            <div className="review-item">
              <span className="review-item-label">Method:</span>
              <span className="review-item-value">Card</span>
            </div>
            {form.cardHolder && (
              <div className="review-item">
                <span className="review-item-label">Cardholder:</span>
                <span className="review-item-value">{form.cardHolder}</span>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Terms and Conditions */}
      {!form.tenantId && (
        <div className="review-terms">
          <div className="review-terms-content">
            <input
              type="checkbox"
              id="terms"
              className="review-terms-checkbox"
              checked={termsAccepted}
              onChange={(e) => handleTermsChange(e.target.checked)}
            />
            <label htmlFor="terms" className="review-terms-label">
              I agree to the{' '}
              <Link href="/terms" className="review-terms-link">
                Terms and Conditions
              </Link>
              {' '}and{' '}
              <Link href="/privacy" className="review-terms-link">
                Privacy Policy
              </Link>
            </label>
          </div>

          {/* Terms Validation Message - Positioned below checkbox */}
          {validationStates.terms && !validationStates.terms.isValid && (
            <div className="form-error-container">
              <X className="form-error-icon" />
              <span className="form-error-text">{validationStates.terms.message}</span>
            </div>
          )}
        </div>
      )}
      
      {
        !form.tenantId && (
          <div className="form-navigation">
            <div className="form-navigation-buttons">
              {onCancel ? (
                <FormButton
                  onClick={onCancel}
                  disabled={isSubmitting}
                  className='h-11 p-2 form-button-secondary'
                >
                  Cancel
                </FormButton>
              ) : (
                <FormButton
                  onClick={onBack}
                  disabled={isSubmitting}
                  className='h-11 p-2 form-button-secondary'
                >
                  Previous
                </FormButton>
              )}
              <FormButton
                onClick={handleSubmitWithValidation}
                disabled={isSubmitting || !termsAccepted}
                className={isSubmitting ? 'h-11 p-2 form-button-loading' : 'h-11 p-2 '}
              >
                {isSubmitting ? (
                  <div className="form-loading-content">
                    <svg className="form-loading-spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="form-loading-spinner-track" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="form-loading-spinner-fill" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating Account...
                  </div>
                ) : (
                  'Create Account'
                )}
              </FormButton>
            </div>
          </div>
        )
      }
      
    </div>
  );
}