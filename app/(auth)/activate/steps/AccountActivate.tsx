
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

export default function AccountActivate({
  handleSubmit,
  isSubmitting
}: {
  handleSubmit: () => void;
  isSubmitting: boolean;
}) {
  

  const handleSubmitWithValidation = () => {
    handleSubmit();
  };
  return (
    <div className="review-container">
      <div className="review-header">
        <h2 className="review-title">Activate your account</h2>
      </div>

      {/* Navigation Section */}
      <div className="form-navigation w-full">
        <div className="flex justify-center">
          <FormButton
            onClick={handleSubmitWithValidation}
            disabled={isSubmitting}
            className={isSubmitting ? 'h-11 p-2 form-button-loading' : 'h-11 p-2 '}
          >
            {isSubmitting ? (
              <div className="form-loading-content">
                <svg className="form-loading-spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="form-loading-spinner-track" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="form-loading-spinner-fill" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Activating ...
              </div>
            ) : (
              'Activate'
            )}
          </FormButton>
        </div>
      </div>
    </div>
  );
}