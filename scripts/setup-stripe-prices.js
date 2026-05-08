// Script to create Stripe products and prices
// Run this once to set up your pricing structure

const stripe = require('stripe')('');

const plans = [
  {
    name: 'Small Plan',
    description: 'Perfect for small businesses',
    amount: 2000, // $20.00 in cents
    currency: 'aud',
    interval: 'month',
    planId: 'small'
  },
  {
    name: 'Medium Plan', 
    description: 'Great for growing businesses',
    amount: 3500, // $35.00 in cents
    currency: 'aud',
    interval: 'month',
    planId: 'medium'
  },
  {
    name: 'Large Plan',
    description: 'For established businesses',
    amount: 5000, // $50.00 in cents
    currency: 'aud',
    interval: 'month',
    planId: 'large'
  },
  {
    name: 'Basic Plan',
    description: 'Basic features',
    amount: 2000, // $20.00 in cents
    currency: 'aud',
    interval: 'month',
    planId: 'basic'
  },
  {
    name: 'Standard Plan',
    description: 'Standard features',
    amount: 2000, // $20.00 in cents
    currency: 'aud',
    interval: 'month',
    planId: 'standard'
  },
  {
    name: 'Pro Plan',
    description: 'Professional features',
    amount: 5000, // $50.00 in cents
    currency: 'aud',
    interval: 'month',
    planId: 'pro'
  }
];

async function createPlans() {
  console.log('🚀 Creating Stripe products and prices...\n');
  
  const results = {};
  
  for (const plan of plans) {
    try {
      // Create product
      const product = await stripe.products.create({
        name: plan.name,
        description: plan.description,
        metadata: {
          planId: plan.planId
        }
      });
      
      // Create price
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: plan.amount,
        currency: plan.currency,
        recurring: {
          interval: plan.interval
        },
        metadata: {
          planId: plan.planId
        }
      });
      
      results[plan.planId] = price.id;
      
      console.log(`✅ ${plan.name}`);
      console.log(`   Product ID: ${product.id}`);
      console.log(`   Price ID: ${price.id}`);
      console.log(`   Amount: $${plan.amount / 100} ${plan.currency.toUpperCase()}\n`);
      
    } catch (error) {
      console.error(`❌ Failed to create ${plan.name}:`, error.message);
    }
  }
  
  console.log('📋 Summary - Copy these Price IDs to your code:');
  console.log('const stripePriceIds = {');
  console.log('  free: null,');
  Object.entries(results).forEach(([planId, priceId]) => {
    console.log(`  ${planId}: '${priceId}',`);
  });
  console.log('};');
}

createPlans().catch(console.error);