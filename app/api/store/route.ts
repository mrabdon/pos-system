import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/mongodb';
import Store from '@/lib/models/Store';

export async function GET() {
  try {
    await dbConnect();

    // Find the first active store or create a default one if none exists
    let store = await Store.findOne({ isActive: true });

    if (!store) {
      // Create a default store if none exists
      store = new Store({
        name: 'RGO BatStateU',
        address: {
          street: 'GCH',
          city: 'Batangas',
          state: 'Alangilan',
          zipCode: '4209',
          country: 'Philippines'
        },
        phone: '1234567',
        email: 'rgo@gmail.com',
        taxNumber: '111111',
        currency: 'PHP',
        timezone: 'Asia/Manila',
        printers: [
          {
            name: 'HPRT TP805L',
            type: 'receipt',
            connection: 'USB001',
            isDefault: true
          }
        ],
        settings: {
          autoBackup: true,
          lowStockAlerts: true,
          loyaltyProgram: true,
          multiCurrency: false
        },
        isActive: true
      });
      await store.save();
    }

    return NextResponse.json({ store });
  } catch (error) {
    console.error('Error fetching store:', error);
    return NextResponse.json(
      { error: 'Failed to fetch store' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !['admin', 'manager'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin or Manager access required' },
        { status: 403 }
      );
    }

    await dbConnect();

    const updateData = await request.json();

    // Find the first active store or create a new one if none exists
    let store = await Store.findOne({ isActive: true });

    if (store) {
      // Update existing store
      const { address, printers, settings, ...restData } = updateData;
      
      // Update top-level fields
      store.set({
        ...restData,
        updatedAt: new Date()
      });
      
      // Update nested address fields if they exist
      if (address) {
        store.address = {
          ...store.address.toObject(),
          ...address
        };
      }

      // Update printers array if provided
      if (printers && Array.isArray(printers)) {
        store.printers = printers;
      }

      // Update settings object if provided
      if (settings) {
        store.settings = {
          ...store.settings.toObject(),
          ...settings
        };
      }
    } else {
      // Create new store
      store = new Store({
        ...updateData,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    const savedStore = await store.save();

    return NextResponse.json({ 
      success: true, 
      store: savedStore 
    });
  } catch (error) {
    console.error('Error saving store:', error);
    return NextResponse.json(
      { error: 'Failed to save store' },
      { status: 500 }
    );
  }
}
