import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Sale from "@/lib/models/Sale"
import Product from "@/lib/models/Product"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

// GET /api/sales/[id] - Get a specific sale
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    await dbConnect()
    
    const { id } = await context.params
    console.log("Fetching sale with ID:", id)

    const sale = await Sale.findById(id)
      .populate("customerId", "name phone")
      .populate("cashierId", "name")
      .populate("items.productId", "name sku price")
      .lean()

    if (!sale) {
      return NextResponse.json({ error: "Sale not found" }, { status: 404 })
    }

    return NextResponse.json({ sale })
  } catch (error) {
    console.error("Error fetching sale:", error)
    return NextResponse.json({ error: "Failed to fetch sale" }, { status: 500 })
  }
}

// PUT /api/sales/[id] - Update a sale (refund)
export async function PUT(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()
    
    const { id } = await context.params
    const data = await request.json()
    
    console.log(`Updating sale ${id} with data:`, data)

    // Find the sale to update
    const existingSale = await Sale.findById(id)
    if (!existingSale) {
      return NextResponse.json({ error: "Sale not found" }, { status: 404 })
    }

    // Check if we're processing a refund
    if (data.status === "refunded") {
      // Restore product stock when refunding
      for (const item of existingSale.items) {
        await Product.findByIdAndUpdate(item.productId, { 
          $inc: { currentStock: item.quantity } 
        })
      }

      // Update sale status and add refund information
      existingSale.status = "refunded"
      existingSale.refundedAt = new Date()
      existingSale.refundedBy = session.user.id
      existingSale.updatedAt = new Date()
      
      if (data.notes) {
        existingSale.notes = existingSale.notes 
          ? `${existingSale.notes}\nRefund: ${data.notes}` 
          : `Refund: ${data.notes}`
      }
    } else {
      // For other updates
      Object.keys(data).forEach(key => {
        if (key !== '_id' && key !== '__v') {
          existingSale[key] = data[key]
        }
      })
      existingSale.updatedAt = new Date()
    }

    await existingSale.save()

    // Return populated sale
    const updatedSale = await Sale.findById(id)
      .populate("customerId", "name phone")
      .populate("cashierId", "name")
      .populate("items.productId", "name sku price")
      .lean()

    return NextResponse.json({ 
      success: true, 
      sale: updatedSale,
      message: existingSale.status === "refunded" ? "Refund processed successfully" : "Sale updated successfully"
    })
  } catch (error) {
    console.error("Error updating sale:", error)
    return NextResponse.json({ error: "Failed to update sale" }, { status: 500 })
  }
}

// DELETE /api/sales/[id] - Delete a sale
export async function DELETE(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()
    
    const { id } = await context.params

    const deletedSale = await Sale.findByIdAndDelete(id)

    if (!deletedSale) {
      return NextResponse.json({ error: "Sale not found" }, { status: 404 })
    }

    return NextResponse.json({ 
      success: true, 
      message: "Sale deleted successfully" 
    })
  } catch (error) {
    console.error("Error deleting sale:", error)
    return NextResponse.json({ error: "Failed to delete sale" }, { status: 500 })
  }
}

// PATCH /api/sales/[id] - Partial update
export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  return PUT(request, context) // You can reuse PUT or implement differently
}