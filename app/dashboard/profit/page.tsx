"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar as CalendarIcon, RefreshCw, Download, BarChart, Package, TrendingUp, FileText, FileDown, Image as ImageIcon } from "lucide-react"
import { DateRange } from "react-day-picker"
import { format, subDays, startOfDay, endOfDay } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { ProfitSummary } from "./components/profit-summary"
import { ProfitTable, ProductProfit } from "./components/profit-table"
import { ProfitChart } from "./components/profit-chart"
import { formatCurrency, formatCurrencyForPdf } from "@/lib/currency"
import { useApi } from "@/hooks/use-api"
import { exportToCsv, exportToPdf, exportChartAsImage } from "@/lib/export-utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type TimeRange = {
  label: string
  value: string
  getDateRange: () => { from: Date; to: Date }
}

const PERIODS: TimeRange[] = [
  {
    value: "today",
    label: "Today",
    getDateRange: () => ({
      from: startOfDay(new Date()),
      to: endOfDay(new Date()),
    }),
  },
  {
    value: "yesterday",
    label: "Yesterday",
    getDateRange: () => {
      const yesterday = subDays(new Date(), 1)
      return {
        from: startOfDay(yesterday),
        to: endOfDay(yesterday),
      }
    },
  },
  {
    value: "week",
    label: "Last 7 Days",
    getDateRange: () => ({
      from: subDays(new Date(), 7),
      to: new Date(),
    }),
  },
  {
    value: "month",
    label: "This Month",
    getDateRange: () => {
      const now = new Date()
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1),
        to: now,
      }
    },
  },
  {
    value: "year",
    label: "This Year",
    getDateRange: () => {
      const now = new Date()
      return {
        from: new Date(now.getFullYear(), 0, 1),
        to: now,
      }
    },
  },
  {
    value: "custom",
    label: "Custom Range",
    getDateRange: () => ({
      from: subDays(new Date(), 30),
      to: new Date(),
    }),
  },
]

export default function ProfitPage() {
  const [period, setPeriod] = useState(PERIODS[0].value)
  const [activeTab, setActiveTab] = useState("summary")
  const [date, setDate] = useState<DateRange | undefined>({
    from: PERIODS[0].getDateRange().from,
    to: PERIODS[0].getDateRange().to,
  })

  // Format dates for API
  const formatDate = (date: Date | undefined) => {
    return date ? format(date, "yyyy-MM-dd") : ""
  }

  // Build API URL with query params
  const buildApiUrl = () => {
    const params = new URLSearchParams()
    params.append("period", period)
    
    if (period === "custom" && date?.from && date?.to) {
      params.append("startDate", formatDate(date.from))
      params.append("endDate", formatDate(date.to))
    } else {
      const periodData = PERIODS.find(p => p.value === period)
      if (periodData) {
        const range = periodData.getDateRange()
        params.append("startDate", formatDate(range.from))
        params.append("endDate", formatDate(range.to))
      }
    }
    
    return `/api/profit?${params.toString()}`
  }
  
  // Handle period change
  const handlePeriodChange = (value: string) => {
    setPeriod(value)
    if (value !== 'custom') {
      const periodData = PERIODS.find(p => p.value === value)
      if (periodData) {
        setDate(periodData.getDateRange())
      }
    }
  }

  const {
    data: profitData,
    loading,
    refetch,
  } = useApi<{
    summary: {
      totalSales: number
      totalCost: number
      totalProfit: number
      profitMargin: number
      totalItemsSold: number
      startDate: string
      endDate: string
    }
    products: ProductProfit[]
    chartData: Array<{
      date: string
      revenue: number
      cost: number
      profit: number
    }>
  }>(buildApiUrl())

  // Refetch when period or date changes
  useEffect(() => {
    refetch(buildApiUrl())
  }, [period, date])

  const handleExport = (type: 'csv' | 'pdf' | 'image' = 'csv') => {
    if (!profitData) return

    const { summary, products, chartData } = profitData
    const dateRange = `Profit_Report_${format(date?.from || new Date(), 'yyyy-MM-dd')}_to_${format(date?.to || new Date(), 'yyyy-MM-dd')}`

    try {
      if (type === 'csv') {
        // Export summary as CSV
        const summaryData = [{
          'Total Sales': `$${summary.totalSales.toFixed(2)}`,
          'Total Cost': `$${summary.totalCost.toFixed(2)}`,
          'Total Profit': `$${summary.totalProfit.toFixed(2)}`,
          'Profit Margin': `${summary.profitMargin.toFixed(2)}%`,
          'Items Sold': summary.totalItemsSold,
          'Start Date': format(new Date(summary.startDate), 'PPpp'),
          'End Date': format(new Date(summary.endDate), 'PPpp')
        }]
        
        exportToCsv(
          `${dateRange}_Summary`,
          summaryData,
          ['Total Sales', 'Total Cost', 'Total Profit', 'Profit Margin', 'Items Sold', 'Start Date', 'End Date']
        )
      } else if (type === 'pdf') {
        // Prepare data for PDF export
        const columns = [
          { header: 'Product', dataKey: 'name', width: 40 },
          { header: 'Qty', dataKey: 'quantity', width: 20 },
          { header: 'Total Sales (Php)', dataKey: 'totalSales', width: 30 },
          { header: 'Total Cost (Php)', dataKey: 'totalCost', width: 30 },
          { header: 'Profit (Php)', dataKey: 'profit', width: 30 },
          { header: 'Margin %', dataKey: 'profitMargin', width: 20 }
        ]
        
        const tableData = products.map(product => ({
          name: product.name,
          quantity: product.quantity.toString(),
          totalSales: formatCurrencyForPdf(product.totalSales),
          totalCost: formatCurrencyForPdf(product.totalCost),
          profit: formatCurrencyForPdf(product.profit),
          profitMargin: ((product.profit / (product.totalSales || 1)) * 100).toFixed(2)
        }))
        
        exportToPdf(
          dateRange,
          `Profit Report (${format(new Date(summary.startDate), 'PP')} - ${format(new Date(summary.endDate), 'PP')})`,
          tableData,
          columns,
          'L' // Landscape orientation for better fit
        )
      } else if (type === 'image') {
        // Export chart as image
        exportChartAsImage('profit-chart', `${dateRange}_Chart`)
      }
    } catch (error) {
      console.error('Export failed:', error)
      alert('Failed to export data. Please try again.')
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profit Analytics</h1>
          <p className="text-muted-foreground">
            Track your business profitability over time
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={loading}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Export Options</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleExport('csv')}>
                <FileText className="mr-2 h-4 w-4" />
                <span>Export as CSV</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('pdf')}>
                <FileDown className="mr-2 h-4 w-4" />
                <span>Export as PDF</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => handleExport('image')}
                disabled={activeTab !== 'summary' && activeTab !== 'chart'}
              >
                <ImageIcon className="mr-2 h-4 w-4" />
                <span>Export Chart as Image</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="space-y-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium leading-none">Period</label>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                  {PERIODS.map((p) => (
                    <Button
                      key={p.value}
                      variant={period === p.value ? "default" : "outline"}
                      size="sm"
                      className="justify-start"
                      onClick={() => handlePeriodChange(p.value)}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>
              
              {period === "custom" && (
                <div className="flex-1">
                  <label className="text-sm font-medium leading-none">Date Range</label>
                  <div className="grid gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="date"
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date?.from ? (
                            date.to ? (
                              <>
                                {format(date.from, "MMM dd, y")} - {" "}
                                {format(date.to, "MMM dd, y")}
                              </>
                            ) : (
                              format(date.from, "MMM dd, y")
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={date?.from}
                          selected={date}
                          onSelect={setDate}
                          numberOfMonths={2}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="summary">
              <BarChart className="h-4 w-4 mr-2" />
              Summary
            </TabsTrigger>
            <TabsTrigger value="products">
              <Package className="h-4 w-4 mr-2" />
              Products
            </TabsTrigger>
            <TabsTrigger value="chart">
              <TrendingUp className="h-4 w-4 mr-2" />
              Trends
            </TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="space-y-4">
            <ProfitSummary 
              summary={profitData?.summary || {
                totalSales: 0,
                totalCost: 0,
                totalProfit: 0,
                profitMargin: 0,
                totalItemsSold: 0
              }} 
              loading={loading} 
            />
            <div id="profit-chart">
              <ProfitChart 
                data={profitData?.chartData || []} 
                loading={loading} 
              />
            </div>
          </TabsContent>

          <TabsContent value="products">
            <Card>
              <CardHeader>
                <CardTitle>Profit by Product</CardTitle>
                <CardDescription>
                  Detailed breakdown of profits by product
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProfitTable 
                  products={profitData?.products || []} 
                  loading={loading} 
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="chart">
            <Card>
              <CardHeader>
                <CardTitle>Profit Trends</CardTitle>
                <CardDescription>
                  Visual representation of profit trends over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProfitChart 
                  data={profitData?.chartData || []} 
                  loading={loading} 
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
