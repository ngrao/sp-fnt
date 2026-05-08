
'use client';

import { CheckCircle2 } from 'lucide-react';
import React from 'react';
import Image from "next/image";
import { FormButton } from '@/shared/ui/form-components';
import Link from "next/link";
import {
  ValidationResult
} from '@/shared/lib/validation/validationMessages';

export default function CongratulationsDetails() {
  return (
    <div className="congratulations-container">
      {/* Success Icon */}
      <div className="congratulations-icon-container">
        <div className="congratulations-success-icon">
          <CheckCircle2 className="congratulations-check-icon" />
        </div>
      </div>

      {/* Main Message */}
      <div className="congratulations-message">
        <h2 className="congratulations-title">Congratulations!</h2>
        <p className="congratulations-subtitle">
          Your account has been successfully created. Welcome to SamePage!
        </p>
      </div>

      {/* Next Steps */}
      <div className="congratulations-next-steps">
        <p className="congratulations-info-text">
          You can now sign in to access all features of your selected plan.
        </p>

        <FormButton className="congratulations-signin-button">
          <Link href="/login" className="congratulations-signin-link">
            <span>Sign In to Get Started</span>
          </Link>
        </FormButton>
      </div>

      {/* Additional Info */}
      <div className="congratulations-footer">
        <p className="congratulations-support-text">
          If you have any questions, feel free to contact our support team.
        </p>
      </div>
    </div>
  );
}
