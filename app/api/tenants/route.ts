import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL, API_ENDPOINTS } from '@/shared/lib/config/config';

export async function GET() {
  try {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.list}`);
    if (!response.ok) {
      const text = await response.text();
      console.error('API response not OK:', response.status, text);
      return NextResponse.json({ error: 'Backend error', details: text }, { status: response.status });
    }
    const tenants = await response.json();
    console.log('Fetched tenants:', tenants);
    return NextResponse.json(tenants, { status: 200 });
  } catch (error) {
    console.error('Fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch tenants', details: String(error) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('🚀 Creating tenant with data:', body);

    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.tenants.create}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('❌ Backend API response not OK:', response.status, text);
      return NextResponse.json(
        {
          error: 'Failed to create tenant',
          message: 'Unable to create account. Please try again.',
          details: text
        },
        { status: response.status }
      );
    }

    const result = await response.json();
    console.log('✅ Tenant created successfully:', result);

    return NextResponse.json({
      success: true,
      message: 'Account created successfully! Welcome to SamePage.',
      data: result
    }, { status: 201 });

  } catch (error) {
    console.error('💥 Tenant creation error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Unable to create account. Please try again.',
        details: String(error)
      },
      { status: 500 }
    );
  }
}
