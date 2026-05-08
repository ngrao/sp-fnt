'use client';

import { Mail, MessageSquare, X, CheckCircle, Phone, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Building, FileText, Landmark, Building2, MapPin, CreditCardIcon, CreditCard, Calendar, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SiVisa, SiMastercard, SiPaypal, SiGooglepay, SiApplepay, } from "react-icons/si";
import React, { useRef, useState, useEffect } from 'react';
import Image from "next/image";
import { Card, CardContent } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import Link from "next/link"
import { z, ZodError } from "zod";
import { toast } from 'react-hot-toast';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

export default function PaymentDetails({
  onNext,
  onBack,
  form,
  setForm,
  errors
}: {
  onNext: () => void;
  onBack: () => void;
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  errors: Record<string, string>;
}) {
  return (
    <Elements stripe={stripePromise}>
      <PaymentDetailsForm
        onNext={onNext}
        onBack={onBack}
        form={form}
        setForm={setForm}
        errors={errors}
      />
    </Elements>
  );
}

function PaymentDetailsForm({
  onNext,
  onBack,
  form,
  setForm,
  errors
}: {
  onNext: () => void;
  onBack: () => void;
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  errors: Record<string, string>;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Get plan pricing
  const planPricing = {
    free: 0,
    basic: 20,
    standard: 20,
    pro: 50,
    enterprise: 0
  };

  const currentAmount = planPricing[form.plan as keyof typeof planPricing] || 0;

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validate personal details
    if (!form.address?.trim()) {
      newErrors.address = 'Address is required';
    }
    if (!form.state?.trim()) {
      newErrors.state = 'State is required';
    }
    if (!form.city?.trim()) {
      newErrors.city = 'City is required';
    }
    if (!form.postalCode?.trim()) {
      newErrors.postalCode = 'Postal code is required';
    }
    if (!form.cardHolder?.trim()) {
      newErrors.cardHolder = 'Cardholder name is required';
    }

    setValidationErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePayment = async () => {
    if (!stripe || !elements) {
      toast.error('Stripe has not loaded yet. Please try again.');
      return;
    }

    if (!validateForm()) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (currentAmount === 0) {
      toast.success('Selected plan does not require payment.');
      onNext();
      return;
    }

    setProcessing(true);

    try {
      // 1. Create customer
      const customerRes = await fetch('http://localhost:4000/payments/create-customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          name: form.cardHolder
        })
      });

      const customerData = await customerRes.json();
      if (!customerRes.ok) {
        throw new Error(customerData.error || 'Failed to create customer');
      }

      // 2. Create payment intent
      const intentRes = await fetch('http://localhost:4000/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: currentAmount,
          currency: 'AUD',
          email: form.email
        })
      });

      const intentData = await intentRes.json();
      if (!intentRes.ok) {
        throw new Error(intentData.error || 'Failed to create payment intent');
      }

      // 3. Confirm payment with Stripe
      const cardElement = elements.getElement(CardNumberElement);
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      const { error, paymentIntent } = await stripe.confirmCardPayment(
        intentData.client_secret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: form.cardHolder,
              email: form.email,
              address: {
                line1: form.address,
                city: form.city,
                state: form.state,
                postal_code: form.postalCode,
                country: 'AU',
              },
            },
          },
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      if (paymentIntent?.status === 'succeeded') {
        toast.success('Payment successful!');
        onNext();
      } else {
        throw new Error('Payment was not completed');
      }

    } catch (err: any) {
      console.error('Payment error:', err);
      toast.error(err?.message || 'Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleBack = () => {
    onBack();
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
        backgroundColor: '#fff',
        padding: '12px',
      },
      invalid: {
        color: '#9e2146',
      },
    },
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Personal Details</h2>

          <div className="relative">
            <MapPin className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-500" />
            <Input
              className="pl-14 py-5 text-base h-12.5"
              name="address"
              placeholder="Address"
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            {validationErrors.address && (
              <p className="text-red-500 text-sm mt-1">{validationErrors.address}</p>
            )}
          </div>

          <div className="relative">
            <Landmark className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-500" />
            <Input
              className="pl-14 py-5 text-base h-12.5"
              name="state"
              placeholder="State"
              value={form.state || ''}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
            {validationErrors.state && (
              <p className="text-red-500 text-sm mt-1">{validationErrors.state}</p>
            )}
          </div>

          <div className="relative">
            <Building2 className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-500" />
            <Input
              className="pl-14 py-5 text-base h-12.5"
              name="city"
              placeholder="City"
              value={form.city || ''}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            {validationErrors.city && (
              <p className="text-red-500 text-sm mt-1">{validationErrors.city}</p>
            )}
          </div>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-500" />
            <Input
              className="pl-14 py-5 text-base h-12.5"
              name="postalCode"
              placeholder="Postal Code"
              value={form.postalCode || ''}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            />
            {validationErrors.postalCode && (
              <p className="text-red-500 text-sm mt-1">{validationErrors.postalCode}</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Card Details</h2>

          <div className="flex items-center space-x-4 text-gray-700 mb-4">
            <SiVisa className="w-18 h-12" />
            <SiMastercard className="w-18 h-12" />
            <SiPaypal className="w-18 h-12" />
            <SiApplepay className="w-18 h-12" />
            <SiGooglepay className="w-18 h-12" />
          </div>

          <div className="relative">
            <User className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-500" />
            <Input
              className="pl-14 py-5 text-base h-12.5"
              name="cardHolder"
              placeholder="Cardholder's Name"
              value={form.cardHolder || ''}
              onChange={(e) => setForm({ ...form, cardHolder: e.target.value })}
            />
            {validationErrors.cardHolder && (
              <p className="text-red-500 text-sm mt-1">{validationErrors.cardHolder}</p>
            )}
          </div>

          <div className="relative">
            <CreditCard className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-500 z-10" />
            <div className="pl-14 py-3 pr-4 border rounded-lg h-12.5 flex items-center">
              <CardNumberElement options={cardElementOptions} className="flex-1" />
            </div>
          </div>

          <div className="flex space-x-4">
            <div className="relative w-1/2">
              <Calendar className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500 z-10" />
              <div className="pl-14 py-3 pr-4 border rounded-lg h-12.5 flex items-center">
                <CardExpiryElement options={cardElementOptions} className="flex-1" />
              </div>
            </div>
            <div className="relative w-1/2">
              <ShieldCheck className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500 z-10" />
              <div className="pl-14 py-3 pr-4 border rounded-lg h-12.5 flex items-center">
                <CardCvcElement options={cardElementOptions} className="flex-1" />
              </div>
            </div>
          </div>

          {currentAmount > 0 && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700">
                <strong>Total: ${currentAmount} AUD</strong> for {form.plan} plan
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Section */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-6 sm:relative sm:border-t-0 sm:p-0 sm:mt-6">
        <div className="flex justify-between gap-4">
          <Button
            onClick={handleBack}
            className="w-1/4 mt-2 h-11 bg-[#E5E7EB] hover:bg-[#D1D5DB] text-black rounded-md"
            disabled={processing}
          >
            Previous
          </Button>
          <div className="flex gap-3">
            <Button
              onClick={handlePayment}
              disabled={!stripe || processing || !form.email}
              className="w-44 mt-2 h-11 primary-bg primary-bg-hover text-white"
            >
              {processing ? 'Processing...' :
                currentAmount > 0 ? `Pay $${currentAmount} AUD` : 'Continue'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}