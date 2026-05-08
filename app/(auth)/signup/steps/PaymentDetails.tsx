'use client';

import { Mail, MessageSquare, X, CheckCircle, Phone, User, Lock, HelpCircle, EyeOff, Eye, RefreshCcw, Building, FileText, Landmark, Building2, MapPin, CreditCardIcon, CreditCard, Calendar, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SiVisa, SiMastercard, SiPaypal, SiGooglepay, SiApplepay, } from "react-icons/si";
import React, { useRef, useState, useEffect } from 'react';
import Image from "next/image";
import { Card, CardContent } from "@/shared/ui/card";
import { FormInput, FormButton } from '@/shared/ui/form-components';
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Label } from "@/shared/ui/label";
import Link from "next/link"
import { z, ZodError } from "zod";
import { toast } from 'react-hot-toast';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { buildApiUrl, API_ENDPOINTS, getApiEndpoint } from '@/shared/lib/config/config';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import {
  validateRequired,
  validateLength,
  VALIDATION_MESSAGES,
  ValidationResult
} from '@/shared/lib/validation/validationMessages';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

export default function PaymentDetails({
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
  return (
    <Elements stripe={stripePromise}>
      <PaymentDetailsForm
        onNext={onNext}
        onBack={onBack}
        onCancel={onCancel}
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
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [customerCreated, setCustomerCreated] = useState(false);
  const [promoValidating, setPromoValidating] = useState(false);
  const [promoApplied, setPromoApplied] = useState<{ promoType: string; value: string } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [validationStates, setValidationStates] = useState({
    address: null as ValidationResult | null,
    state: null as ValidationResult | null,
    city: null as ValidationResult | null,
    postalCode: null as ValidationResult | null,
    cardHolder: null as ValidationResult | null
  });

  // Create Stripe customer when component loads (if not already created)
  useEffect(() => {
    const createCustomerOnMount = async () => {
      if (!form.stripeCustomerId && !customerCreated && form.email) {
        console.log('🔄 Creating Stripe customer on component mount...');
        try {
          const customerRes = await fetch(getApiEndpoint('payments', 'createCustomer'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: form.email,
              name: form.cardHolder || form.userName || 'Customer'
            })
          });

          if (customerRes.ok) {
            const customerData = await customerRes.json();
            const customerId = customerData.customer?.id || customerData.id || customerData.stripeCustomerId;

            if (customerId) {
              console.log('✅ Customer created on mount:', customerId);

              setForm((prev: any) => ({
                ...prev,
                stripeCustomerId: customerId,
                stripeSubId: null
              }));

              setCustomerCreated(true);
              console.log('💾 Customer ID stored in form:', customerId);
            }
          } else {
            console.warn('⚠️ Could not create customer on mount:', await customerRes.text());
          }
        } catch (error) {
          console.warn('⚠️ Error creating customer on mount:', error);
        }
      }
    };

    createCustomerOnMount();
  }, [form.email, form.stripeCustomerId, customerCreated, setForm]);

  // Get plan pricing and Stripe price IDs
  const planPricing = {
    free: 0,
    basic: 20,
    standard: 20,
    pro: 50,
    enterprise: 0,
    small: 29,
    medium: 49,
    large: 79,
    xlarge: 129  // Added missing xlarge plan
  };

  // Map plan names to Stripe price IDs (replace with your actual Stripe price IDs)
  const stripePriceIds = {
    free: null,
    basic: 'price_basic_monthly',        // Replace with actual Price ID from Stripe Dashboard
    standard: 'price_standard_monthly',  // Replace with actual Price ID from Stripe Dashboard
    pro: 'price_pro_monthly',           // Replace with actual Price ID from Stripe Dashboard
    enterprise: 'price_enterprise_monthly', // Replace with actual Price ID from Stripe Dashboard
    small: 'price_small_monthly',        // Replace with actual Price ID from Stripe Dashboard
    medium: 'price_medium_monthly',      // Replace with actual Price ID from Stripe Dashboard
    large: 'price_large_monthly',        // Replace with actual Price ID from Stripe Dashboard
    xlarge: 'price_xlarge_monthly'       // Added missing xlarge plan
  };

  const baseAmount = planPricing[form.plan as keyof typeof planPricing] || 0;
  const stripePriceId = stripePriceIds[form.plan as keyof typeof stripePriceIds];

  // Calculate discounted amount
  let discount = 0;
  if (promoApplied && baseAmount > 0) {
    if (promoApplied.promoType === 'percentage') {
      discount = Math.round(baseAmount * parseFloat(promoApplied.value) / 100);
    } else {
      discount = Math.min(parseFloat(promoApplied.value), baseAmount);
    }
  }
  const currentAmount = Math.max(0, baseAmount - discount);

  const handleApplyPromocode = async () => {
    const code = (form.promocode || '').trim();
    if (!code) {
      setPromoError('Please enter a promocode');
      return;
    }

    setPromoValidating(true);
    setPromoError('');
    setPromoApplied(null);

    try {
      const res = await fetch(buildApiUrl(API_ENDPOINTS.tenants.validatePromocode), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promocode: code }),
      });

      const data = await res.json();

      if (!res.ok) {
        setPromoError(data.message || 'Invalid promocode');
        return;
      }

      setPromoApplied({ promoType: data.promoType, value: data.value });
      toast.success('Promocode applied successfully!');
    } catch {
      setPromoError('Failed to validate promocode');
    } finally {
      setPromoValidating(false);
    }
  };

  const handleRemovePromocode = () => {
    setPromoApplied(null);
    setPromoError('');
    setForm((prev: any) => ({ ...prev, promocode: '' }));
  };

  // Debug logging
  console.log('💳 Plan configuration:', {
    plan: form.plan,
    currentAmount,
    stripePriceId,
    hasValidPriceId: !!stripePriceId
  });

  const validateField = (name: string, value: string): ValidationResult => {
    let validation: ValidationResult;

    switch (name) {
      case 'address':
        validation = validateRequired(value, 'Address');
        if (validation.isValid) {
          validation = validateLength(value, 5, undefined, 'Address');
        }
        break;
      case 'state':
        validation = validateRequired(value, 'State');
        if (validation.isValid) {
          validation = validateLength(value, 2, undefined, 'State');
        }
        break;
      case 'city':
        validation = validateRequired(value, 'City');
        if (validation.isValid) {
          validation = validateLength(value, 2, undefined, 'City');
        }
        break;
      case 'postalCode':
        validation = validateRequired(value, 'Postal code');
        if (validation.isValid) {
          // Australian postal code validation (4 digits)
          if (!/^\d{4}$/.test(value)) {
            validation = {
              isValid: false,
              message: 'Please enter a valid 4-digit postal code',
              type: 'error',
              cssClass: 'form-validation-error'
            };
          }
        }
        break;
      case 'cardHolder':
        validation = validateRequired(value, 'Cardholder name');
        if (validation.isValid) {
          validation = validateLength(value, 3, undefined, 'Cardholder name');
        }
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

  const isEditMode = !!form.tenantId;

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validate address fields
    const addressValidation = validateField('address', form.address || '');
    const stateValidation = validateField('state', form.state || '');
    const cityValidation = validateField('city', form.city || '');
    const postalCodeValidation = validateField('postalCode', form.postalCode || '');

    // Skip card validation in edit mode
    const cardHolderValidation = isEditMode
      ? { isValid: true, message: '', type: 'success' as const, cssClass: 'form-validation-success' }
      : validateField('cardHolder', form.cardHolder || '');

    // Update validation states
    setValidationStates({
      address: addressValidation,
      state: stateValidation,
      city: cityValidation,
      postalCode: postalCodeValidation,
      cardHolder: cardHolderValidation
    });

    // Only add errors if validation failed
    if (!addressValidation.isValid) newErrors.address = addressValidation.message;
    if (!stateValidation.isValid) newErrors.state = stateValidation.message;
    if (!cityValidation.isValid) newErrors.city = cityValidation.message;
    if (!postalCodeValidation.isValid) newErrors.postalCode = postalCodeValidation.message;
    if (!cardHolderValidation.isValid) newErrors.cardHolder = cardHolderValidation.message;

    setValidationErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePayment = async () => {
    console.log('🚀 Starting payment process...');
    console.log('Form data:', { email: form.email, plan: form.plan, amount: currentAmount });

    // In edit mode, only validate address fields and proceed
    if (isEditMode) {
      if (!validateForm()) {
        toast.error('Please fill in all required fields');
        return;
      }
      onNext();
      return;
    }

    if (!stripe || !elements) {
      toast.error('Stripe has not loaded yet. Please try again.');
      console.error('❌ Stripe not loaded');
      return;
    }

    if (!validateForm()) {
      toast.error('Please fill in all required fields');
      console.error('❌ Form validation failed');
      return;
    }

    setProcessing(true);

    try {
      let customerData: any;
      let subscriptionData: any = null;
      let intentData: any;

      // Use existing customer ID if already created, otherwise create new one
      if (form.stripeCustomerId) {
        console.log('✅ Using existing customer ID:', form.stripeCustomerId);
        customerData = {
          customer: { id: form.stripeCustomerId },
          id: form.stripeCustomerId,
          stripeCustomerId: form.stripeCustomerId
        };
      }

      if (currentAmount > 0) {
        // For ALL paid plans, ensure we have a customer first
        if (!customerData) {
          console.log('📞 Creating customer for paid plan...');
          const customerRes = await fetch(getApiEndpoint('payments', 'createCustomer'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: form.email,
              name: form.cardHolder || form.userName || 'Customer'
            })
          });

          customerData = await customerRes.json();
          console.log('Customer API response:', customerRes.status, customerData);

          if (!customerRes.ok) {
            throw new Error(customerData.error || customerData.message || 'Failed to create customer');
          }

          const customerId = customerData.customer?.id || customerData.id || customerData.stripeCustomerId;

          // Store customer ID immediately
          setForm((prev: any) => ({
            ...prev,
            stripeCustomerId: customerId
          }));

          console.log('✅ Customer created and stored:', customerId);
        }

        // For now, skip subscription creation since we're using placeholder price IDs
        // Just create a payment intent for one-time payment
        console.log('💳 Creating one-time payment intent...');
        const intentRes = await fetch(getApiEndpoint('payments', 'createIntent'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: currentAmount * 100, // Convert to cents
            currency: 'AUD',
            email: form.email,
            customerId: customerData.customer?.id || customerData.id || customerData.stripeCustomerId
          })
        });

        intentData = await intentRes.json();
        console.log('Payment Intent API response:', intentRes.status, intentData);

        if (!intentRes.ok) {
          throw new Error(intentData.error || 'Failed to create payment intent');
        }
      } else {
        // For free plans, create customer only
        console.log('📞 Creating customer for free plan...');
        const customerRes = await fetch(getApiEndpoint('payments', 'createCustomer'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: form.email,
            name: form.cardHolder || form.userName || 'Customer'
          })
        });

        customerData = await customerRes.json();
        console.log('Customer API response:', customerRes.status, customerData);

        if (!customerRes.ok) {
          throw new Error(customerData.error || customerData.message || 'Failed to create customer');
        }
        console.log('✅ Customer created for free plan:', customerData);
      }

      // Skip payment confirmation for free plans
      if (currentAmount === 0) {
        console.log('✅ Free plan, skipping payment confirmation');

        // Store customer ID for free plan
        setForm((prev: any) => ({
          ...prev,
          stripeCustomerId: customerData.customer?.id || customerData.id,
          stripeSubId: null,
          paymentStatus: 'free_plan',
          paidAmount: 0,
          subscriptionStatus: 'active'
        }));

        console.log('💾 Stored customer data for free plan:', {
          customerId: customerData.customer?.id || customerData.id,
          formUpdated: true
        });
        toast.success('Account setup complete!');
        onNext();
        return;
      }

      console.log('🔐 Step 3: Confirming payment with Stripe...');
      // 3. Confirm payment with Stripe
      const cardElement = elements.getElement(CardNumberElement);
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      if (!intentData?.client_secret) {
        throw new Error('Payment confirmation failed: No client secret provided');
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

      console.log('Stripe confirmation result:', { error, paymentIntent });

      if (error) {
        console.error('❌ Stripe error:', error);
        throw new Error(error.message);
      }

      if (paymentIntent?.status === 'succeeded') {
        console.log('✅ Payment succeeded!', paymentIntent);

        // Store Stripe customer ID, subscription ID, and payment details in form
        setForm((prev: any) => ({
          ...prev,
          stripeCustomerId: customerData.customer?.id || customerData.id,
          stripeSubId: subscriptionData?.id || null,
          stripePaymentIntentId: paymentIntent.id,
          paymentStatus: 'succeeded',
          paidAmount: currentAmount,
          paymentDate: new Date().toISOString(),
          subscriptionStatus: subscriptionData?.status || 'active'
        }));

        console.log('💾 Stored Stripe data after payment:', {
          customerId: customerData.customer?.id || customerData.id,
          subscriptionId: subscriptionData?.id || 'none',
          paymentIntentId: paymentIntent.id,
          formUpdated: true
        });

        toast.success('Payment successful!');
        onNext();
      } else {
        console.error('❌ Payment not completed:', paymentIntent?.status);
        throw new Error('Payment was not completed');
      }

    } catch (err: any) {
      console.error('💥 Payment error:', err);
      console.error('Error details:', {
        message: err?.message,
        stack: err?.stack,
        name: err?.name
      });
      toast.error(err?.message || 'Payment failed. Please try again.');
    } finally {
      console.log('🏁 Payment process completed');
      setProcessing(false);
    }
  };

  const handleBack = () => {
    onBack();
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '14px',
        lineHeight: '1.5',
        color: '#111827',
        '::placeholder': {
          color: '#9ca3af',
        },
      },
      invalid: {
        color: '#9e2146',
      },
    },
  };

  return (
    <div className={isEditMode ? "w-full justify-center" : ""}>
      <div className={!isEditMode ? "form-grid-two-columns" : "w-1/2"}>
        <div className="form-column">
          <h2 className="form-section-title">Payment Details</h2>

          <FormInput
            label="Address"
            name="address"
            placeholder="Address"
            value={form.address || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, address: e.target.value });
              const validation = validateField('address', e.target.value);
              setValidationStates(prev => ({ ...prev, address: validation }));
              setValidationErrors(prev => ({
                ...prev,
                address: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.address}
            leftIcon={<MapPin className="form-icon" />}
          />

          <FormInput
            label="State"
            name="state"
            placeholder="State"
            value={form.state || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, state: e.target.value });
              const validation = validateField('state', e.target.value);
              setValidationStates(prev => ({ ...prev, state: validation }));
              setValidationErrors(prev => ({
                ...prev,
                state: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.state}
            leftIcon={<Landmark className="form-icon" />}
          />

          <FormInput
            label="City"
            name="city"
            placeholder="City"
            value={form.city || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, city: e.target.value });
              const validation = validateField('city', e.target.value);
              setValidationStates(prev => ({ ...prev, city: validation }));
              setValidationErrors(prev => ({
                ...prev,
                city: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.city}
            leftIcon={<Building2 className="form-icon" />}
          />

          <FormInput
            label="Postal Code"
            name="postalCode"
            placeholder="Postal Code"
            value={form.postalCode || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, postalCode: e.target.value });
              const validation = validateField('postalCode', e.target.value);
              setValidationStates(prev => ({ ...prev, postalCode: validation }));
              setValidationErrors(prev => ({
                ...prev,
                postalCode: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.postalCode}
            leftIcon={<Mail className="form-icon" />}
          />
        </div>

        {!isEditMode && (
        <div className="form-column">
          <h2 className="form-section-title">Card Details</h2>

          {/* <div className="form-payment-icons">
            <SiVisa className="form-payment-icon" />
            <SiMastercard className="form-payment-icon" />
            <SiPaypal className="form-payment-icon" />
            <SiApplepay className="form-payment-icon" />
            <SiGooglepay className="form-payment-icon" />
          </div> */}

          <FormInput
            label="Cardholder's Name"
            name="cardHolder"
            placeholder="Cardholder's Name"
            value={form.cardHolder || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setForm({ ...form, cardHolder: e.target.value });
              const validation = validateField('cardHolder', e.target.value);
              setValidationStates(prev => ({ ...prev, cardHolder: validation }));
              setValidationErrors(prev => ({
                ...prev,
                cardHolder: validation.isValid ? '' : validation.message
              }));
            }}
            error={validationErrors.cardHolder}
            leftIcon={<User className="form-icon" />}
          />

          <div className="form-container">
            <label className="form-label">Card Number</label>
            <div className="form-card-element-container">
              <CreditCard className="form-card-element-icon" />
              <div className="form-card-element">
                <CardNumberElement options={cardElementOptions} className="flex-1" />
              </div>
            </div>
          </div>

          <div className="form-card-row">
            <div className="form-container form-card-element-half">
              <label className="form-label">Expiry Date</label>
              <div className="form-card-element-container">
                <Calendar className="form-card-element-icon" />
                <div className="form-card-element">
                  <CardExpiryElement options={cardElementOptions} className="flex-1" />
                </div>
              </div>
            </div>
            <div className="form-container form-card-element-half">
              <label className="form-label">CVC</label>
              <div className="form-card-element-container">
                <ShieldCheck className="form-card-element-icon" />
                <div className="form-card-element">
                  <CardCvcElement options={cardElementOptions} className="flex-1" />
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <FormInput
                label="Promocode"
                name="promocode"
                placeholder="Enter promocode"
                value={form.promocode || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setForm({ ...form, promocode: e.target.value.toUpperCase() });
                  setPromoError('');
                  if (promoApplied) {
                    setPromoApplied(null);
                  }
                }}
                error={promoError}
                leftIcon={<FileText className="form-icon" />}
                disabled={!!promoApplied}
              />
            </div>
            {!promoApplied ? (
              <FormButton
                onClick={handleApplyPromocode}
                disabled={promoValidating || !form.promocode}
                className="px-4 py-[0.5rem] text-sm mb-[1px] mb-[0.5rem]"
              >
                {promoValidating ? 'Checking...' : 'Apply'}
              </FormButton>
            ) : (
              <FormButton
                onClick={handleRemovePromocode}
                className="px-4 py-[0.5rem] text-sm mb-[1px] form-button-secondary mb-[0.5rem]"
              >
                Remove
              </FormButton>
            )}
          </div>
          {promoApplied && (
            <p className="text-sm text-green-600 -mt-2">
              {promoApplied.promoType === 'percentage'
                ? `${promoApplied.value}% discount applied (-$${discount} AUD)`
                : `$${promoApplied.value} discount applied`}
            </p>
          )}

          {baseAmount > 0 && (
            <div className="form-payment-total">
              <p className="form-payment-total-text">
                {discount > 0 ? (
                  <>
                    <span className="line-through text-slate-400 mr-2">${baseAmount} AUD</span>
                    <strong>Total: ${currentAmount} AUD</strong> for {form.plan} plan
                  </>
                ) : (
                  <strong>Total: ${currentAmount} AUD</strong>
                )}
                {' '}for {form.plan} plan
              </p>
            </div>
          )}
        </div>
        )}
      </div>

      {/* Navigation Section */}
      <div className={!isEditMode ? "form-navigation" : "w-1/2"}>
        <div className="form-navigation-buttons">
          {!isEditMode && onCancel ? (
            <FormButton
              onClick={onCancel}
              className='h-11 p-2 form-button-secondary'
              disabled={processing}
            >
              Cancel
            </FormButton>
          ) : (
            <FormButton
              onClick={handleBack}
              className='h-11 p-2 form-button-secondary'
              disabled={processing}
            >
              Previous
            </FormButton>
          )}
          <div className="form-navigation-right">
            <FormButton
              onClick={handlePayment}
              disabled={isEditMode ? processing : (!stripe || processing || !form.email)}
              className='h-11 p-2'
            >
              {processing ? 'Processing...' :
                isEditMode ? 'Update' :
                currentAmount > 0 ? `Pay $${currentAmount} AUD` :
                baseAmount > 0 && discount >= baseAmount ? 'Continue (Free with Promocode)' : 'Continue'}
            </FormButton>
          </div>
        </div>
      </div>
    </div>
  );
}