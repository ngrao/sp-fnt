
'use client';

import { CheckCircle2 } from 'lucide-react';
import React from 'react';
import Image from "next/image";
import { FormButton } from '@/shared/ui/form-components';
import Link from "next/link";
import {
  ValidationResult
} from '@/shared/lib/validation/validationMessages';

export default function AccountVerification() {
  return (
    <div className="congratulations-container">
      {/* Success Icon */}
      {/* Main Message */}
      <div className="congratulations-message">
        <h2 className="congratulations-title">Account Created!</h2>
        <p className="congratulations-subtitle">
          Please check your email to activate account!
        </p>
        <Link href="/login" className="congratulations-login-link text-sm text-blue-600 hover:text-blue-700 font-medium">
          Go to Login
        </Link>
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
