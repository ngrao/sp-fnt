'use client';

import { WizardStepper, steps } from './wizardSteps';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import { API_BASE_URL, API_ENDPOINTS } from '@/shared/lib/config/config';
import { Card, CardContent } from "@/shared/ui/card";
import ReviewDetails from './steps/AccountActivate';
import CongratulationsDetails from './steps/CongratulationsDetails';
import { useSearchParams } from 'next/navigation';


function ActivatePageContent() {
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId');
  const [submitError, setSubmitError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activated, setActivated] = useState(false);
  
  useEffect(() => {
    if(userId) {
        getUserDetails()
    }
  }, [userId])

  const getUserDetails = async () => {

    try {
      const submitData = {
        userId: userId
      };

      const userResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.users.getById}/${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData)
      });

      if (!userResponse.ok) {
        const errorData = await userResponse.json();
        const errorMessage = errorData.message || 'Failed to get account. Please check your information and try again.';
        setSubmitError(errorMessage);
        console.log('Account creation failed:', errorMessage);
        return;
      }
      const userData = await userResponse.json();
      if(userData.status == 'active') {
        setActivated(true)
      }
      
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

  const handleSubmit = async () => {
    setIsSubmitting(true);

    try {
      const submitData = {
        status: 'active'
      };

      const tenantResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.users.getById}/${userId}`, {
        method: 'PATCH',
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

      
      setIsSubmitting(false);
      setSubmitError('');
      
      // Move to congratulations step instead of redirecting
      setActivated(true);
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

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Centered content */}
      <div className="w-full max-w-4xl mx-auto">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-wide">
            Same<strong>Page</strong>
          </h1>
        </div>

        <div className="mb-5 w-full h-[2px] bg-gray-300"></div>

        <Card className="w-full shadow-none border-none">
          <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6">
            <div className="w-full mx-auto">
              {!activated ? (
                <ReviewDetails
                  handleSubmit={handleSubmit}
                  isSubmitting={isSubmitting}
                />
              ) : <CongratulationsDetails />}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ActivatePage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <ActivatePageContent />
        </Suspense>
    );
}