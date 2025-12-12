import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    // For JWT-based authentication, logout is typically handled client-side
    // by removing the tokens. This endpoint can be used for server-side cleanup
    // if needed (e.g., blacklisting tokens, logging logout events, etc.)
    
    return NextResponse.json({ message: "Logged out successfully" })
  } catch (error) {
    console.error("Logout error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
} 