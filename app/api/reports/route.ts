import { NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Product from "@/lib/models/Product"
import Category from "@/lib/models/Category"
import { generatePDFReport, generateExcelReport, generateCSVReport } from "@/lib/utils/reportGenerator"
import { format } from "date-fns"
import { Readable } from 'stream'
import fs from 'fs/promises'
import path from 'path'

// Ensure the reports directory exists
const REPORTS_DIR = path.join(process.cwd(), 'public/reports')
const ensureReportsDir = async () => {
  try {
    await fs.mkdir(REPORTS_DIR, { recursive: true })
  } catch (error) {
    console.error('Error creating reports directory:', error)
  }
}

// Clean up old reports (older than 1 hour)
const cleanupOldReports = async () => {
  try {
    const files = await fs.readdir(REPORTS_DIR)
    const now = Date.now()
    const oneHour = 60 * 60 * 1000 // 1 hour in milliseconds

    for (const file of files) {
      const filePath = path.join(REPORTS_DIR, file)
      const stats = await fs.stat(filePath)
      
      if ((now - stats.mtimeMs) > oneHour) {
        await fs.unlink(filePath).catch(console.error)
      }
    }
  } catch (error) {
    console.error('Error cleaning up old reports:', error)
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect()
    await ensureReportsDir()
    await cleanupOldReports()

    const { startDate, endDate, category, status, format, returnUrl } = await req.json()

    // Parse dates
    const start = new Date(startDate)
    const end = new Date(endDate)

    // Build query based on filters
    let query = {
      createdAt: {
        $gte: start,
        $lte: end
      }
    }

    // Apply category filter if selected
    if (category !== 'all') {
      // First find the category ID by name
      const cat = await Category.findOne({ name: category })
      if (!cat) {
        throw new Error(`Category "${category}" not found`)
      }
      query.category = cat._id
    }

    // Fetch inventory with category details
    const inventory = await Product.find(query)
      .populate('category', 'name') // Populate category name
      .sort({ name: 1 })

    // Apply status filter if selected
    if (status !== 'all') {
      inventory = inventory.filter(item => {
        if (status === 'in-stock') return item.currentStock > 0
        if (status === 'low-stock') return item.currentStock <= item.minStockLevel
        return item.currentStock === 0
      })
    }

    // Format the data for the report
    const reportData = inventory.map(item => ({
      name: item.name,
      sku: item.sku,
      category: item.category?.name || 'Uncategorized',
      currentStock: item.currentStock,
      minStockLevel: item.minStockLevel,
      maxStockLevel: item.maxStockLevel,
      costPrice: item.costPrice,
      sellingPrice: item.sellingPrice,
      status: item.currentStock === 0 ? 'Out of Stock' :
              item.currentStock <= item.minStockLevel ? 'Low Stock' :
              'In Stock',
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    }))

    // Generate report based on format
    const timestamp = new Date().getTime();
    const reportName = `inventory-report-${timestamp}`;
    const fileExt = format.toLowerCase();
    const fileName = `${reportName}.${fileExt}`;
    const filePath = path.join(REPORTS_DIR, fileName);
    const publicUrl = `/reports/${fileName}`;

    try {
      let stream: Readable;
      
      switch (fileExt) {
        case 'pdf':
          stream = await generatePDFReport(reportData, reportName);
          break;
        case 'xlsx':
          stream = await generateExcelReport(reportData, reportName);
          break;
        case 'csv':
          stream = await generateCSVReport(reportData, reportName);
          break;
        default:
          throw new Error('Invalid format');
      }

      // Create a buffer from the stream
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
      }
      const fileData = Buffer.concat(chunks);

      // If returnUrl is true, save the file and return the URL
      if (returnUrl) {
        await fs.writeFile(filePath, fileData);
        return NextResponse.json({ 
          url: publicUrl,
          filename: fileName,
          expires: new Date(Date.now() + 3600000).toISOString() // 1 hour from now
        });
      }

      // Otherwise, return the file directly
      return new NextResponse(fileData, {
        headers: {
          'Content-Type': fileExt === 'pdf' ? 'application/pdf' : 
                    fileExt === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 
                    'text/csv',
          'Content-Disposition': `attachment; filename="${fileName}"`
        }
      });

    } catch (error) {
      console.error('Error generating report file:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error generating report:', error)
    return NextResponse.json(
      { error: 'Failed to generate report' },
      { status: 500 }
    )
  }
}
