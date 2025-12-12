import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import dbConnect from "@/lib/mongodb"
import User from "@/lib/models/User"

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "your-secret-key"

export async function POST(request: NextRequest) {
  try {
    const { refresh_token } = await request.json()

    if (!refresh_token) {
      return NextResponse.json(
        { error: "Refresh token is required" },
        { status: 400 }
      )
    }

    // Verify refresh token
    const decoded = jwt.verify(refresh_token, JWT_SECRET) as any

    if (decoded.type !== "refresh") {
      return NextResponse.json(
        { error: "Invalid token type" },
        { status: 401 }
      )
    }

    await dbConnect()
    const user = await User.findById(decoded.id)

    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { error: "User not found or not admin" },
        { status: 401 }
      )
    }

    // Generate new access token
    const accessToken = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        storeId: user.storeId?.toString(),
      },
      JWT_SECRET,
      { expiresIn: "24h" }
    )

    return NextResponse.json({
      accessToken,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    })
  } catch (error) {
    console.error("Refresh token error:", error)
    return NextResponse.json(
      { error: "Invalid refresh token" },
      { status: 401 }
    )
  }
} 