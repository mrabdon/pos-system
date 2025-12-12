import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Sale from "@/lib/models/Sale"
import Customer from "@/lib/models/Customer"
import Product from "@/lib/models/Product"
import { verifyJWT } from "@/lib/jwt-middleware"

export async function GET(request: NextRequest) {
  try {
    // Verify JWT token
    const authResult = await verifyJWT(request)
    if (authResult.error) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    await dbConnect()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const dateFilter = searchParams.get("dateFilter")
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")

    const query: any = {}

    if (search) {
      query.$or = [
        { saleNumber: { $regex: search, $options: "i" } },
        { "customerId.name": { $regex: search, $options: "i" } },
      ]
    }

    if (status && status !== "all") {
      query.status = status
    }

    if (dateFilter && dateFilter !== "all") {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      
      switch (dateFilter) {
        case "today":
          query.createdAt = { $gte: today }
          break
        case "yesterday":
          const yesterday = new Date(today)
          yesterday.setDate(yesterday.getDate() - 1)
          query.createdAt = { $gte: yesterday, $lt: today }
          break
        case "week":
          const weekAgo = new Date(today)
          weekAgo.setDate(weekAgo.getDate() - 7)
          query.createdAt = { $gte: weekAgo }
          break
        case "month":
          const monthAgo = new Date(today)
          monthAgo.setMonth(monthAgo.getMonth() - 1)
          query.createdAt = { $gte: monthAgo }
          break
      }
    }

    const sales = await Sale.find(query)
      .populate("customerId", "name")
      .populate("items.productId", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    const total = await Sale.countDocuments(query)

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