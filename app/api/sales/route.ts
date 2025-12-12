import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Sale from "@/lib/models/Sale"
import Product from "@/lib/models/Product"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    await dbConnect()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const dateFilter = searchParams.get("dateFilter")
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")
    
    console.log('API Request Params:', {
      search,
      status,
      dateFilter,
      page,
      limit,
      url: request.url
    })

    const query: any = {}

    if (search) {
      query.$or = [{ saleNumber: { $regex: search, $options: "i" } }]
    }

    if (status && status !== "all") {
      query.status = status
    }

    if (dateFilter && dateFilter !== "all") {
      const now = new Date()
      const startDate = new Date()
      const endDate = new Date()

      switch (dateFilter) {
        case "today":
          startDate.setHours(0, 0, 0, 0)
          endDate.setHours(23, 59, 59, 999)
          break
        case "yesterday":
          startDate.setDate(now.getDate() - 1)
          startDate.setHours(0, 0, 0, 0)
          endDate.setDate(now.getDate() - 1)
          endDate.setHours(23, 59, 59, 999)
          break
        case "week":
          startDate.setDate(now.getDate() - 7)
          startDate.setHours(0, 0, 0, 0)
          break
        case "month":
          startDate.setMonth(now.getMonth() - 1)
          startDate.setDate(1)
          startDate.setHours(0, 0, 0, 0)
          break
        case "quarter":
          startDate.setMonth(now.getMonth() - 3)
          startDate.setDate(1)
          startDate.setHours(0, 0, 0, 0)
          break
      }

      query.createdAt = { $gte: startDate, $lte: endDate }
      
      console.log('Date filter applied:', {
        period: dateFilter,
        startDate,
        endDate,
        query: JSON.stringify(query)
      })
    }

    console.log('Executing query:', JSON.stringify(query, null, 2))
    
    const sales = await Sale.find(query)
      .populate("customerId", "name phone")
      .populate("cashierId", "name")
      .populate("items.productId", "name sku")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      
    console.log('Found sales:', sales.length)
    if (sales.length > 0) {
      console.log('First sale sample:', {
        _id: sales[0]._id,
        saleNumber: sales[0].saleNumber,
        createdAt: sales[0].createdAt,
        totalAmount: sales[0].totalAmount,
        status: sales[0].status
      })
    }

    const total = await Sale.countDocuments(query)
    console.log('Total matching documents:', total)

    return NextResponse.json({
      sales,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Error fetching sales:", error)
    return NextResponse.json({ error: "Failed to fetch sales" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const data = await request.json()

    // Generate sale number
    const lastSale = await Sale.findOne().sort({ createdAt: -1 })
    const saleNumber = `S${String(lastSale ? Number.parseInt(lastSale.saleNumber.slice(1)) + 1 : 1).padStart(6, "0")}`

    // Update product stock
    for (const item of data.items) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { currentStock: -item.quantity } })
    }

    const sale = new Sale({
      ...data,
      saleNumber,
      cashierId: session.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    await sale.save()

    // Populate the sale with product details
    const populatedSale = await Sale.findById(sale._id)
      .populate("items.productId", "name sku")
      .populate("cashierId", "name")
      .lean()

    return NextResponse.json({ sale: populatedSale }, { status: 201 })
  } catch (error) {
    console.error("Error creating sale:", error)
    return NextResponse.json({ error: "Failed to create sale" }, { status: 500 })
  }
}
