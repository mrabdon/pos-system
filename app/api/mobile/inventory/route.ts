import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Product from "@/lib/models/Product"
import Category from "@/lib/models/Category"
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
    const alertType = searchParams.get("alertType")

    const query: any = { isActive: true, trackInventory: true }

    if (search) {
      query.$or = [{ name: { $regex: search, $options: "i" } }, { sku: { $regex: search, $options: "i" } }]
    }

    if (alertType === "low") {
      query.$expr = { $lte: ["$currentStock", "$minStockLevel"] }
    } else if (alertType === "out") {
      query.currentStock = 0
    }

    const inventory = await Product.find(query).populate("category", "name").sort({ name: 1 }).lean()

    // Calculate total inventory value
    const totalValue = inventory.reduce((sum, item) => sum + item.currentStock * item.costPrice, 0)

    // Get stock alerts
    const lowStockItems = await Product.countDocuments({
      isActive: true,
      trackInventory: true,
      $expr: { $lte: ["$currentStock", "$minStockLevel"] },
      currentStock: { $gt: 0 },
    })

    const outOfStockItems = await Product.countDocuments({
      isActive: true,
      trackInventory: true,
      currentStock: 0,
    })

    return NextResponse.json({
      inventory,
      stats: {
        totalValue,
        lowStockItems,
        outOfStockItems,
        totalProducts: inventory.length,
      },
    })
  } catch (error) {
    console.error("Error fetching inventory:", error)
    return NextResponse.json({ error: "Failed to fetch inventory" }, { status: 500 })
  }
} 