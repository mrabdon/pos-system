import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Sale from "@/lib/models/Sale"
import Product from "@/lib/models/Product"
import Category from "@/lib/models/Category"
import { verifyJWT } from "@/lib/jwt-middleware"

export async function GET(request: NextRequest) {
  try {
    // Verify JWT token
    const authResult = await verifyJWT(request)
    if (authResult.error) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    await dbConnect()

    const { searchParams } = new URL(request.url)
    const period = searchParams.get("period") || "today"
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    // Calculate date range based on period
    let start, end
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    switch (period) {
      case "today":
        start = today
        end = new Date(today)
        end.setDate(end.getDate() + 1)
        break
      case "yesterday":
        start = new Date(today)
        start.setDate(start.getDate() - 1)
        end = today
        break
      case "week":
        start = new Date(today)
        start.setDate(start.getDate() - 7)
        end = new Date(today)
        end.setDate(end.getDate() + 1)
        break
      case "month":
        start = new Date(today)
        start.setMonth(start.getMonth() - 1)
        end = new Date(today)
        end.setDate(end.getDate() + 1)
        break
      case "year":
        start = new Date(today)
        start.setFullYear(start.getFullYear() - 1)
        end = new Date(today)
        end.setDate(end.getDate() + 1)
        break
      default:
        if (startDate && endDate) {
          start = new Date(startDate)
          end = new Date(endDate)
          end.setDate(end.getDate() + 1)
        } else {
          start = today
          end = new Date(today)
          end.setDate(end.getDate() + 1)
        }
    }

    // Get sales for the period
    const sales = await Sale.find({
      createdAt: { $gte: start, $lt: end },
      status: "completed"
    }).populate("items.productId").lean()

    // Calculate profit data
    let totalSales = 0
    let totalCost = 0
    const productProfits = new Map()

    for (const sale of sales) {
      totalSales += sale.totalAmount

      for (const item of sale.items) {
        const product = item.productId
        if (product) {
          const itemCost = product.costPrice * item.quantity
          const itemProfit = (item.price - product.costPrice) * item.quantity
          
          totalCost += itemCost

          // Track profit by product
          if (productProfits.has(product._id.toString())) {
            const existing = productProfits.get(product._id.toString())
            existing.quantity += item.quantity
            existing.profit += itemProfit
          } else {
            productProfits.set(product._id.toString(), {
              name: product.name,
              quantity: item.quantity,
              profit: itemProfit,
              profitMargin: product.costPrice > 0 ? ((item.price - product.costPrice) / item.price) * 100 : 0
            })
          }
        }
      }
    }

    const totalProfit = totalSales - totalCost
    const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0

    // Get top products by profit
    const topProducts = Array.from(productProfits.values())
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 10)

    return NextResponse.json({
      summary: {
        totalSales,
        totalCost,
        totalProfit,
        profitMargin
      },
      products: topProducts
    })
  } catch (error) {
    console.error("Error fetching profit data:", error)
    return NextResponse.json({ error: "Failed to fetch profit data" }, { status: 500 })
  }
} 