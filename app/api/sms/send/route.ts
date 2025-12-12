import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import dbConnect from "@/lib/mongodb"
import SmsLog from "@/lib/models/SmsLog"
import SmsSettings from "@/lib/models/SmsSettings"

// Notify.lk API configuration
const NOTIFY_LK_API_URL = "https://app.notify.lk/api/v1/send"

export async function POST(request: Request) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    // Get SMS settings from database
    const smsSettings = await SmsSettings.findOne({})
    
    if (!smsSettings || !smsSettings.isActive) {
      return NextResponse.json(
        { error: "SMS service is not configured or disabled" },
        { status: 400 }
      )
    }

    const { message, phoneNumbers } = await request.json()

    if (!message || !phoneNumbers?.length) {
      return NextResponse.json(
        { error: "Message and at least one phone number are required" },
        { status: 400 }
      )
    }

    // Get the username from the session or use 'system' as fallback
    const username = session.user?.name || session.user?.email || 'system'
    
    // Create SMS log
    const smsLog = new SmsLog({
      message,
      recipients: phoneNumbers.map((phone: string) => ({
        phone,
        status: "pending",
      })),
      totalRecipients: phoneNumbers.length,
      sentBy: username,
      senderId: smsSettings.notifyLkSenderId || 'NanoPOS',
    })

    await smsLog.save()

    // Send SMS to each recipient
    const results = await Promise.allSettled(
      phoneNumbers.map(async (phone: string) => {
        try {
          // Format phone number (remove any non-digit characters and ensure it starts with 94)
          const formattedPhone = phone.replace(/\D/g, "").replace(/^0/, "94")
          
          const response = await fetch(NOTIFY_LK_API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json"
            },
            body: JSON.stringify({
              user_id: smsSettings.notifyLkUserId,
              api_key: smsSettings.notifyLkApiKey,
              sender_id: smsSettings.notifyLkSenderId || 'NanoPOS',
              to: formattedPhone,
              message: message,
            }),
          })

          const data = await response.json()

          if (data.status === "success") {
            smsLog.successfulSends += 1
            return {
              phone,
              status: "sent",
              messageId: data.data.message_id,
            }
          } else {
            smsLog.failedSends += 1
            return {
              phone,
              status: "failed",
              error: data.message || "Failed to send SMS",
            }
          }
        } catch (error) {
          smsLog.failedSends += 1
          return {
            phone,
            status: "failed",
            error: error instanceof Error ? error.message : "Unknown error",
          }
        }
      })
    )

    // Update recipients with results
    smsLog.recipients = results.map((result, index) => ({
      phone: phoneNumbers[index],
      ...(result.status === "fulfilled" ? result.value : { status: "failed", error: "Unknown error" }),
    }))

    await smsLog.save()

    return NextResponse.json({
      success: true,
      message: `SMS sent to ${smsLog.successfulSends} out of ${smsLog.totalRecipients} recipients`,
      logId: smsLog._id,
    })
  } catch (error) {
    console.error("Error sending SMS:", error)
    return NextResponse.json(
      { error: "Failed to send SMS" },
      { status: 500 }
    )
  }
}
