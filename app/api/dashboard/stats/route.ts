import { NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Sale from "@/lib/models/Sale"
import Product from "@/lib/models/Product"
import Customer from "@/lib/models/Customer"

export async function GET() {
  try {
    await dbConnect()

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Today's sales
    const todaysSales = await Sale.find({
      createdAt: { $gte: today },
      status: "completed",
    })

    const todaysRevenue = todaysSales.reduce((sum, sale) => sum + sale.totalAmount, 0)

    // Yesterday's sales for comparison
    const yesterdaysSales = await Sale.find({
      createdAt: { $gte: yesterday, $lt: today },
      status: "completed",
    })

    const yesterdaysRevenue = yesterdaysSales.reduce((sum, sale) => sum + sale.totalAmount, 0)

    // Calculate percentage change
    const revenueChange = yesterdaysRevenue > 0 ? ((todaysRevenue - yesterdaysRevenue) / yesterdaysRevenue) * 100 : 0

    // Product stats
    const totalProducts = await Product.countDocuments({ isActive: true })
    const lowStockProducts = await Product.countDocuments({
      isActive: true,
      trackInventory: true,
      $expr: { $lte: ["$currentStock", "$minStockLevel"] },
    })

    // Customer stats
    const totalCustomers = await Customer.countDocuments({ isActive: true })

    // Recent sales
    const recentSales = await Sale.find({ status: "completed" })
      .populate("customerId", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()

    return NextResponse.json({
      todaysRevenue,
      revenueChange,
      salesCount: todaysSales.length,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      recentSales: recentSales.map((sale) => ({
        id: sale._id,
        saleNumber: sale.saleNumber,
        customerName: sale.customerId?.name || "Walk-in Customer",
        total: sale.totalAmount,
        time: sale.createdAt,
      })),
    })
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard stats" }, { status: 500 })
  }
}
