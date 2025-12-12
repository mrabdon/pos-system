import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { parse } from 'csv-parse/sync';
import dbConnect from '@/lib/mongodb';
import Product from '@/lib/models/Product';
import { getServerSession } from 'next-auth';
import Category from '@/lib/models/Category';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Read the file content
    const buffer = Buffer.from(await file.arrayBuffer());
    const content = buffer.toString('utf-8');

    // Parse CSV
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (records.length === 0) {
      return NextResponse.json({ error: 'No records found in CSV' }, { status: 400 });
    }

    // Process each record
    const results = [];
    const errors = [];

    for (const [index, record] of records.entries()) {
      try {
        // Validate required fields
        if (!record.name || !record.sku) {
          errors.push(`Row ${index + 2}: Missing required fields (name and sku are required)`);
          continue;
        }

        // Check if product with this SKU already exists
        const existingProduct = await Product.findOne({ sku: record.sku });
        if (existingProduct) {
          errors.push(`Row ${index + 2}: Product with SKU ${record.sku} already exists`);
          continue;
        }
        
        
        let categoryDoc = await Category.findOne({ name: record.category.trim() });

        if (!categoryDoc) {
          categoryDoc = await Category.create({ name: record.category.trim() });
        }

        // Create new product
        const product = new Product({
          name: record.name,
          sku: record.sku,
          barcode: record.barcode || '',
          // category: record.category || 'Uncategorized',
          category: categoryDoc._id,
          brand: record.brand || '',
          costPrice: parseFloat(record.costPrice) || 0,
          sellingPrice: parseFloat(record.sellingPrice) || 0,
          currentStock: parseInt(record.currentStock) || 0,
          minStockLevel: parseInt(record.minStockLevel) || 0,
          description: record.description || '',
          isActive: true,
          trackInventory: true,
          unit: 'pcs',
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        await product.save();
        results.push(product);
      } catch (error) {
        console.error(`Error processing row ${index + 2}:`, error);
        errors.push(`Row ${index + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return NextResponse.json({
      success: results.length > 0,
      imported: results.length,
      total: records.length,
      errors,
    });

  } catch (error) {
    console.error('Error importing products:', error);
    return NextResponse.json(
      { error: 'Failed to import products', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
