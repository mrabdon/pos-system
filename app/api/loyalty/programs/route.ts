import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import { getServerSession } from "next-auth"

// Mock loyalty program data - in real app, create proper models
export async function GET() {
  try {
    await dbConnect()

    const programs = [
      {
        _id: "1",
        name: "VIP Rewards",
        description: "Earn points on every purchase and unlock exclusive benefits",
        pointsPerDollar: 1,
        minimumSpend: 0,
        isActive: true,
        tiers: [
          { name: "Bronze", minPoints: 0, benefits: ["1x points", "Birthday discount"], multiplier: 1 },
          { name: "Silver", minPoints: 500, benefits: ["1.5x points", "Free shipping"], multiplier: 1.5 },
          { name: "Gold", minPoints: 1000, benefits: ["2x points", "Priority support"], multiplier: 2 },
          { name: "Platinum", minPoints: 2500, benefits: ["3x points", "Exclusive events"], multiplier: 3 },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]

    return NextResponse.json({ programs })
  } catch (error) {
    console.error("Error fetching loyalty programs:", error)
    return NextResponse.json({ error: "Failed to fetch loyalty programs" }, { status: 500 })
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

    // In real app, save to database
    const program = {
      _id: Date.now().toString(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    return NextResponse.json({ program }, { status: 201 })
  } catch (error) {
    console.error("Error creating loyalty program:", error)
    return NextResponse.json({ error: "Failed to create loyalty program" }, { status: 500 })
  }
}
