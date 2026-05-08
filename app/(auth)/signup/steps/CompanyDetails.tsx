'use client';

import { Mail, MessageSquare, X, CheckCircle, Phone, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Building, FileText, Landmark, Building2, MapPin, CreditCardIcon, CreditCard, Calendar, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SiVisa, SiMastercard, SiPaypal, SiGooglepay, SiApplepay, } from "react-icons/si";
import React, { useRef, useState } from 'react';
import Image from "next/image";
import { Card, CardContent } from "@/shared/ui/card";
import { FormInput, FormButton } from '@/shared/ui/form-components';
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import Link from "next/link"
import { z, ZodError } from "zod";
import {
  validateEmail,
  validatePhone,
  validateRequired,
  validateLength,
  VALIDATION_MESSAGES,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';
import { AbnLookup } from './AbnLookup';
import type { AbnResult } from './AbnLookup';

export default function CompanyDetails({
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
    companyName: null as ValidationResult | null,
    primaryContact: null as ValidationResult | null,
    phone: null as ValidationResult | null,
    abn: null as ValidationResult | null,
    contactEmail: null as ValidationResult | null,
    billingContact: null as ValidationResult | null
  });

  const validateField = (name: string, value: string): ValidationResult => {
    let validation: ValidationResult;

    switch (name) {
      case 'companyName':
        validation = validateRequired(value, 'Company name');
        if (validation.isValid) {
          validation = validateLength(value, 2, undefined, 'Company name');
        }
        break;
      case 'primaryContact':
        validation = validateRequired(value, 'Primary contact name');
        if (validation.isValid) {
          validation = validateLength(value, 2, undefined, 'Primary contact name');
        }
        break;
      case 'phone':
        validation = validatePhone(value);
        break;
      case 'abn':
        if (value) {
          const abnDigits = value.replace(/\s/g, '');
          validation = /^\d{11}$/.test(abnDigits)
            ? { isValid: true, message: '', type: 'success', cssClass: 'form-validation-success' }
            : { isValid: false, message: 'Please enter a valid 11-digit ABN', type: 'error', cssClass: 'form-validation-error' };
        } else {
          validation = { isValid: true, message: '', type: 'success', cssClass: 'form-validation-success' };
        }
        break;
      case 'contactEmail':
        validation = validateEmail(value);
        break;
      case 'billingContact':
        // Optional field - always valid
        validation = {
          isValid: true,
          message: value ? 'Valid contact name' : '',
          type: 'success',
          cssClass: 'form-validation-success'
        };
        break;
      default:
        validation = {
          isValid: true,
          message: '',
          type: 'success',
          cssClass: 'form-validation-success'
        };
    }

    return validation;
  };
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validate all required fields using global validation
    // const companyNameValidation = validateField('companyName', form.companyName || '');
    const primaryContactValidation = validateField('primaryContact', form.primaryContact || '');
    const phoneValidation = validateField('phone', form.phone || '');
    // const abnValidation = validateField('abn', form.abn || '');
    const contactEmailValidation = validateField('contactEmail', form.contactEmail || '');

    // Update validation states
    setValidationStates({
      companyName: null, // companyName: companyNameValidation,
      primaryContact: primaryContactValidation,
      phone: phoneValidation,
      abn: null, // abn: abnValidation,
      contactEmail: contactEmailValidation,
      billingContact: validateField('billingContact', form.billingContact || '')
    });

    // Only add errors if validation failed
    // if (!companyNameValidation.isValid) newErrors.companyName = companyNameValidation.message;
    if (!primaryContactValidation.isValid) newErrors.primaryContact = primaryContactValidation.message;
    if (!phoneValidation.isValid) newErrors.phone = phoneValidation.message;
    // if (!abnValidation.isValid) newErrors.abn = abnValidation.message;
    if (!contactEmailValidation.isValid) newErrors.contactEmail = contactEmailValidation.message;

    // Update validation errors state
    setValidationErrors(newErrors);

    console.log('Form validation errors:', newErrors);

    // Check if there are any errors
    const hasErrors = Object.values(newErrors).some(error => error !== '');
    console.log('Has validation errors:', hasErrors);

    return !hasErrors;
  };

  const handleBack = () => {
    // Save current form data before going back
    console.log('Saving form data before going back');
    const currentData = {
      companyName: form.companyName,
      primaryContact: form.primaryContact,
      phone: form.phone,
      abn: form.abn,
      contactEmail: form.contactEmail,
      billingContact: form.billingContact
    };
    // You might want to store this data in the parent component
    onBack();
  };

  // Check if form is ready for submission
  const isFormValid = () => {
    const requiredFields = [
      // form.companyName?.trim(),
      form.primaryContact?.trim(),
      form.phone?.trim(),
      // form.abn?.trim(),
      form.contactEmail?.trim()
    ];

    const allFieldsFilled = requiredFields.every(field => field && field.length > 0);
    const hasNoErrors = Object.values(validationErrors).every(error => error === '');

    return allFieldsFilled && hasNoErrors;
  };

  const handleNext = () => {
    console.log('Attempting to navigate to next step...');
    const isValid = validateForm();
    console.log('Form validation result:', isValid);
    if (isValid) {
      console.log('Form is valid, calling onNext()');
      onNext();
    }
  };

  return (
    <div>
      <div className="form-grid-two-columns">
        <div className="form-column">
          <div className="space-y-1">
            <AbnLookup
              label="Company Name"
              value={form.companyName || ''}
              onChange={(v: string) => {
                setForm({ ...form, companyName: v });
                const validation = validateField('companyName', v);
                setValidationStates(prev => ({ ...prev, companyName: validation }));
                setValidationErrors(prev => ({
                  ...prev,
                  companyName: validation.isValid ? '' : validation.message
                }));
              }}
              onSelect={(r: AbnResult) => {
                setForm({ ...form, companyName: r.Name, abn: r.Abn });
                // Clear validation errors for both fields
                const companyValidation = validateField('companyName', r.Name);
                const abnValidation = validateField('abn', r.Abn);
                setValidationStates(prev => ({
                  ...prev,
                  companyName: companyValidation,
                  abn: abnValidation
                }));
                setValidationErrors(prev => ({
                  ...prev,
                  companyName: companyValidation.isValid ? '' : companyValidation.message,
                  abn: abnValidation.isValid ? '' : abnValidation.message
                }));
              }}
              disabled={form.tenantId}
            />
            {validationErrors.companyName && (
              <p className="text-sm text-red-500">{validationErrors.companyName}</p>
            )}
          </div>

          <FormInput
            label="Primary Contact Name"
            name="primaryContact"
            placeholder="Primary Contact Name"
            value={form.primaryContact}
            onChange={(e) => {
              setForm({ ...form, primaryContact: e.target.value });
              const validation = validateField('primaryContact', e.target.value);
              setValidationStates(prev => ({ ...prev, primaryContact: validation }));
              setValidationErrors(prev => ({
                ...prev,
                primaryContact: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.primaryContact}
            required
            leftIcon={<User className="form-icon" />}
          />

          <FormInput
            label="Contact Number"
            name="phone"
            placeholder="Contact Number"
            value={form.phone}
            onChange={(e) => {
              setForm({ ...form, phone: e.target.value });
              const validation = validateField('phone', e.target.value);
              setValidationStates(prev => ({ ...prev, phone: validation }));
              setValidationErrors(prev => ({
                ...prev,
                phone: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.phone}
            required
            leftIcon={<Phone className="form-icon" />}
          />
        </div>

        <div className="space-y-4">
          <FormInput
            label="ABN"
            name="abn"
            placeholder="ABN"
            value={form.abn}
            onChange={(e) => {
              setForm({ ...form, abn: e.target.value });
              const validation = validateField('abn', e.target.value);
              setValidationStates(prev => ({ ...prev, abn: validation }));
              setValidationErrors(prev => ({
                ...prev,
                abn: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.abn}
            // required
            leftIcon={<FileText className="form-icon" />}
            disabled={true}
          />

          <FormInput
            label="Email Address"
            name="contactEmail"
            placeholder="Email Address"
            value={form.contactEmail}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, contactEmail: e.target.value });
              const validation = validateField('contactEmail', e.target.value);
              setValidationStates(prev => ({ ...prev, contactEmail: validation }));
              setValidationErrors(prev => ({
                ...prev,
                contactEmail: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.contactEmail}
            required
            leftIcon={<Mail className="form-icon" />}
          />

          <FormInput
            label="Billing Contact"
            name="billingContact"
            placeholder="Billing Contact (Optional)"
            value={form.billingContact}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, billingContact: e.target.value });
              const validation = validateField('billingContact', e.target.value);
              setValidationStates(prev => ({ ...prev, billingContact: validation }));
            }}
            leftIcon={<User className="form-icon" />}
          />
        </div>
      </div>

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
            disabled={!isFormValid()}
            className="form-button-primary h-11 p-2"
          >
            Save & Continue
          </FormButton>
        </div>
      </div>
    </div>
  );
}