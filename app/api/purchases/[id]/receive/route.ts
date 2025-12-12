import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Purchase from "@/lib/models/Purchase"
import Product from "@/lib/models/Product"
import { getServerSession } from "next-auth"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const purchase = await Purchase.findById(params.id)
    if (!purchase) {
      return NextResponse.json({ error: "Purchase not found" }, { status: 404 })
    }

    if (purchase.status !== "ordered") {
      return NextResponse.json({ error: "Purchase is not in ordered status" }, { status: 400 })
    }

    // Update product stock
    for (const item of purchase.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { currentStock: item.quantity },
        updatedAt: new Date(),
      })
    }

    // Update purchase status
    purchase.status = "received"
    purchase.receivedDate = new Date()
    purchase.updatedAt = new Date()
    await purchase.save()

    return NextResponse.json({ message: "Purchase received successfully", purchase })
  } catch (error) {
    console.error("Error receiving purchase:", error)
    return NextResponse.json({ error: "Failed to receive purchase" }, { status: 500 })
  }
}
