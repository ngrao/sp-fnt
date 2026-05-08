'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { useToaster } from '@/context/ToasterContext';
import type { RootState } from '@/store';
import { addCardAndSubscribeRequest, clearMessages } from '@/store/epics/subscription/actions';
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Button, Form, Input, Switch } from 'antd';
import {
  Calendar,
  CreditCard,
  Lock,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

interface PaymentMethodDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  selectedPlan: any;
}

export default function PaymentMethodDialog({
  isOpen,
  onClose,
  onSuccess,
  selectedPlan,
}: PaymentMethodDialogProps) {
  const dispatch = useDispatch();
  const { showSuccess, showError } = useToaster();
  const { cardOpLoading, lastActionMessage, cardOpError } = useSelector(
    (s: RootState) => s.subscription
  );

  useEffect(() => {
    if (lastActionMessage) {
      showSuccess(lastActionMessage);
      dispatch(clearMessages() as any);
      onSuccess();
      window.location.reload();
    }
    if (cardOpError) {
      showError(cardOpError);
      dispatch(clearMessages() as any);
    }
  }, [lastActionMessage, cardOpError, dispatch, showSuccess, showError, onSuccess]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Payment Method</DialogTitle>
          <DialogDescription>
            Add a payment method to subscribe to {selectedPlan?.name} plan
          </DialogDescription>
        </DialogHeader>

        <Elements stripe={stripePromise}>
          <AddCardForm onSuccess={onSuccess} selectedPlan={selectedPlan} />
        </Elements>
      </DialogContent>
    </Dialog>
  );
}

function AddCardForm({ onSuccess, selectedPlan }: { onSuccess: () => void; selectedPlan: any }) {
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const stripe = useStripe();
  const elements = useElements();
  const { cardOpLoading } = useSelector((s: RootState) => s.subscription);
  const { showError } = useToaster();

  const onFinish = async (values: any) => {
    if (!stripe || !elements) return showError('Stripe.js has not loaded yet.');
    const cardElement = elements.getElement(CardNumberElement);
    if (!cardElement) return showError('Card number element not found.');

    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardElement,
      billing_details: { name: values.nameOnCard },
    });

    if (error || !paymentMethod)
      return showError(error?.message || 'Failed to create payment method.');

    dispatch(
      addCardAndSubscribeRequest({
        plan: selectedPlan?.id,
        paymentMethodId: paymentMethod.id,
        isDefault: values.makeDefault,
      }) as any
    );
    form.resetFields();
    elements.getElement(CardNumberElement)?.clear();
    elements.getElement(CardExpiryElement)?.clear();
    elements.getElement(CardCvcElement)?.clear();
  };

  const stripeElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#374151',
        '::placeholder': { color: '#9CA3AF' },
        fontFamily: 'Inter, system-ui, sans-serif',
      },
    },
  };

  useEffect(() => {
    form.setFieldsValue({ makeDefault: true });
  }, [form]);

  return (
    <div className="space-y-6">
      {/* Supported Card Types */}
      <div className="flex items-center justify-center gap-4 p-4 bg-gray-50 rounded-xl">
        <span className="text-sm font-medium text-gray-600">We accept:</span>
        <div className="flex items-center gap-3">
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/2560px-Visa_Inc._logo.svg.png"
            alt="Visa"
            className="h-6 w-auto"
          />
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/2560px-Mastercard-logo.svg.png"
            alt="Mastercard"
            className="h-6 w-auto"
          />
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/American_Express_logo.svg/2560px-American_Express_logo.svg.png"
            alt="American Express"
            className="h-6 w-auto"
          />
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        className="space-y-5"
      >
        <Form.Item
          name="nameOnCard"
          label={
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">
                Name on Card
              </span>
            </div>
          }
          rules={[{ required: true, message: 'Please enter the name on card' }]}
        >
          <Input
            placeholder="John Doe"
            className="h-12 rounded-xl border-gray-200 hover:border-orange-300 focus:border-orange-500 focus:ring-orange-500 text-base"
          />
        </Form.Item>

        <Form.Item
          label={
            <div className="flex justify-between items-center w-full">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">
                  Card Number
                </span>
              </div>

            </div>
          }
          required
        >
          <div className="p-4 border-2 border-gray-200 rounded-xl bg-white hover:border-blue-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
            <CardNumberElement options={stripeElementOptions} />
          </div>
        </Form.Item>

        <div className="grid grid-cols-2 gap-4">
          <Form.Item
            label={
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">
                  Expiry Date
                </span>
              </div>
            }
            required
          >
            <div className="p-4 border-2 border-gray-200 rounded-xl bg-white hover:border-blue-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
              <CardExpiryElement options={stripeElementOptions} />
            </div>
          </Form.Item>

          <Form.Item
            label={
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">CVC</span>
              </div>
            }
            required
          >
            <div className="p-4 border-2 border-gray-200 rounded-xl bg-white hover:border-blue-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
              <CardCvcElement options={stripeElementOptions} />
            </div>
          </Form.Item>
        </div>

        <Form.Item
          label={
            <span className="text-sm font-medium text-gray-700">
              Make this my default card
            </span>
          }
          name="makeDefault"
          valuePropName="checked"
        >
          <Switch className="bg-gray-200" />
        </Form.Item>

        <Form.Item className="mb-0">
          <Button
            type="primary"
            htmlType="submit"
            loading={cardOpLoading}
            className="w-full h-14 rounded-xl font-semibold text-base bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 border-0 shadow-lg"
          >
            Add Card & Subscribe
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
