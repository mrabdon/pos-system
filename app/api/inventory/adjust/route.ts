import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Product from "@/lib/models/Product"
import { getServerSession } from "next-auth"
import StockMovement from "@/lib/models/StockMovement"

interface StockMovement {
  _id: string
  productId: string
  productName: string
  sku: string
  type: "in" | "out" | "adjustment"
  quantity: number
  reason: string
  date: string
  user: string
  createdAt: string
  updatedAt: string
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const { productId, type, quantity, reason } = await request.json()

    const product = await Product.findById(productId)
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    let newStock = product.currentStock

    if (type === "in") {
      newStock += quantity
    } else if (type === "out") {
      newStock -= quantity
    } else if (type === "adjustment") {
      newStock = quantity
    }

    // Ensure stock doesn't go below 0
    newStock = Math.max(0, newStock)

    // Update product stock
    await Product.findByIdAndUpdate(productId, {
      currentStock: newStock,
      updatedAt: new Date(),
    })

    // Create and save stock movement
    const movement = new StockMovement({
      productId,
      productName: product.name,
      sku: product.sku,
      type,
      quantity,
      reason,
      date: new Date().toISOString(),
      user: session.user.name || "Unknown",
    })

    await movement.save()

    return NextResponse.json({
      message: "Stock adjusted successfully",
      newStock,
      movement,
    })
  } catch (error) {
    console.error("Error adjusting stock:", error)
    return NextResponse.json({ error: "Failed to adjust stock" }, { status: 500 })
  }
}

export async function GET() {
  try {
    await dbConnect()
    const movements = await StockMovement.find({})
      .sort({ date: -1 })
      .populate('productId', 'name sku')
    return NextResponse.json({ movements })
  } catch (error) {
    console.error("Error fetching stock movements:", error)
    return NextResponse.json({ error: "Failed to fetch stock movements" }, { status: 500 })
  }
}
