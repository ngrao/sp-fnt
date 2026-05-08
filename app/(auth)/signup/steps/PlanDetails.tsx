'use client';

import { WizardStepper, steps } from '../wizardSteps';
import { Mail, MessageSquare, X, CheckCircle, Phone, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Building, FileText, Landmark, Building2, MapPin, CreditCardIcon, CreditCard, Calendar, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SiVisa, SiMastercard, SiPaypal, SiGooglepay, SiApplepay, } from "react-icons/si";
import React, { useRef, useState } from 'react';
// import { API_BASE_URL, API_ENDPOINTS } from '../../../../lib/config';
import Image from "next/image";
import { Card, CardContent } from "@/shared/ui/card";
import { FormButton } from '@/shared/ui/form-components';
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import Link from "next/link"
// import { userDetailsSchema, companyDetailsSchema, planDetailsSchema, paymentDetailsSchema, signupSchema } from "../../../../lib/validation/signupValidationSchemas";
import { z, ZodError } from "zod";
import {
  validateRequired,
  VALIDATION_MESSAGES,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';

export default function PlanDetails({
  onNext,
  onBack,
  onCancel,
  form,
  setForm,
  errors
}: {
  onNext: () => void;
  onBack: () => void;
  onCancel?: () => void;
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  errors: Record<string, string>;
}) {
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [validationStates, setValidationStates] = useState({
    plan: null as ValidationResult | null
  });

  const validateField = (name: string, value: string): ValidationResult => {
    switch (name) {
      case 'plan':
        return validateRequired(value, 'Plan selection');
      default:
        return {
          isValid: true,
          message: '',
          type: 'success',
          cssClass: 'form-validation-success'
        };
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validate plan selection using global validation
    const planValidation = validateField('plan', form.plan || '');
    setValidationStates({ plan: planValidation });

    if (!planValidation.isValid) {
      newErrors.plan = planValidation.message;
    }

    // Update validation errors state
    setValidationErrors(newErrors);

    console.log('Plan validation errors:', newErrors);

    // Check if there are any errors
    const hasErrors = Object.values(newErrors).some(error => error !== '');
    console.log('Has plan validation errors:', hasErrors);

    return !hasErrors;
  };

  const handleNext = () => {
    console.log('Attempting to navigate to next step from PlanDetails...');
    const isValid = validateForm();
    console.log('Plan form validation result:', isValid);

    if (!isValid) {
      return;
    }

    console.log('Plan details form is valid, proceeding to next step');
    onNext();
  };

  const handleBack = () => {
    // Save current form data before going back
    console.log('Saving plan details form data before going back');
    onBack();
  };
  const plans = [
    {
      id: "small",
      name: "Small",
      price: "29 AUD / month",
      features: [
        "30 Day Free Trial",
        "Unlimited Users",
        "Client Portal",
        "Calendar (50 jobs)",
      ],
    },
    {
      id: "medium",
      name: "Medium",
      price: "49 AUD / month",
      features: [
        "30 Day Free Trial",
        "Unlimited Users",
        "Client Portal",
        "Calendar (100 jobs)",
      ],
      popular: true,
    },
    {
      id: "large",
      name: "Large",
      price: "79 AUD / month",
      features: [
        "30 Day Free Trial",
        "Unlimited Users",
        "Client Portal",
        "Calendar (200 jobs)",
      ],
    },
    {
      id: "xlarge",
      name: "Extra Large",
      price: "129 AUD / month",
      features: [
        "30 Day Free Trial",
        "Unlimited Users",
        "Client Portal",
        "Calendar (500 jobs)",
      ],
    },
  ];

  const selectedPlan = form.plan || "medium";

  const [billingType, setBillingType] = useState<"monthly" | "yearly">("monthly");

  const calculateYearlyPrice = (monthlyPriceStr: string) => {
    const priceMatch = monthlyPriceStr.match(/(\d+)\s*([A-Za-z]+)/);
    if (!priceMatch) return monthlyPriceStr;
    const [, priceNumStr, currency] = priceMatch;
    const monthlyPrice = parseFloat(priceNumStr);
    const yearlyPrice = monthlyPrice * 12 * 0.9;
    return `${yearlyPrice.toFixed(0)} ${currency} / year`;
  };

  return (
    <div className="plan-container">
      <div className="plan-billing-toggle">
        <div className="plan-billing-buttons">
          <button
            onClick={() => setBillingType("monthly")}
            className={`plan-billing-button ${billingType === "monthly"
                ? "plan-billing-button-active"
                : "plan-billing-button-inactive"
              }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingType("yearly")}
            className={`plan-billing-button ${billingType === "yearly"
                ? "plan-billing-button-active"
                : "plan-billing-button-inactive"
              }`}
          >
            Yearly <span className="plan-discount-text">(10% off)</span>
          </button>
        </div>
      </div>
      <div className="plan-grid">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;

          return (
            <div
              key={plan.id}
              onClick={() => {
                setForm({ ...form, plan: plan.id });
                const validation = validateField('plan', plan.id);
                setValidationStates({ plan: validation });
                setValidationErrors({});
              }}
              className={`plan-card ${isSelected ? "plan-card-selected" : "plan-card-default"
                }`}
            >
              {plan.popular && (
                <div className="plan-popular-badge">
                  Most Popular
                </div>
              )}

              {isSelected && (
                <div className="plan-selected-icon">
                  <CheckCircle className="plan-check-icon" size={20} />
                </div>
              )}

              <div>
                <div className="plan-price">
                  {billingType === "monthly"
                    ? plan.price
                    : calculateYearlyPrice(plan.price)}
                </div>
                <div className="plan-name">
                  {plan.name}
                </div>

                <ul className="plan-features">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="plan-feature">
                      <CheckCircle size={16} className="plan-feature-icon" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="plan-button-container">
                <FormButton
                  variant={isSelected ? "secondary" : "secondary"}
                  className={`w-full h-8 text-sm flex items-center justify-center ${isSelected ? 'bg-blue-600 hover:bg-blue-700 border-blue-600 !text-white' : 'form-button-secondary'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setForm({ ...form, plan: plan.id });
                    const validation = validateField('plan', plan.id);
                    setValidationStates({ plan: validation });
                    setValidationErrors({});
                  }}
                >
                  {isSelected ? (
                    <>
                      <CheckCircle size={16} className="mr-1" />
                      Selected
                    </>
                  ) : (
                    'Start Trial'
                  )}
                </FormButton>
              </div>
            </div>
          );
        })}
      </div>

      {validationStates.plan && !validationStates.plan.isValid && (
        <div className="form-error-container">
          <X className="form-error-icon" />
          <span className="form-error-text">{validationStates.plan.message}</span>
        </div>
      )}

      {/* Navigation Section */}
      <div className="form-navigation">
        <div className="form-navigation-buttons">
          {!form.tenantId && onCancel ? (
            <FormButton
              onClick={onCancel}
              className='h-11 p-2 form-button-secondary'
            >
              Cancel
            </FormButton>
          ) : (
            <FormButton
              onClick={handleBack}
              className='h-11 p-2 form-button-secondary'
            >
              Previous
            </FormButton>
          )}
          <FormButton
            onClick={handleNext}
            disabled={!validationStates.plan?.isValid}
            className='h-11 p-2'
          >
            Save & Continue
          </FormButton>
        </div>
      </div>
    </div>
  );
}