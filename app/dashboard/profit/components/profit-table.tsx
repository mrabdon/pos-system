import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { formatCurrency } from "@/lib/currency"

export interface ProductProfit {
  productId: string
  name: string
  quantity: number
  totalSales: number
  totalCost: number
  profit: number
  profitMargin: number
}

interface ProfitTableProps {
  products: ProductProfit[]
  loading: boolean
}

export function ProfitTable({ products, loading }: ProfitTableProps) {
  const formatCurrency = (value: number) => {
    return `Php ${value.toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No profit data available for the selected period</p>
      </div>
    )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead className="text-right">Total Sales</TableHead>
            <TableHead className="text-right">Total Cost</TableHead>
            <TableHead className="text-right">Profit</TableHead>
            <TableHead className="text-right">Margin</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.productId}>
              <TableCell className="font-medium">{product.name}</TableCell>
              <TableCell className="text-right">{product.quantity}</TableCell>
              <TableCell className="text-right">{formatCurrency(product.totalSales)}</TableCell>
              <TableCell className="text-right">{formatCurrency(product.totalCost)}</TableCell>
              <TableCell className={cn("text-right", {
                'text-green-600': (product.profit || 0) >= 0,
                'text-red-600': (product.profit || 0) < 0
              })}>
                {formatCurrency(product.profit || 0)}
              </TableCell>
              <TableCell className={cn("text-right", {
                'text-green-600': (product.profit || 0) >= 0,
                'text-red-600': (product.profit || 0) < 0
              })}>
                {(product.profitMargin || 0).toFixed(2)}%
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
