import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Purchase from "@/lib/models/Purchase"
import { getServerSession } from "next-auth"

export async function GET(request: NextRequest) {
  try {
    await dbConnect()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")

    const query: any = {}

    if (search) {
      query.purchaseNumber = { $regex: search, $options: "i" }
    }

    if (status && status !== "all") {
      query.status = status
    }

    const purchases = await Purchase.find(query)
      .populate("supplierId", "name contactPerson")
      .populate("createdBy", "name")
      .populate("items.productId", "name sku")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    const total = await Purchase.countDocuments(query)

    return NextResponse.json({
      purchases,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Error fetching purchases:", error)
    return NextResponse.json({ error: "Failed to fetch purchases" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const data = await request.json()

    // Generate purchase number
    const lastPurchase = await Purchase.findOne().sort({ createdAt: -1 })
    const purchaseNumber = `PO${String(
      lastPurchase ? Number.parseInt(lastPurchase.purchaseNumber.slice(2)) + 1 : 1,
    ).padStart(6, "0")}`

    const purchase = new Purchase({
      ...data,
      purchaseNumber,
      createdBy: session.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    await purchase.save()

    return NextResponse.json({ purchase }, { status: 201 })
  } catch (error) {
    console.error("Error creating purchase:", error)
    return NextResponse.json({ error: "Failed to create purchase" }, { status: 500 })
  }
}
