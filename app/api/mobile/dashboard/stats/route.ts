import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Product from "@/lib/models/Product"
import Sale from "@/lib/models/Sale"
import Customer from "@/lib/models/Customer"
import { verifyJWT } from "@/lib/jwt-middleware"

export async function GET(request: NextRequest) {
  try {
    // Verify JWT token
    const authResult = await verifyJWT(request)
    if (authResult.error) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    await dbConnect()

    // Get today's date range
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Get yesterday's date range
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Get today's sales
    const todaysSales = await Sale.find({
      createdAt: { $gte: today, $lt: tomorrow },
      status: "completed"
    }).lean()

    const todaysRevenue = todaysSales.reduce((sum, sale) => sum + sale.totalAmount, 0)

    // Get yesterday's sales for comparison
    const yesterdaysSales = await Sale.find({
      createdAt: { $gte: yesterday, $lt: today },
      status: "completed"
    }).lean()

    const yesterdaysRevenue = yesterdaysSales.reduce((sum, sale) => sum + sale.totalAmount, 0)

    // Calculate revenue change percentage
    const revenueChange = yesterdaysRevenue > 0 
      ? ((todaysRevenue - yesterdaysRevenue) / yesterdaysRevenue) * 100 
      : 0

    // Get counts
    const totalProducts = await Product.countDocuments({ isActive: true })
    const lowStockProducts = await Product.countDocuments({
      isActive: true,
      trackInventory: true,
      $expr: { $lte: ["$currentStock", "$minStockLevel"] },
      currentStock: { $gt: 0 }
    })
    const totalCustomers = await Customer.countDocuments({ isActive: true })

    // Get recent sales for activity feed
    const recentSales = await Sale.find({ status: "completed" })
      .populate("customerId", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()

    const recentActivity = recentSales.map(sale => ({
      saleNumber: sale.saleNumber,
      customerName: sale.customerId?.name || "Walk-in Customer",
      total: sale.totalAmount,
      time: sale.createdAt
    }))

    return NextResponse.json({
      todaysRevenue,
      revenueChange,
      salesCount: todaysSales.length,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      recentSales: recentActivity
    })
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard stats" }, { status: 500 })
  }
} 