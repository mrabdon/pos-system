import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Sale from "@/lib/models/Sale"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { addDays, format, parseISO, startOfDay, endOfDay, eachDayOfInterval, differenceInDays } from "date-fns"

// Helper function to aggregate sales data by time period
async function getSalesDataByTimeRange(startDate: Date, endDate: Date) {
  const days = differenceInDays(endDate, startDate) + 1
  const groupByMonth = days > 30
  
  // Create date groups based on the time range
  let dateGroups: { start: Date; end: Date; key: string }[] = []
  
  if (groupByMonth) {
    // Group by month
    let current = new Date(startDate.getFullYear(), startDate.getMonth(), 1)
    while (current <= endDate) {
      const monthStart = new Date(current.getFullYear(), current.getMonth(), 1)
      const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0)
      const end = monthEnd > endDate ? endDate : monthEnd
      
      dateGroups.push({
        start: monthStart,
        end: end,
        key: format(monthStart, 'MMM yyyy')
      })
      
      current = new Date(current.getFullYear(), current.getMonth() + 1, 1)
    }
  } else if (days > 1) {
    // Group by day
    dateGroups = eachDayOfInterval({ start: startDate, end: endDate }).map(date => ({
      start: startOfDay(date),
      end: endOfDay(date),
      key: format(date, 'MMM dd')
    }))
  } else {
    // Single day - group by hour
    for (let hour = 0; hour < 24; hour++) {
      const hourStart = new Date(startDate)
      hourStart.setHours(hour, 0, 0, 0)
      const hourEnd = new Date(hourStart)
      hourEnd.setHours(hour, 59, 59, 999)
      
      dateGroups.push({
        start: hourStart,
        end: hourEnd,
        key: `${hour}:00`
      })
    }
  }
  
  // Fetch sales data for each date group
  const chartData = await Promise.all(
    dateGroups.map(async ({ start, end, key }) => {
      const sales = await Sale.find({
        status: 'completed',
        createdAt: { $gte: start, $lte: end }
      })
      .populate('items.productId', 'costPrice sellingPrice')
      
      // Calculate totals
      let revenue = 0
      let cost = 0
      
      sales.forEach(sale => {
        sale.items.forEach((item: any) => {
          const product = item.productId
          if (product) {
            revenue += item.quantity * (product.sellingPrice || 0)
            cost += item.quantity * (product.costPrice || 0)
          }
        })
      })
      
      const profit = revenue - cost
      
      return {
        date: key,
        revenue: parseFloat(revenue.toFixed(2)),
        cost: parseFloat(cost.toFixed(2)),
        profit: parseFloat(profit.toFixed(2))
      }
    })
  )
  
  return chartData
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const { searchParams } = new URL(request.url)
    const period = searchParams.get("period") || "today"
    const startDateParam = searchParams.get("startDate")
    const endDateParam = searchParams.get("endDate")

    let startDate = new Date()
    let endDate = new Date()

    // Set the time to start and end of the day
    startDate.setHours(0, 0, 0, 0)
    endDate.setHours(23, 59, 59, 999)

    // Adjust dates based on period
    if (period === "yesterday") {
      startDate = addDays(startDate, -1)
      endDate = addDays(endDate, -1)
    } else if (period === "week") {
      startDate = addDays(startDate, -7)
    } else if (period === "month") {
      startDate = new Date(startDate.getFullYear(), startDate.getMonth() - 1, 1)
    } else if (period === "year") {
      startDate = new Date(startDate.getFullYear() - 1, 0, 1)
    } else if (period === "custom" && startDateParam && endDateParam) {
      startDate = startOfDay(new Date(startDateParam))
      endDate = endOfDay(new Date(endDateParam))
    }

    // Get all sales in the date range with product details
    const sales = await Sale.find({
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    })
    .populate({
      path: 'items.productId',
      select: 'name costPrice sellingPrice',
      model: 'Product'
    })
    .lean()

    // Calculate profit metrics
    let totalSales = 0
    let totalCost = 0
    let totalProfit = 0
    let totalItemsSold = 0

    const profitByProduct: Record<string, {
      productId: string
      name: string
      quantity: number
      totalSales: number
      totalCost: number
      profit: number
      profitMargin: number
    }> = {}

    sales.forEach(sale => {
      sale.items.forEach((item: any) => {
        const product = item.productId
        if (!product) return
        
        const productId = product._id.toString()
        const productName = product.name || 'Unknown Product'
        const quantity = item.quantity
        const sellingPrice = product.sellingPrice || 0
        const costPrice = product.costPrice || 0
        const itemSales = quantity * sellingPrice
        const itemCost = quantity * costPrice
        const itemProfit = itemSales - itemCost
        
        // Update product-level totals
        if (!profitByProduct[productId]) {
          profitByProduct[productId] = {
            productId,
            name: productName,
            quantity: 0,
            totalSales: 0,
            totalCost: 0,
            profit: 0,
            profitMargin: 0
          }
        }
        
        // Update product-level metrics
        profitByProduct[productId].quantity += quantity
        profitByProduct[productId].totalSales += itemSales
        profitByProduct[productId].totalCost += itemCost
        profitByProduct[productId].profit += itemProfit
        profitByProduct[productId].profitMargin = 
          (profitByProduct[productId].profit / (profitByProduct[productId].totalSales || 1)) * 100
        
        // Update overall totals
        totalSales += itemSales
        totalCost += itemCost
        totalProfit += itemProfit
        totalItemsSold += quantity
      })
    })

    const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0
    
    // Get chart data from database
    const chartData = await getSalesDataByTimeRange(startDate, endDate)

    return NextResponse.json({
      summary: {
        totalSales: Number(totalSales.toFixed(2)),
        totalCost: Number(totalCost.toFixed(2)),
        totalProfit: Number(totalProfit.toFixed(2)),
        profitMargin: Number(profitMargin.toFixed(2)),
        totalItemsSold,
        startDate,
        endDate,
      },
      products: Object.values(profitByProduct).sort((a, b) => b.profit - a.profit),
      chartData,
    })
  } catch (error) {
    console.error("Error calculating profit:", error)
    return NextResponse.json(
      { error: "Failed to calculate profit" },
      { status: 500 }
    )
  }
}
