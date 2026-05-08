import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2022-11-15',
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, name } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    if (!name || typeof name !== 'string') {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    // Check if customer already exists
    const existingCustomers = await stripe.customers.list({
      email: email,
      limit: 1,
    });

    if (existingCustomers.data.length > 0) {
      const customer = existingCustomers.data[0];
      return NextResponse.json({
        customer_id: customer.id,
        email: customer.email,
        name: customer.name,
        existing: true,
      });
    }

    // Create new customer
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: {
        created_via: 'api',
        created_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      customer_id: customer.id,
      email: customer.email,
      name: customer.name,
      existing: false,
    });
  } catch (error: any) {
    console.error('Customer creation failed:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create customer' },
      { status: 500 }
    );
  }
}