"use client"

import { useState, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Plus,
  Minus,
  Search,
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  FileText,
} from "lucide-react"
import { useApi, apiCall } from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"

interface InventoryItem {
  _id: string
  name: string
  sku: string
  currentStock: number
  minStockLevel: number
  maxStockLevel: number
  costPrice: number
  sellingPrice: number
  category: { name: string }
  updatedAt: string
}

interface StockMovement {
  _id: string
  productId: string
  productName: string
  sku: string
  type: "in" | "out" | "adjustment"
  quantity: number
  reason: string
  date: string
  user: string
  createdAt: string
  updatedAt: string
}

export default function InventoryPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [isAdjustmentDialogOpen, setIsAdjustmentDialogOpen] = useState(false)
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<InventoryItem | null>(null)
  const [adjustmentType, setAdjustmentType] = useState<"in" | "out" | "adjustment">("adjustment")
  const [adjustmentQuantity, setAdjustmentQuantity] = useState(0)
  const [adjustmentReason, setAdjustmentReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const startDateRef = useRef<HTMLInputElement>(null)
  const endDateRef = useRef<HTMLInputElement>(null)
  const categoryRef = useRef<HTMLSelectElement>(null)
  const statusRef = useRef<HTMLSelectElement>(null)
  const formatRef = useRef<HTMLSelectElement>(null)

  const { toast } = useToast()

  const handleGenerateReport = async () => {
    try {
      // Get form values using refs
      const startDate = startDateRef.current?.value || ''
      const endDate = endDateRef.current?.value || ''
      const category = categoryRef.current?.value || 'all'
      const status = statusRef.current?.value || 'all'
      const format = formatRef.current?.value || 'pdf'

      // Validate date range
      if (!startDate || !endDate) {
        throw new Error('Please select both start and end dates')
      }

      // Validate format selection
      if (!['pdf', 'excel', 'csv'].includes(format)) {
        throw new Error('Please select a valid report format')
      }

      // Show loading state
      setIsSubmitting(true)
      console.log('Sending request to generate report with format:', format);

      // Make API call to generate report
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'  // We'll handle the response as JSON
        },
        body: JSON.stringify({
          startDate,
          endDate,
          category,
          status,
          format,
          returnUrl: true  // Tell the server to return a URL instead of file
        }),
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to generate report');
      }
      
      // Parse the JSON response
      const result = await response.json();
      
      if (!result.url) {
        throw new Error('No URL returned from server');
      }
      
      console.log('Received file URL:', result.url);
      
      // Open the PDF in a new tab
      const newWindow = window.open(result.url, '_blank');
      
      if (!newWindow) {
        // If popup is blocked, create a temporary link for download
        const a = document.createElement('a');
        a.href = result.url;
        a.download = `inventory-report-${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup
        setTimeout(() => {
          document.body.removeChild(a);
        }, 100);
      }

      // Show success message
      toast({
        title: "Success",
        description: `Report downloaded successfully in ${format.toUpperCase()} format`,
      });

      // Close dialog after successful generation
      setIsReportDialogOpen(false);

    } catch (error) {
      console.error('Error generating report:', error);
      if (error instanceof Error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "An unexpected error occurred while generating the report",
          variant: "destructive",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  // Fetch inventory data
  const {
    data: inventoryData,
    loading: inventoryLoading,
    refetch: refetchInventory,
  } = useApi<{
    inventory: InventoryItem[]
    stats: {
      totalValue: number
      lowStockItems: number
      outOfStockItems: number
      totalProducts: number
    }
  }>(`/api/inventory?search=${searchTerm}`)

  // Fetch stock movements
  const { data: movementsData, refetch: refetchMovements } = useApi<{
    movements: StockMovement[]
  }>('/api/inventory/adjust')

  const inventory = inventoryData?.inventory || []
  const stats = inventoryData?.stats || { totalValue: 0, lowStockItems: 0, outOfStockItems: 0, totalProducts: 0 }
  const stockMovements = movementsData?.movements || []

  const getStockStatus = (current: number, min: number) => {
    if (current === 0) return { label: "Out of Stock", variant: "destructive" as const, icon: AlertTriangle }
    if (current <= min) return { label: "Low Stock", variant: "secondary" as const, icon: TrendingDown }
    return { label: "In Stock", variant: "default" as const, icon: TrendingUp }
  }

  const handleStockAdjustment = async () => {
    if (!selectedProduct || adjustmentQuantity < 0) {
      toast({
        title: "Invalid Input",
        description: "Please enter a valid quantity.",
        variant: "destructive",
      })
      return
    }

    if (!adjustmentReason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason for the adjustment.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const { data, error } = await apiCall("/api/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({
          productId: selectedProduct._id,
          type: adjustmentType,
          quantity: adjustmentQuantity,
          reason: adjustmentReason,
        }),
      })

      if (error) {
        throw new Error(error)
      }

      toast({
        title: "Success",
        description: `Stock adjusted successfully. New stock: ${data.newStock}`,
      })

      setIsAdjustmentDialogOpen(false)
      setSelectedProduct(null)
      setAdjustmentQuantity(0)
      setAdjustmentReason("")
      refetchInventory()
      refetchMovements()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to adjust stock",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatMovementDate = (date: string) => {
    const d = new Date(date)
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  }

  if (inventoryLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading inventory...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground">Track and manage your stock levels</p>
        </div>
        <div className="flex gap-2">
          {/* <Button variant="outline" onClick={() => setIsReportDialogOpen(true)}>
            <FileText className="h-4 w-4 mr-2" />
            Stock Report
          </Button> */}
          <Button onClick={() => setIsAdjustmentDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Stock Adjustment
          </Button>
        </div>
      </div>

      {/* Stock Adjustment Dialog */}
      <Dialog open={isAdjustmentDialogOpen} onOpenChange={setIsAdjustmentDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription>
              Select a product and adjust its stock quantity
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="product">Product</Label>
              <Select value={selectedProduct?.name || ''} onValueChange={(value) => {
                const product = inventory.find(p => p.name === value)
                setSelectedProduct(product || null)
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {inventory.map(product => (
                    <SelectItem key={product._id} value={product.name}>
                      {product.name} ({product.sku})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="type">Adjustment Type</Label>
              <Select value={adjustmentType} onValueChange={setAdjustmentType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select adjustment type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Add Stock</SelectItem>
                  <SelectItem value="out">Remove Stock</SelectItem>
                  <SelectItem value="adjustment">Adjust Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={adjustmentQuantity}
                onChange={(e) => setAdjustmentQuantity(Number(e.target.value))}
                disabled={!selectedProduct}
              />
            </div>
            <div>
              <Label htmlFor="reason">Reason</Label>
              <Input
                id="reason"
                value={adjustmentReason}
                onChange={(e) => setAdjustmentReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAdjustmentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStockAdjustment} disabled={isSubmitting}>
              {isSubmitting ? 'Adjusting...' : 'Adjust Stock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stock Report Dialog */}
      <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Stock Report</DialogTitle>
            <DialogDescription>
              Generate a detailed stock report with various filters
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="dateRange">Date Range</Label>
              <div className="flex gap-2">
                <Input type="date" ref={startDateRef} placeholder="Start Date" />
                <Input type="date" ref={endDateRef} placeholder="End Date" />
              </div>
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Select ref={categoryRef}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                {/* <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {Array.from(new Set(inventory.map(p => p.category.name))).map(categoryName => (
                    <SelectItem key={categoryName} value={categoryName}>
                      {categoryName}
                    </SelectItem>
                  ))}
                </SelectContent> */}
                <SelectContent>
  <SelectItem value="all">All Categories</SelectItem>
  {Array.from(new Set(
    inventory
      .map(p => p.category?.name) // Use optional chaining
      .filter(name => name) // Filter out null/undefined values
  )).map(categoryName => (
    <SelectItem key={categoryName} value={categoryName}>
      {categoryName}
    </SelectItem>
  ))}
</SelectContent>
                
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Stock Status</Label>
              <Select ref={statusRef}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="in-stock">In Stock</SelectItem>
                  <SelectItem value="low-stock">Low Stock</SelectItem>
                  <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="format">Report Format</Label>
              <Select ref={formatRef}>
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReportDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerateReport}>
              Generate Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Php {stats.totalValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across {stats.totalProducts} products</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Items below minimum level</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.outOfStockItems}</div>
            <p className="text-xs text-muted-foreground">Items with zero stock</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Movements</CardTitle>
            <ArrowUpDown className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stockMovements.length}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="inventory" className="space-y-4">
        <TabsList>
          <TabsTrigger value="inventory">Current Inventory</TabsTrigger>
          <TabsTrigger value="movements">Stock Movements</TabsTrigger>
          <TabsTrigger value="alerts">Alerts & Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory">
          <Card>
            <CardHeader>
              <CardTitle>Inventory Overview</CardTitle>
              <CardDescription>Current stock levels and locations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Min/Max</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory.length > 0 ? (
                    inventory.map((item) => (
                      <TableRow key={item._id}>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.sku}</TableCell>
                        <TableCell>{item.currentStock}</TableCell>
                        <TableCell>{item.minStockLevel}/{item.maxStockLevel}</TableCell>
                        <TableCell>{item.category?.name || "N/A"}</TableCell>
                        <TableCell>Php {item.sellingPrice.toLocaleString()}</TableCell>
                        <TableCell>
                          {getStockStatus(item.currentStock, item.minStockLevel).label}
                        </TableCell>
                        <TableCell>
                          <Button size="sm" onClick={() => {
                            setSelectedProduct(item)
                            setIsAdjustmentDialogOpen(true)
                          }}>
                            Adjust Stock
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <Package className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-muted-foreground">No products found</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movements">
          <Card>
            <CardHeader>
              <CardTitle>Stock Movements</CardTitle>
              <CardDescription>History of all stock changes</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>User</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockMovements.map((movement) => (
                    <TableRow key={movement._id}>
                      <TableCell>{formatMovementDate(movement.date)}</TableCell>
                      <TableCell>{movement.productName}</TableCell>
                      <TableCell>{movement.sku}</TableCell>
                      <TableCell>
                        <Badge variant={movement.type === 'in' ? 'default' : movement.type === 'out' ? 'destructive' : 'secondary'}>
                          {movement.type.charAt(0).toUpperCase() + movement.type.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {movement.type === "in" ? (
                            <Plus className="h-3 w-3 text-green-500" />
                          ) : movement.type === "out" ? (
                            <Minus className="h-3 w-3 text-red-500" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-yellow-500" />
                          )}
                          <span>{movement.quantity}</span>
                        </div>
                      </TableCell>
                      <TableCell>{movement.reason}</TableCell>
                      <TableCell>{movement.user}</TableCell>
                    </TableRow>
                  ))}
                  {stockMovements.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <ArrowUpDown className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-muted-foreground">No stock movements found</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>


    </div>
  )
}
