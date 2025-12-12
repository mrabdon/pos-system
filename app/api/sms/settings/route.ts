import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import dbConnect from "@/lib/mongodb"
import SmsSettings from "@/lib/models/SmsSettings"

export async function GET() {
  try {
    const session = await getServerSession()
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    // Get the first settings document
    const settings = await SmsSettings.findOne({})

    if (!settings) {
      return NextResponse.json({ data: null })
    }

    // Return all settings (excluding sensitive data)
    return NextResponse.json({
      data: {
        id: settings._id,
        notifyLkUserId: settings.notifyLkUserId || "",
        notifyLkApiKey: settings.notifyLkApiKey ? "••••••••••" : "",
        notifyLkSenderId: settings.notifyLkSenderId || "NanoPOS",
        isActive: settings.isActive !== false,
        updatedAt: settings.updatedAt,
        lastUpdatedBy: settings.lastUpdatedBy || "system"
      }
    })
  } catch (error) {
    console.error("Error fetching SMS settings:", error)
    return NextResponse.json(
      { error: "Failed to fetch SMS settings" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession()
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { notifyLkUserId, notifyLkApiKey, notifyLkSenderId } = await request.json()

    if (!notifyLkUserId || !notifyLkApiKey) {
      return NextResponse.json(
        { error: "Notify.lk User ID and API Key are required" },
        { status: 400 }
      )
    }

    await dbConnect()

    // For now, we'll just update the first settings
    // In a real app, you'd want to update settings for the current user
    const settings = await SmsSettings.findOneAndUpdate(
      {},
      {
        notifyLkUserId,
        notifyLkApiKey,
        notifyLkSenderId: notifyLkSenderId || 'NanoPOS',
        lastUpdatedBy: session.user.email || 'system'
      },
      { upsert: true, new: true }
    )

    // Return a safe object without sensitive data
    return NextResponse.json({
      data: {
        id: settings._id,
        notifyLkSenderId: settings.notifyLkSenderId,
        isActive: settings.isActive,
        updatedAt: settings.updatedAt
      }
    })
  } catch (error) {
    console.error("Error saving SMS settings:", error)
    return NextResponse.json(
      { error: "Failed to save SMS settings" },
      { status: 500 }
    )
  }
}
