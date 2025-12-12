import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import dbConnect from "@/lib/mongodb"
import User from "@/lib/models/User"

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "your-secret-key"

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authorization header required" },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    // Verify access token
    const decoded = jwt.verify(token, JWT_SECRET) as any

    await dbConnect()
    const user = await User.findById(decoded.id)

    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { error: "User not found or not admin" },
        { status: 401 }
      )
    }

    // Return user data without password
    const userResponse = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      storeId: user.storeId?.toString(),
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }

    return NextResponse.json(userResponse)
  } catch (error) {
    console.error("Get user error:", error)
    return NextResponse.json(
      { error: "Invalid token" },
      { status: 401 }
    )
  }
} 