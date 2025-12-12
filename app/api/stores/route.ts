import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Store from "@/lib/models/Store"
import { getServerSession } from "next-auth"

export async function GET() {
  try {
    await dbConnect()

    const stores = await Store.find({ isActive: true }).sort({ name: 1 }).lean()

    return NextResponse.json({ stores })
  } catch (error) {
    console.error("Error fetching stores:", error)
    return NextResponse.json({ error: "Failed to fetch stores" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const data = await request.json()

    const store = new Store({
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    await store.save()

    return NextResponse.json({ store }, { status: 201 })
  } catch (error) {
    console.error("Error creating store:", error)
    return NextResponse.json({ error: "Failed to create store" }, { status: 500 })
  }
}
