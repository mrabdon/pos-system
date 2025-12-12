import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import User from "@/lib/models/User"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 401 }
      )
    }

    await dbConnect()

    const data = await request.json()
    
    // If password is empty, remove it from the update data
    const updateData = { ...data }
    if (updateData.password === '') {
      delete updateData.password
    }

    const user = await User.findByIdAndUpdate(
      params.id,
      { 
        ...updateData, 
        updatedAt: new Date(),
        // Only update isActive if it's explicitly provided
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {})
      },
      { new: true, runValidators: true },
    ).select("-password")

    if (!user) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 })
    }

    return NextResponse.json({ 
      message: "Employee updated successfully",
      employee: user 
    })
  } catch (error) {
    console.error("Error updating employee:", error)
    return NextResponse.json(
      { error: "Failed to update employee" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 401 }
      )
    }

    await dbConnect()

    // Soft delete by setting isActive to false
    const user = await User.findByIdAndUpdate(
      params.id,
      { isActive: false, updatedAt: new Date() },
      { new: true }
    )

    if (!user) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 })
    }

    return NextResponse.json({ 
      message: "Employee deactivated successfully",
      employee: user 
    })
  } catch (error) {
    console.error("Error deactivating employee:", error)
    return NextResponse.json(
      { error: "Failed to deactivate employee" },
      { status: 500 }
    )
  }
}
