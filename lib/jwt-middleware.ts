import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import dbConnect from "./mongodb"
import User from "./models/User"

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "your-secret-key"

export async function verifyJWT(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return { error: "Authorization header required", status: 401 }
    }

    const token = authHeader.substring(7)
    
    // Verify access token
    const decoded = jwt.verify(token, JWT_SECRET) as any

    await dbConnect()
    const user = await User.findById(decoded.id)

    if (!user || user.role !== "admin") {
      return { error: "User not found or not admin", status: 401 }
    }

    return { user }
  } catch (error) {
    console.error("JWT verification error:", error)
    return { error: "Invalid token", status: 401 }
  }
} 