import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import dbConnect from "@/lib/mongodb"
import SmsSettings from "@/lib/models/SmsSettings"

const NOTIFY_LK_STATUS_URL = "https://app.notify.lk/api/v1/status"

export async function GET() {
  try {
    const session = await getServerSession()
    if (!session?.user?.email) {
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

    // Fetch account status and balance from Notify.lk
    const response = await fetch(`${NOTIFY_LK_STATUS_URL}?user_id=${encodeURIComponent(smsSettings.notifyLkUserId)}&api_key=${encodeURIComponent(smsSettings.notifyLkApiKey)}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
    })

    let data;
    try {
      data = await response.json();
    } catch (error) {
      console.error('Error parsing balance response:', error);
      throw new Error('Invalid response from Notify.lk API');
    }

    if (response.status !== 200) {
      console.error('Notify.lk API error:', {
        status: response.status,
        statusText: response.statusText,
        data
      });
      throw new Error(data?.message || `Failed to fetch balance: ${response.statusText}`);
    }

    // Extract balance from response
    const balance = data.data?.acc_balance;
    const isActive = data.data?.active;
    const currency = 'LKR'; // Notify.lk balance is always in LKR

    if (balance === undefined) {
      console.error('Unexpected balance response format:', data);
      throw new Error('Unexpected response format from Notify.lk');
    }

    if (!isActive) {
      throw new Error('Notify.lk account is not active');
    }

    return NextResponse.json({
      balance,
      currency,
      lastUpdated: new Date().toISOString()
    })

  } catch (error) {
    console.error("Error fetching SMS balance:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch SMS balance" },
      { status: 500 }
    )
  }
}
