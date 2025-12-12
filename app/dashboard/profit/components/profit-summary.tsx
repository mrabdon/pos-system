import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, TrendingUp, Package, Percent, PhilippinePeso } from "lucide-react"

interface ProfitSummaryProps {
  summary: {
    totalSales: number
    totalCost: number
    totalProfit: number
    profitMargin: number
    totalItemsSold: number
  }
  loading: boolean
}

export function ProfitSummary({ summary, loading }: ProfitSummaryProps) {
    const formatCurrency = (value: number) => {
        return `Php ${value.toLocaleString('en-PH', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      }
      
  const cards = [
    {
      title: "Total Sales",
      value: formatCurrency(summary?.totalSales || 0),
      icon: PhilippinePeso,
      description: "Total revenue from all sales"
    },
    {
      title: "Total Cost",
      value: formatCurrency(summary?.totalCost || 0),
      icon: Package,
      description: "Total cost of goods sold"
    },
    {
      title: "Total Profit",
      value: formatCurrency(summary?.totalProfit || 0),
      icon: TrendingUp,
      description: "Profit after deducting costs",
      highlight: true
    },
    {
      title: "Profit Margin",
      value: `${summary?.profitMargin?.toFixed(2) || 0}%`,
      icon: Percent,
      description: "Profit as a percentage of sales"
    },
  ]

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-24 bg-gray-200 rounded"></div>
              <div className="h-6 w-6 bg-gray-200 rounded-full"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 w-32 bg-gray-200 rounded mt-2"></div>
              <p className="text-xs text-muted-foreground mt-2 h-4 w-40 bg-gray-100 rounded"></p>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <Card 
            key={index} 
            className={`${card.highlight ? 'border-2 border-green-500' : ''} hover:shadow-md transition-shadow`}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">
                {card.description}
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
