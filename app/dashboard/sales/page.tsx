"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Search,
  Eye,
  RefreshCw,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Calendar,
  Filter,
  Download,
  Receipt,
} from "lucide-react"
import { useApi, apiCall } from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"

interface Sale {
  _id: string
  saleNumber: string
  customerId?: { name: string; phone: string }
  items: Array<{
    productId: { name: string; sku: string }
    quantity: number
    unitPrice: number
    total: number
  }>
  subtotal: number
  totalTax: number
  totalDiscount: number
  totalAmount: number
  payments: Array<{
    method: string
    amount: number
    status: string
  }>
  status: "completed" | "pending" | "refunded" | "cancelled"
  cashierId: { name: string }
  createdAt: string
  notes?: string
}

export default function SalesPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [statsPeriod, setStatsPeriod] = useState<"today" | "yesterday" | "week" | "month" | "quarter" | "all">("today")
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)

  const { toast } = useToast()

  // Fetch sales from API
  const {
    data: salesData,
    loading: salesLoading,
    refetch: refetchSales,
  } = useApi<{
    sales: Sale[]
    pagination: {
      page: number
      limit: number
      total: number
      pages: number
    }
  }>(`/api/sales?search=${searchTerm}&status=${statusFilter}&dateFilter=${statsPeriod}`)

  const sales = salesData?.sales || []
  
  // Update dateFilter when statsPeriod changes
  const handlePeriodChange = (period: typeof statsPeriod) => {
    setStatsPeriod(period)
    // The API call will automatically refetch with the new period
  }

  // Helper function to safely format numbers
  const safeToFixed = (value: number | undefined | null, decimals: number = 2): string => {
    if (value === undefined || value === null || isNaN(value)) {
      return "0.00"
    }
    return Number(value).toFixed(decimals)
  }

  // Helper function to safely get numeric value
  const safeNumber = (value: number | undefined | null): number => {
    if (value === undefined || value === null || isNaN(value)) {
      return 0
    }
    return Number(value)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default"
      case "pending":
        return "secondary"
      case "refunded":
        return "destructive"
      case "cancelled":
        return "outline"
      default:
        return "default"
    }
  }

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case "cash":
        return "💵"
      case "card":
        return "💳"
      case "mobile":
        return "📱"
      case "bank_transfer":
        return "🏦"
      default:
        return "💳"
    }
  }

  const handleRefund = async (saleId: string) => {
    if (!confirm("Are you sure you want to process a refund for this sale?")) return

    try {
      const { error } = await apiCall(`/api/sales/${saleId}`, {
        method: "PUT",
        body: JSON.stringify({ status: "refunded" }),
      })

      if (error) {
        throw new Error(error)
      }

      toast({
        title: "Success",
        description: "Refund processed successfully!",
      })

      refetchSales()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process refund",
        variant: "destructive",
      })
    }
  }

  // Print receipt functionality
  const handlePrintReceipt = (sale: Sale) => {
    try {
      // Create a new window for printing
      const printWindow = window.open('', '_blank', 'width=400,height=600')
      
      if (!printWindow) {
        toast({
          title: "Error",
          description: "Please allow popups to print receipts",
          variant: "destructive",
        })
        return
      }

      // Format the receipt HTML
      const receiptHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Receipt - ${sale.saleNumber}</title>
          <style>
            body {
              font-family: 'Courier New', monospace;
              margin: 0;
              padding: 20px;
              max-width: 300px;
              margin: 0 auto;
            }
            .header {
              text-align: center;
              margin-bottom: 20px;
              border-bottom: 1px dashed #000;
              padding-bottom: 10px;
            }
            .store-name {
              font-size: 18px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            .store-info {
              font-size: 12px;
              color: #666;
              margin-bottom: 3px;
            }
            .sale-info {
              margin-bottom: 15px;
              font-size: 12px;
            }
            .sale-info-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 3px;
            }
            .items {
              margin-bottom: 15px;
            }
            .item-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 5px;
              border-bottom: 1px dotted #ccc;
              padding-bottom: 5px;
            }
            .item-details {
              flex: 1;
            }
            .item-name {
              font-weight: bold;
              font-size: 13px;
            }
            .item-sku {
              font-size: 11px;
              color: #666;
            }
            .item-qty {
              font-size: 12px;
              color: #666;
            }
            .item-price {
              text-align: right;
              font-weight: bold;
              font-size: 13px;
            }
            .totals {
              margin-bottom: 15px;
              font-size: 13px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 3px;
            }
            .grand-total {
              font-weight: bold;
              font-size: 16px;
              border-top: 2px solid #000;
              padding-top: 5px;
              margin-top: 5px;
            }
            .payment-info {
              margin-bottom: 15px;
              font-size: 12px;
            }
            .footer {
              text-align: center;
              font-size: 11px;
              color: #666;
              border-top: 1px dashed #000;
              padding-top: 10px;
              margin-top: 20px;
            }
            @media print {
              body {
                margin: 0;
                padding: 10px;
              }
              @page {
                margin: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="store-name">RGO BATSTATE-U</div>
            <div class="store-info">ALANGILAN</div>
            <div class="store-info">BATANGAS CITY</div>
            <div class="store-info">(123) 456-7890</div>
            <div class="store-info"></div>
          </div>
          
          <div class="sale-info">
            <div class="sale-info-row">
              <span>Receipt #:</span>
              <span>${sale.saleNumber}</span>
            </div>
            <div class="sale-info-row">
              <span>Date:</span>
              <span>${new Date(sale.createdAt).toLocaleDateString()}</span>
            </div>
            <div class="sale-info-row">
              <span>Time:</span>
              <span>${new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="sale-info-row">
              <span>Cashier:</span>
              <span>${sale.cashierId?.name || "Unknown"}</span>
            </div>
            <div class="sale-info-row">
              <span>Customer:</span>
              <span>${sale.customerId?.name || "Walk-in Customer"}</span>
            </div>
          </div>
          
          <div class="items">
            ${sale.items?.map(item => `
              <div class="item-row">
                <div class="item-details">
                  <div class="item-name">${item.productId?.name || "Unknown"}</div>
                  <div class="item-sku">${item.productId?.sku ? `SKU: ${item.productId.sku}` : ''}</div>
                  <div class="item-qty">${item.quantity} × Php ${safeToFixed(item.unitPrice)}</div>
                </div>
                <div class="item-price">Php ${safeToFixed(item.total)}</div>
              </div>
            `).join('')}
          </div>
          
          <div class="totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>Php ${safeToFixed(sale.subtotal)}</span>
            </div>
            ${sale.totalTax > 0 ? `
              <div class="total-row">
                <span>Tax:</span>
                <span>Php ${safeToFixed(sale.totalTax)}</span>
              </div>
            ` : ''}
            ${sale.totalDiscount > 0 ? `
              <div class="total-row">
                <span>Discount:</span>
                <span style="color: green;">-Php ${safeToFixed(sale.totalDiscount)}</span>
              </div>
            ` : ''}
            <div class="total-row grand-total">
              <span>TOTAL:</span>
              <span>Php ${safeToFixed(sale.totalAmount)}</span>
            </div>
          </div>
          
          <div class="payment-info">
            <div class="sale-info-row">
              <span>Payment:</span>
              <span class="capitalize">${sale.payments?.[0]?.method || "Cash"}</span>
            </div>
            <div class="sale-info-row">
              <span>Status:</span>
              <span class="capitalize">${sale.status}</span>
            </div>
          </div>
          
          <div class="footer">
            <div>Thank you for your purchase!</div>
            <div>Items cannot be returned without original receipt</div>
            <div style="margin-top: 10px;">www.yourstore.com</div>
            <div>contact@yourstore.com</div>
          </div>
          
          <script>
            // Auto-print when the window loads
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
              
              // Close the window after printing (optional)
              window.onafterprint = function() {
                setTimeout(function() {
                  window.close();
                }, 1000);
              };
            };
          </script>
        </body>
        </html>
      `

      // Write the receipt HTML to the new window
      printWindow.document.open()
      printWindow.document.write(receiptHTML)
      printWindow.document.close()

      toast({
        title: "Printing Receipt",
        description: "Opening receipt for printing...",
      })
    } catch (error) {
      console.error("Error printing receipt:", error)
      toast({
        title: "Error",
        description: "Failed to print receipt",
        variant: "destructive",
      })
    }
  }

  // Export functionality
  const handleExport = () => {
    try {
      const csvHeaders = [
        "Sale Number",
        "Customer Name",
        "Customer Phone",
        "Items Count",
        "Subtotal",
        "Tax",
        "Discount",
        "Total Amount",
        "Payment Method",
        "Status",
        "Cashier",
        "Date",
        "Time"
      ]

      const csvData = sales.map(sale => [
        sale.saleNumber || "",
        sale.customerId?.name || "Walk-in Customer",
        sale.customerId?.phone || "N/A",
        sale.items?.length || 0,
        safeToFixed(sale.subtotal),
        safeToFixed(sale.totalTax),
        safeToFixed(sale.totalDiscount),
        safeToFixed(sale.totalAmount),
        sale.payments?.[0]?.method || "cash",
        sale.status || "",
        sale.cashierId?.name || "Unknown",
        new Date(sale.createdAt).toLocaleDateString(),
        new Date(sale.createdAt).toLocaleTimeString()
      ])

      const csvContent = [
        csvHeaders.join(","),
        ...csvData.map(row => row.map(cell => `"${cell}"`).join(","))
      ].join("\n")

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      const url = URL.createObjectURL(blob)
      link.setAttribute("href", url)
      link.setAttribute("download", `sales_export_${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast({
        title: "Success",
        description: "Sales data exported successfully!",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export sales data",
        variant: "destructive",
      })
    }
  }

  // Get sales for the current period (already filtered by the backend)
  const getSalesByPeriod = (period: typeof statsPeriod) => {
    // The filtering is now handled by the backend
    return sales
  }

  // Calculate stats from sales data with safe number handling
  const periodSales = getSalesByPeriod(statsPeriod)
  // Filter out refunded sales from revenue calculation
const periodRevenue = periodSales.reduce((sum, sale) => {
  if (sale.status === "refunded") {
    return sum // Don't add refunded sales to revenue
  }
  return sum + safeNumber(sale.totalAmount)
}, 0)

// Count only completed sales (not refunded or cancelled)
const salesCount = periodSales.filter(sale => 
  sale.status === "completed" || sale.status === "pending"
).length

const averageSale = salesCount > 0 ? periodRevenue / salesCount : 0
const pendingSales = periodSales.filter(sale => sale.status === "pending").length

// Also update the sales count display to be more accurate:
const completedSalesCount = periodSales.filter(sale => sale.status === "completed").length

  
  
  console.log('Calculated stats:', {
    period: statsPeriod,
    salesCount,
    periodRevenue,
    averageSale,
    pendingSales
  })

  if (salesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading sales...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sales Management</h1>
          <p className="text-muted-foreground">Track and manage all sales transactions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Period Selector */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Sales Overview</h2>
        <div className="flex gap-2">
          {(['today', 'yesterday', 'week', 'month', 'quarter', 'all'] as const).map((period) => (
            <Button
              key={period}
              variant={statsPeriod === period ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatsPeriod(period)}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {statsPeriod === 'today' ? "Today's" : 
               statsPeriod === 'yesterday' ? "Yesterday's" : 
               statsPeriod === 'week' ? "This Week's" : 
               statsPeriod === 'month' ? "This Month's" : 
               statsPeriod === 'quarter' ? "Last 3 Months" : 
               "Total"} Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Php {safeToFixed(periodRevenue)}</div>
            <p className="text-xs text-muted-foreground">From {salesCount} transactions</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sales Count</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{salesCount}</div>
            <p className="text-xs text-muted-foreground">
              {statsPeriod === 'today' ? "Today's" : 
               statsPeriod === 'yesterday' ? "Yesterday's" : 
               statsPeriod === 'week' ? "This week's" : 
               statsPeriod === 'month' ? "This month's" : 
               statsPeriod === 'quarter' ? "Last 3 months" : 
               "Total"} completed transactions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Sale</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Php {safeToFixed(averageSale)}</div>
            <p className="text-xs text-muted-foreground">Per transaction</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Sales</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingSales}</div>
            <p className="text-xs text-muted-foreground">Awaiting completion</p>
          </CardContent>
        </Card>
      </div>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Transactions</CardTitle>
          <CardDescription>All sales transactions and their details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by sale number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statsPeriod} onValueChange={(value) => handlePeriodChange(value as any)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="quarter">Last 3 Months</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Cashier</TableHead>
                <TableHead>Date/Time</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.length > 0 ? (
                sales.map((sale) => (
                  <TableRow key={sale._id}>
                    <TableCell className="font-medium">{sale.saleNumber}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{sale.customerId?.name || "Walk-in Customer"}</div>
                        <div className="text-sm text-muted-foreground">{sale.customerId?.phone || "N/A"}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {sale.items?.length || 0} item{(sale.items?.length || 0) > 1 ? "s" : ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">Php {safeToFixed(sale.totalAmount)}</div>
                      {safeNumber(sale.totalDiscount) > 0 && (
                        <div className="text-sm text-green-600">Php {safeToFixed(sale.totalDiscount)} discount</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span>{getPaymentMethodIcon(sale.payments?.[0]?.method || "cash")}</span>
                        <span className="capitalize">{sale.payments?.[0]?.method || "cash"}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusColor(sale.status)}>{sale.status}</Badge>
                    </TableCell>
                    <TableCell>{sale.cashierId?.name || "Unknown"}</TableCell>
                    <TableCell>
                      <div>
                        <div className="text-sm">{new Date(sale.createdAt).toLocaleDateString()}</div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(sale.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline" onClick={() => setSelectedSale(sale)}>
                              <Eye className="h-3 w-3" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Sale Details - {sale.saleNumber}</DialogTitle>
                              <DialogDescription>Complete transaction information</DialogDescription>
                            </DialogHeader>
                            {selectedSale && (
                              <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div className="bg-blue-50 p-4 rounded-lg">
                                    <h4 className="font-medium mb-3 text-blue-800">Customer Information</h4>
                                    <div className="space-y-2">
                                      <p className="flex justify-between">
                                        <span className="text-muted-foreground">Name:</span>
                                        <span className="font-medium">{selectedSale.customerId?.name || "Walk-in Customer"}</span>
                                      </p>
                                      <p className="flex justify-between">
                                        <span className="text-muted-foreground">Phone:</span>
                                        <span className="font-medium">{selectedSale.customerId?.phone || "N/A"}</span>
                                      </p>
                                    </div>
                                  </div>
                                  <div className="bg-green-50 p-4 rounded-lg">
                                    <h4 className="font-medium mb-3 text-green-800">Sale Information</h4>
                                    <div className="space-y-2">
                                      <p className="flex justify-between">
                                        <span className="text-muted-foreground">Date:</span>
                                        <span className="font-medium">{new Date(selectedSale.createdAt).toLocaleDateString()}</span>
                                      </p>
                                      <p className="flex justify-between">
                                        <span className="text-muted-foreground">Time:</span>
                                        <span className="font-medium">{new Date(selectedSale.createdAt).toLocaleTimeString()}</span>
                                      </p>
                                      <p className="flex justify-between">
                                        <span className="text-muted-foreground">Cashier:</span>
                                        <span className="font-medium">{selectedSale.cashierId?.name || "Unknown"}</span>
                                      </p>
                                      <p className="flex justify-between">
                                        <span className="text-muted-foreground">Payment:</span>
                                        <span className="font-medium capitalize">{selectedSale.payments?.[0]?.method || "cash"}</span>
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <h4 className="font-medium mb-4">Items ({selectedSale.items?.length || 0})</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-64 overflow-y-auto">
                                    {selectedSale.items?.map((item, index) => (
                                      <div key={index} className="border rounded-lg p-3 bg-gray-50 hover:bg-gray-100 transition-colors">
                                        <div className="space-y-2">
                                          <div>
                                            <div className="font-medium text-sm truncate" title={item.productId?.name || "Unknown Product"}>
                                              {item.productId?.name || "Unknown Product"}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                              SKU: {item.productId?.sku || "N/A"}
                                            </div>
                                          </div>
                                          <div className="flex justify-between items-center text-sm">
                                            <span className="text-muted-foreground">Qty:</span>
                                            <span className="font-medium">{safeNumber(item.quantity)}</span>
                                          </div>
                                          <div className="flex justify-between items-center text-sm">
                                            <span className="text-muted-foreground">Unit:</span>
                                            <span className="font-medium">Php {safeToFixed(item.unitPrice)}</span>
                                          </div>
                                          <div className="flex justify-between items-center text-sm border-t pt-2">
                                            <span className="font-medium">Total:</span>
                                            <span className="font-bold text-blue-600">Php {safeToFixed(item.total)}</span>
                                          </div>
                                        </div>
                                      </div>
                                    )) || []}
                                  </div>
                                  {(!selectedSale.items || selectedSale.items.length === 0) && (
                                    <div className="text-center py-8 text-muted-foreground">
                                      <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                      <p>No items found</p>
                                    </div>
                                  )}
                                </div>

                                <div className="bg-gray-50 p-4 rounded-lg">
                                  <h4 className="font-medium mb-4 text-gray-800">Order Summary</h4>
                                  <div className="space-y-3">
                                    <div className="flex justify-between text-sm">
                                      <span className="text-muted-foreground">Subtotal:</span>
                                      <span className="font-medium">Php {safeToFixed(selectedSale.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                      <span className="text-muted-foreground">Tax:</span>
                                      <span className="font-medium">Php {safeToFixed(selectedSale.totalTax)}</span>
                                    </div>
                                    {safeNumber(selectedSale.totalDiscount) > 0 && (
                                      <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Discount:</span>
                                        <span className="font-medium text-green-600">Php {safeToFixed(selectedSale.totalDiscount)}</span>
                                      </div>
                                    )}
                                    <div className="border-t pt-3">
                                      <div className="flex justify-between">
                                        <span className="font-bold text-lg">Total:</span>
                                        <span className="font-bold text-lg text-blue-600">Php {safeToFixed(selectedSale.totalAmount)}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex gap-2">
                                  <Button 
                                    variant="outline" 
                                    className="flex-1"
                                    onClick={() => selectedSale && handlePrintReceipt(selectedSale)}
                                  >
                                    <Receipt className="h-4 w-4 mr-2" />
                                    Print Receipt
                                  </Button>
                                  {selectedSale.status === "completed" && (
                                    <Button
                                      variant="outline"
                                      className="flex-1"
                                      onClick={() => handleRefund(selectedSale._id)}
                                    >
                                      <RefreshCw className="h-4 w-4 mr-2" />
                                      Process Refund
                                    </Button>
                                  )}
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                        {sale.status === "completed" && (
                          <Button size="sm" variant="outline" onClick={() => handleRefund(sale._id)}>
                            <RefreshCw className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-muted-foreground">No sales found</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}