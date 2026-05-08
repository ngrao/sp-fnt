'use client';

import { Mail, Phone, User, Building, FileText } from 'lucide-react';
import React, { useState } from 'react';
import { FormInput, FormButton } from '@/shared/ui/form-components';
import {
  validateEmail,
  validatePhone,
  validateRequired,
  validateLength,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';

export default function CompanyDetails({
  onNext,
  onBack,
  form,
  setForm,
}: {
  onNext: () => void;
  onBack: () => void;
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  errors?: Record<string, string>;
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
        validation = {
          isValid: true,
          message: '',
          type: 'success',
          cssClass: 'form-validation-success'
        };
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

    const companyNameValidation = validateField('companyName', form.companyName || '');
    const primaryContactValidation = validateField('primaryContact', form.primaryContact || '');
    const phoneValidation = validateField('phone', form.phone || '');
    const abnValidation = validateField('abn', form.abn || '');
    const contactEmailValidation = validateField('contactEmail', form.contactEmail || '');

    setValidationStates({
      companyName: companyNameValidation,
      primaryContact: primaryContactValidation,
      phone: phoneValidation,
      abn: abnValidation,
      contactEmail: contactEmailValidation,
      billingContact: validateField('billingContact', form.billingContact || '')
    });

    // Only add errors if validation failed
    if (!primaryContactValidation.isValid) newErrors.primaryContact = primaryContactValidation.message;
    if (!phoneValidation.isValid) newErrors.phone = phoneValidation.message;
    if (!abnValidation.isValid) newErrors.abn = abnValidation.message; // format check only when filled
    if (!contactEmailValidation.isValid) newErrors.contactEmail = contactEmailValidation.message;

    setValidationErrors(newErrors);

    const hasErrors = Object.values(newErrors).some(error => error !== '');
    return !hasErrors;
  };

  const handleBack = () => {
    onBack();
  };

  // Check if form is ready for submission
  const isFormValid = () => {
    const requiredFields = [
      form.primaryContact?.trim(),
      form.phone?.trim(),
      form.contactEmail?.trim()
    ];

    const allFieldsFilled = requiredFields.every(field => field && field.length > 0);
    const hasNoErrors = Object.values(validationErrors).every(error => error === '');

    return allFieldsFilled && hasNoErrors;
  };

  const handleNext = () => {
    if (validateForm()) onNext();
  };

  return (
    <div>
      <div className="form-grid-two-columns">
        <div className="form-column">
          <FormInput
            label="Company Name"
            name="companyName"
            placeholder="Company Name"
            value={form.companyName}
            onChange={(e) => {
              setForm({ ...form, companyName: e.target.value });
              const validation = validateField('companyName', e.target.value);
              setValidationStates(prev => ({ ...prev, companyName: validation }));
              setValidationErrors(prev => ({
                ...prev,
                companyName: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.companyName}
            leftIcon={<Building className="form-icon" />}
          />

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
            leftIcon={<FileText className="form-icon" />}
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
          <FormButton
            onClick={handleBack}

            className='h-11 p-2 form-button-secondary'
          >
            Previous
          </FormButton>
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