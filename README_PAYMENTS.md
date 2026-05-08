# Stripe Payment API Test

## Test Payment Intent Endpoint

```bash
# Test with curl (run this in your terminal)
curl -X POST http://localhost:3000/api/payments/create-intent \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 10.5,
    "currency": "AUD",
    "email": "user@example.com"
  }'
```

## Test Create Customer Endpoint

```bash
# Test with curl (run this in your terminal)
curl -X POST http://localhost:3000/api/payments/create-customer \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe"
  }'
```

## Environment Variables Required

Add these to your `.env.local` file:

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_... (for webhooks)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_... (for frontend)
```

## Expected Responses

### Payment Intent Response:
```json
{
  "client_secret": "pi_..._secret_...",
  "payment_intent_id": "pi_...",
  "amount": 1050,
  "currency": "aud"
}
```

### Customer Response:
```json
{
  "customer_id": "cus_...",
  "email": "user@example.com",
  "name": "Jane Doe",
  "existing": false
}
```

## Frontend Integration

The PaymentDetails component now has two payment options:
1. **Pay (Checkout)** - Uses Stripe Checkout (existing functionality)
2. **Pay (Intent)** - Uses Payment Intent API (new functionality)

Both methods will:
- Validate the user's email
- Calculate amount based on selected plan
- Handle free plans automatically
- Show success/error messages via toast