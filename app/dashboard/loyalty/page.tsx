"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Star, Gift, Users, TrendingUp, Award, Plus, Edit, Trash2, Crown, Zap, Target } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface LoyaltyProgram {
  _id: string
  name: string
  description: string
  pointsPerDollar: number
  minimumSpend: number
  isActive: boolean
  tiers: Array<{
    name: string
    minPoints: number
    benefits: string[]
    multiplier: number
  }>
}

interface LoyaltyReward {
  _id: string
  name: string
  description: string
  pointsCost: number
  type: "discount" | "freeItem" | "cashback"
  value: number
  isActive: boolean
  expiryDays: number
}

interface CustomerLoyalty {
  _id: string
  customerId: string
  customerName: string
  totalPoints: number
  availablePoints: number
  currentTier: string
  totalSpent: number
  joinDate: string
  lastActivity: string
}

export default function LoyaltyPage() {
  const [isAddProgramOpen, setIsAddProgramOpen] = useState(false)
  const [isAddRewardOpen, setIsAddRewardOpen] = useState(false)
  const [editingProgram, setEditingProgram] = useState<LoyaltyProgram | null>(null)
  const [editingReward, setEditingReward] = useState<LoyaltyReward | null>(null)

  const [newProgram, setNewProgram] = useState({
    name: "",
    description: "",
    pointsPerDollar: 1,
    minimumSpend: 0,
    isActive: true,
  })

  const [newReward, setNewReward] = useState({
    name: "",
    description: "",
    pointsCost: 100,
    type: "discount" as const,
    value: 10,
    isActive: true,
    expiryDays: 30,
  })

  const { toast } = useToast()

  // Mock data - in real app, fetch from API
  const loyaltyPrograms: LoyaltyProgram[] = [
    {
      _id: "1",
      name: "VIP Rewards",
      description: "Earn points on every purchase and unlock exclusive benefits",
      pointsPerDollar: 1,
      minimumSpend: 0,
      isActive: true,
      tiers: [
        { name: "Bronze", minPoints: 0, benefits: ["1x points", "Birthday discount"], multiplier: 1 },
        { name: "Silver", minPoints: 500, benefits: ["1.5x points", "Free shipping"], multiplier: 1.5 },
        { name: "Gold", minPoints: 1000, benefits: ["2x points", "Priority support"], multiplier: 2 },
        { name: "Platinum", minPoints: 2500, benefits: ["3x points", "Exclusive events"], multiplier: 3 },
      ],
    },
  ]

  const loyaltyRewards: LoyaltyReward[] = [
    {
      _id: "1",
      name: "10% Off Next Purchase",
      description: "Get 10% discount on your next order",
      pointsCost: 100,
      type: "discount",
      value: 10,
      isActive: true,
      expiryDays: 30,
    },
    {
      _id: "2",
      name: "Free Coffee",
      description: "Redeem for a free coffee of your choice",
      pointsCost: 50,
      type: "freeItem",
      value: 5,
      isActive: true,
      expiryDays: 7,
    },
    {
      _id: "3",
      name: "$5 Cashback",
      description: "Get $5 cash back to your account",
      pointsCost: 250,
      type: "cashback",
      value: 5,
      isActive: true,
      expiryDays: 60,
    },
  ]

  const customerLoyalty: CustomerLoyalty[] = [
    {
      _id: "1",
      customerId: "cust1",
      customerName: "John Smith",
      totalPoints: 1250,
      availablePoints: 850,
      currentTier: "Gold",
      totalSpent: 2450,
      joinDate: "2024-01-15",
      lastActivity: "2024-06-01",
    },
    {
      _id: "2",
      customerId: "cust2",
      customerName: "Sarah Johnson",
      totalPoints: 3200,
      availablePoints: 2100,
      currentTier: "Platinum",
      totalSpent: 5680,
      joinDate: "2023-11-20",
      lastActivity: "2024-06-03",
    },
  ]

  const handleAddProgram = async () => {
    // Simulate API call
    toast({
      title: "Program Created",
      description: "Loyalty program has been created successfully",
    })
    setIsAddProgramOpen(false)
    setNewProgram({
      name: "",
      description: "",
      pointsPerDollar: 1,
      minimumSpend: 0,
      isActive: true,
    })
  }

  const handleAddReward = async () => {
    // Simulate API call
    toast({
      title: "Reward Created",
      description: "Loyalty reward has been created successfully",
    })
    setIsAddRewardOpen(false)
    setNewReward({
      name: "",
      description: "",
      pointsCost: 100,
      type: "discount",
      value: 10,
      isActive: true,
      expiryDays: 30,
    })
  }

  const getTierIcon = (tier: string) => {
    switch (tier.toLowerCase()) {
      case "bronze":
        return <Award className="h-4 w-4 text-orange-600" />
      case "silver":
        return <Award className="h-4 w-4 text-gray-500" />
      case "gold":
        return <Award className="h-4 w-4 text-yellow-500" />
      case "platinum":
        return <Crown className="h-4 w-4 text-purple-600" />
      default:
        return <Star className="h-4 w-4" />
    }
  }

  const getTierColor = (tier: string) => {
    switch (tier.toLowerCase()) {
      case "bronze":
        return "bg-orange-100 text-orange-800"
      case "silver":
        return "bg-gray-100 text-gray-800"
      case "gold":
        return "bg-yellow-100 text-yellow-800"
      case "platinum":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-blue-100 text-blue-800"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Loyalty Program</h1>
          <p className="text-muted-foreground">Manage customer loyalty and rewards</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isAddRewardOpen} onOpenChange={setIsAddRewardOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Gift className="h-4 w-4 mr-2" />
                Add Reward
              </Button>
            </DialogTrigger>
          </Dialog>
          <Dialog open={isAddProgramOpen} onOpenChange={setIsAddProgramOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Program
              </Button>
            </DialogTrigger>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,234</div>
            <p className="text-xs text-muted-foreground">+12% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Points Issued</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">45,678</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rewards Redeemed</CardTitle>
            <Gift className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">892</div>
            <p className="text-xs text-muted-foreground">+8% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Program ROI</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">285%</div>
            <p className="text-xs text-muted-foreground">Return on investment</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="programs">Programs</TabsTrigger>
          <TabsTrigger value="rewards">Rewards</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Program Performance</CardTitle>
                <CardDescription>Key metrics for your loyalty program</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Enrollment Rate</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: "68%" }}></div>
                    </div>
                    <span className="text-sm font-medium">68%</span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Active Participation</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div className="bg-green-600 h-2 rounded-full" style={{ width: "84%" }}></div>
                    </div>
                    <span className="text-sm font-medium">84%</span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Redemption Rate</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div className="bg-purple-600 h-2 rounded-full" style={{ width: "42%" }}></div>
                    </div>
                    <span className="text-sm font-medium">42%</span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Customer Retention</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div className="bg-orange-600 h-2 rounded-full" style={{ width: "76%" }}></div>
                    </div>
                    <span className="text-sm font-medium">76%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tier Distribution</CardTitle>
                <CardDescription>Customer distribution across loyalty tiers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loyaltyPrograms[0]?.tiers.map((tier, index) => (
                    <div key={tier.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getTierIcon(tier.name)}
                        <span className="font-medium">{tier.name}</span>
                        <Badge className={getTierColor(tier.name)}>{tier.multiplier}x points</Badge>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {index === 0 ? 45 : index === 1 ? 32 : index === 2 ? 18 : 5}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {index === 0 ? 556 : index === 1 ? 395 : index === 2 ? 222 : 61} members
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="programs">
          <Card>
            <CardHeader>
              <CardTitle>Loyalty Programs</CardTitle>
              <CardDescription>Manage your customer loyalty programs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {loyaltyPrograms.map((program) => (
                  <div key={program._id} className="border rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold">{program.name}</h3>
                        <p className="text-sm text-muted-foreground">{program.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={program.isActive ? "default" : "secondary"}>
                          {program.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <Button size="sm" variant="outline">
                          <Edit className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <Label className="text-sm font-medium">Points per Dollar</Label>
                        <p className="text-2xl font-bold text-blue-600">{program.pointsPerDollar}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Minimum Spend</Label>
                        <p className="text-2xl font-bold text-green-600">${program.minimumSpend}</p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium mb-2 block">Tier Structure</Label>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        {program.tiers.map((tier) => (
                          <div key={tier.name} className="border rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                              {getTierIcon(tier.name)}
                              <span className="font-medium">{tier.name}</span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{tier.minPoints}+ points</p>
                            <div className="space-y-1">
                              {tier.benefits.map((benefit, index) => (
                                <div key={index} className="text-xs text-muted-foreground">
                                  • {benefit}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rewards">
          <Card>
            <CardHeader>
              <CardTitle>Available Rewards</CardTitle>
              <CardDescription>Manage rewards that customers can redeem</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reward</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Points Cost</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loyaltyRewards.map((reward) => (
                    <TableRow key={reward._id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{reward.name}</div>
                          <div className="text-sm text-muted-foreground">{reward.description}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {reward.type === "freeItem" ? "Free Item" : reward.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500" />
                          {reward.pointsCost}
                        </div>
                      </TableCell>
                      <TableCell>{reward.type === "discount" ? `${reward.value}%` : `$${reward.value}`}</TableCell>
                      <TableCell>{reward.expiryDays} days</TableCell>
                      <TableCell>
                        <Badge variant={reward.isActive ? "default" : "secondary"}>
                          {reward.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline">
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="members">
          <Card>
            <CardHeader>
              <CardTitle>Loyalty Members</CardTitle>
              <CardDescription>View and manage customer loyalty accounts</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Current Tier</TableHead>
                    <TableHead>Total Points</TableHead>
                    <TableHead>Available Points</TableHead>
                    <TableHead>Total Spent</TableHead>
                    <TableHead>Last Activity</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customerLoyalty.map((customer) => (
                    <TableRow key={customer._id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{customer.customerName}</div>
                          <div className="text-sm text-muted-foreground">
                            Member since {new Date(customer.joinDate).toLocaleDateString()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getTierIcon(customer.currentTier)}
                          <Badge className={getTierColor(customer.currentTier)}>{customer.currentTier}</Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500" />
                          {customer.totalPoints.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Zap className="h-3 w-3 text-blue-500" />
                          {customer.availablePoints.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>${customer.totalSpent.toLocaleString()}</TableCell>
                      <TableCell>{new Date(customer.lastActivity).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline">
                            <Gift className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Edit className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Points Activity</CardTitle>
                  <CardDescription>Points earned vs redeemed over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Points Earned (This Month)</span>
                      <span className="font-bold text-green-600">+45,678</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Points Redeemed (This Month)</span>
                      <span className="font-bold text-red-600">-12,345</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Net Points Growth</span>
                      <span className="font-bold text-blue-600">+33,333</span>
                    </div>
                    <div className="pt-4 border-t">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Outstanding Points Liability</span>
                        <span className="font-bold">$8,456</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Program Impact</CardTitle>
                  <CardDescription>How loyalty affects customer behavior</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Avg Order Value (Members)</span>
                      <span className="font-bold text-green-600">$127.50</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Avg Order Value (Non-Members)</span>
                      <span className="font-bold">$89.20</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Purchase Frequency Increase</span>
                      <span className="font-bold text-blue-600">+43%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Customer Lifetime Value</span>
                      <span className="font-bold text-purple-600">+68%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Engagement Insights</CardTitle>
                <CardDescription>Customer engagement patterns and opportunities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 border rounded-lg">
                    <Target className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <div className="text-2xl font-bold">23%</div>
                    <div className="text-sm text-muted-foreground">Members at risk of churning</div>
                    <Button size="sm" className="mt-2" variant="outline">
                      View Details
                    </Button>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <TrendingUp className="h-8 w-8 mx-auto mb-2 text-green-500" />
                    <div className="text-2xl font-bold">156</div>
                    <div className="text-sm text-muted-foreground">Ready for tier upgrade</div>
                    <Button size="sm" className="mt-2" variant="outline">
                      Send Notifications
                    </Button>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <Gift className="h-8 w-8 mx-auto mb-2 text-purple-500" />
                    <div className="text-2xl font-bold">89</div>
                    <div className="text-sm text-muted-foreground">Points expiring soon</div>
                    <Button size="sm" className="mt-2" variant="outline">
                      Send Reminders
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Program Dialog */}
      <Dialog open={isAddProgramOpen} onOpenChange={setIsAddProgramOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Loyalty Program</DialogTitle>
            <DialogDescription>Set up a new customer loyalty program</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Program Name</Label>
                <Input
                  value={newProgram.name}
                  onChange={(e) => setNewProgram({ ...newProgram, name: e.target.value })}
                  placeholder="e.g., VIP Rewards"
                />
              </div>
              <div className="space-y-2">
                <Label>Points per Dollar</Label>
                <Input
                  type="number"
                  value={newProgram.pointsPerDollar}
                  onChange={(e) => setNewProgram({ ...newProgram, pointsPerDollar: Number.parseFloat(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={newProgram.description}
                onChange={(e) => setNewProgram({ ...newProgram, description: e.target.value })}
                placeholder="Describe your loyalty program..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Minimum Spend</Label>
                <Input
                  type="number"
                  value={newProgram.minimumSpend}
                  onChange={(e) => setNewProgram({ ...newProgram, minimumSpend: Number.parseFloat(e.target.value) })}
                />
              </div>
              <div className="flex items-center space-x-2 pt-6">
                <Switch
                  checked={newProgram.isActive}
                  onCheckedChange={(checked) => setNewProgram({ ...newProgram, isActive: checked })}
                />
                <Label>Active Program</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddProgramOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddProgram}>Create Program</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Reward Dialog */}
      <Dialog open={isAddRewardOpen} onOpenChange={setIsAddRewardOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Reward</DialogTitle>
            <DialogDescription>Add a new reward for customers to redeem</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reward Name</Label>
              <Input
                value={newReward.name}
                onChange={(e) => setNewReward({ ...newReward, name: e.target.value })}
                placeholder="e.g., 10% Off Next Purchase"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={newReward.description}
                onChange={(e) => setNewReward({ ...newReward, description: e.target.value })}
                placeholder="Describe the reward..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Points Cost</Label>
                <Input
                  type="number"
                  value={newReward.pointsCost}
                  onChange={(e) => setNewReward({ ...newReward, pointsCost: Number.parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Reward Type</Label>
                <Select
                  value={newReward.type}
                  onValueChange={(value: "discount" | "freeItem" | "cashback") =>
                    setNewReward({ ...newReward, type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="discount">Discount</SelectItem>
                    <SelectItem value="freeItem">Free Item</SelectItem>
                    <SelectItem value="cashback">Cashback</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Value</Label>
                <Input
                  type="number"
                  value={newReward.value}
                  onChange={(e) => setNewReward({ ...newReward, value: Number.parseFloat(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Expiry (days)</Label>
                <Input
                  type="number"
                  value={newReward.expiryDays}
                  onChange={(e) => setNewReward({ ...newReward, expiryDays: Number.parseInt(e.target.value) })}
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={newReward.isActive}
                onCheckedChange={(checked) => setNewReward({ ...newReward, isActive: checked })}
              />
              <Label>Active Reward</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddRewardOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddReward}>Create Reward</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
