import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Store from '@/lib/models/Store';

export async function GET() {
  try {
    await dbConnect();

    // Get the current store data
    const store = await Store.findOne({ isActive: true });

    if (!store) {
      return NextResponse.json({ error: 'No store found' }, { status: 404 });
    }

    // Return the store data in the format you showed
    const storeData = {
      name: store.name,
      address: store.address,
      phone: store.phone,
      email: store.email,
      currency: store.currency,
      timezone: store.timezone,
      printers: store.printers,
      settings: store.settings,
      isActive: store.isActive,
      createdAt: store.createdAt,
      updatedAt: store.updatedAt,
      taxNumber: store.taxNumber
    };

    return NextResponse.json({ 
      success: true, 
      store: storeData,
      message: 'Store data retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching store data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch store data' },
      { status: 500 }
    );
  }
} 