# 💳 Payment Testing Guide

## 🚀 How to Test if Payment is Working

### Prerequisites
1. **Frontend**: Running on http://localhost:3000
2. **Payment API**: Should be running on http://localhost:4000
3. **Stripe Keys**: Configured in `.env.local`

---

## 📋 Step-by-Step Testing

### 1. **Navigate to Payment Form**
```
1. Go to http://localhost:3000
2. Complete signup steps 1-3 (Account, Company, Plan)
3. Select a PAID plan (Basic/Standard: $20, Pro: $50)
4. Reach Payment Details step
```

### 2. **Fill Required Fields**
**Personal Details:**
- Address: `123 Test Street`
- State: `NSW`
- City: `Sydney`
- Postal Code: `2000`

**Card Details:**
- Cardholder Name: `Test User`
- Card Number: `4242 4242 4242 4242` (Stripe test card)
- Expiry: `12/25` (any future date)
- CVC: `123`

### 3. **Click Pay Button**
- Button should show "Pay $20 AUD" or "Pay $50 AUD"
- Watch browser console for detailed logs

---

## 🔍 What to Look For

### ✅ **Success Indicators**

**In Browser Console:**
```
🚀 Starting payment process...
📞 Step 1: Creating customer...
✅ Customer created: {customer_id: "cus_...", ...}
💳 Step 2: Creating payment intent...
✅ Payment intent created: {client_secret: "pi_...", ...}
🔐 Step 3: Confirming payment with Stripe...
✅ Payment succeeded! {id: "pi_...", status: "succeeded"}
🏁 Payment process completed
```

**On Screen:**
- Toast message: "Payment successful!"
- Form advances to next step (Review & Create)

### ❌ **Failure Indicators**

**Common Issues:**
1. **Payment API not running**: `Failed to create customer/intent`
2. **Stripe keys missing**: `Stripe has not loaded yet`
3. **Invalid card**: `Your card number is invalid`
4. **Form validation**: `Please fill in all required fields`

---

## 🧪 Test Scenarios

### **Scenario 1: Valid Payment**
- Plan: Basic ($20)
- Card: 4242 4242 4242 4242
- Expected: ✅ Success

### **Scenario 2: Declined Card**
- Plan: Pro ($50)
- Card: 4000 0000 0000 0002
- Expected: ❌ "Your card was declined"

### **Scenario 3: Free Plan**
- Plan: Free ($0)
- Expected: ✅ Skip payment, go to next step

### **Scenario 4: Missing API**
- Stop your payment API (port 4000)
- Expected: ❌ "Failed to create customer"

---

## 🛠️ Debugging Steps

### 1. **Check Browser Console**
```javascript
// Open Developer Tools (F12)
// Go to Console tab
// Look for payment logs with emojis (🚀, 📞, 💳, etc.)
```

### 2. **Check Network Tab**
```
1. Open Developer Tools → Network tab
2. Filter by "Fetch/XHR"
3. Look for calls to:
   - localhost:4000/payments/create-customer
   - localhost:4000/payments/create-intent
4. Check status codes (should be 200)
```

### 3. **Test Your Payment API Directly**
```bash
# Test Customer Creation
curl -X POST http://localhost:4000/payments/create-customer \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "name": "Test User"}'

# Test Payment Intent
curl -X POST http://localhost:4000/payments/create-intent \
  -H "Content-Type: application/json" \
  -d '{"amount": 20, "currency": "AUD", "email": "test@example.com"}'
```

### 4. **Check Stripe Dashboard**
```
1. Go to https://dashboard.stripe.com/test/payments
2. Look for new payments after testing
3. Verify amounts and customer info
```

---

## 🎯 Expected API Responses

### **Customer Creation Response:**
```json
{
  "customer_id": "cus_...",
  "email": "test@example.com",
  "name": "Test User",
  "existing": false
}
```

### **Payment Intent Response:**
```json
{
  "client_secret": "pi_..._secret_...",
  "payment_intent_id": "pi_...",
  "amount": 2000,
  "currency": "aud"
}
```

---

## 🚨 Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| "Stripe has not loaded" | Check NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY in .env.local |
| "Failed to create customer" | Make sure payment API is running on port 4000 |
| "Card element not found" | Refresh page, Stripe Elements didn't load properly |
| Form doesn't advance | Check console for errors, ensure all fields filled |

---

## 🎉 Success Checklist

- [ ] Payment API responds to both endpoints
- [ ] Browser console shows all success logs
- [ ] Stripe dashboard shows test payment
- [ ] Form advances to next step
- [ ] No errors in console
- [ ] Toast shows "Payment successful!"

If all checkboxes are ✅, your payment integration is working perfectly! 🚀