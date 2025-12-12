"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { RoleBasedLayout } from "@/components/role-based-layout"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Search, ShoppingCart, Plus, Minus, Trash2, CreditCard, Scan, User, Printer, Receipt, Loader2, Calculator, X } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useApi, apiCall } from "@/hooks/use-api"
import { useToast } from "@/components/ui/use-toast"
import { ReceiptTemplate } from "@/components/receipt/ReceiptTemplate"
import { detectPrinters, printReceipt } from "@/lib/utils/printer"
import { PaymentDialog } from "@/components/pos/PaymentDialog"
import { BillPreviewDialog } from "@/components/pos/BillPreviewDialog"
import { formatCurrency } from "@/lib/utils/currency"
import { printerService } from '@/lib/services/printer-service'
import { format } from 'date-fns'
import { ProductCard } from "./components/ProductCard"
import { CartItem } from "./components/CartItem"

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  sku: string
  discount?: number
  discountType?: 'percentage' | 'fixed'
}

interface Product {
  _id: string
  name: string
  sellingPrice: number
  sku: string
  category: { name: string }
  currentStock: number
}

interface SaleItem {
  productId: {
    _id: string
    name: string
  }
  quantity: number
  unitPrice: number
  total: number
}

interface UserSession {
  user: {
    id: string
    storeId?: string
    [key: string]: any
  }
  [key: string]: any
}

interface Printer {
  name: string
  type: "receipt" | "label" | "kitchen" | "thermal"
  connection: string
  isDefault: boolean
}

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

// This is a client component that handles the POS interface
function POSPageContent() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()
  
  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=/dashboard/pos')
    }
  }, [status, router])

  // Focus search input on load and handle barcode scanner input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only process if we're not in an input field (to avoid interfering with form inputs)
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // If a key is pressed and it's not a modifier key, focus the barcode input
      if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Tab' || e.key === 'Backspace') {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
          
          // If it's a character key, append it to the input value
          if (e.key.length === 1 && /[0-9a-zA-Z]/.test(e.key)) {
            const currentValue = searchInputRef.current.value || '';
            searchInputRef.current.value = currentValue + e.key;
            e.preventDefault();
          }
          
          // If it's Enter, process the barcode
          if (e.key === 'Enter') {
            const searchTerm = searchInputRef.current.value.trim();
            if (searchTerm) {
              handleBarcodeScan(searchTerm);
              searchInputRef.current.value = '';
              searchInputRef.current.focus(); // Keep focus after scan
            }
            e.preventDefault();
          }
        }
      }
    };

    // Focus the barcode input when the component mounts
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }

    // Add event listener for keydown events
    window.addEventListener('keydown', handleKeyDown);
    
    // Cleanup
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  

  // Handle barcode scan
  const handleBarcodeScan = async (barcode: string) => {
    if (!barcode) return;
    
    try {
      const response = await fetch(`/api/products?search=${barcode}`);
      const data = await response.json();
      
      if (data.products && data.products.length > 0) {
        const product = data.products[0];
        addToCart(product);
        
        // Show success toast
        toast({
          title: 'Product added',
          description: `Added ${product.name} to cart`,
        });
        
        if (typeof window !== 'undefined' && window.Audio) {
          const audio = new Audio('/sounds/beep.mp3');
          audio.play().catch(e => console.log('Audio play failed:', e));
        }
        
        setSearchTerm('');
        setDebouncedSearchTerm('');
      } else {
        toast({
          title: 'Product not found',
          description: `No product found with SKU: ${barcode}`,
          variant: 'destructive'
        });
        
        // Play error sound (optional)
        if (typeof window !== 'undefined' && window.Audio) {
          const audio = new Audio('/sounds/error.mp3');
          audio.play().catch(e => console.log('Audio play failed:', e));
        }
      }
    } catch (error) {
      console.error('Error looking up product:', error);
      toast({
        title: 'Error',
        description: 'Failed to look up product',
        variant: 'destructive'
      });
    } finally {
      // Always ensure the barcode input is focused after scan attempt
      if (searchInputRef.current) {
        searchInputRef.current.value = '';
        searchInputRef.current.focus();
      }
    }
  };
  
  // Show loading state while checking authentication
  if (status === 'loading' || !session?.user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-12 w-12 text-blue-600 animate-spin" />
          <p className="text-gray-600">Loading POS system...</p>
        </div>
      </div>
    )
  }

  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("")
  const [productNameFilter, setProductNameFilter] = useState("")
  const [searchName, setSearchName] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  
  // Debounce search term
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => {
      clearTimeout(timerId);
    };
  }, [searchTerm]);
  const [customer, setCustomer] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [discount, setDiscount] = useState(0)
  const [notes, setNotes] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [connectedPrinter, setConnectedPrinter] = useState<Printer | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)
  const cartItemsRef = useRef<HTMLDivElement>(null)
  
  const [cart, setCart] = useState<CartItem[]>([])
  
  // Auto-scroll cart to bottom when items change
  useEffect(() => {
    if (cartItemsRef.current) {
      cartItemsRef.current.scrollTop = cartItemsRef.current.scrollHeight
    }
  }, [cart])
  
  const [saleResponse, setSaleResponse] = useState<{ data?: { sale: Sale } } | null>(null)
  const [payments, setPayments] = useState<Array<{
    method: string
    amount: number
    amountTendered?: number
    change?: number
    reference?: string
  }>>([{ method: "cash", amount: 0 }])
  const [remainingAmount, setRemainingAmount] = useState(0)
  const [showBillPreview, setShowBillPreview] = useState(false)

  const handleNameSearch = () => {
    if (searchName.trim() === '') {
      setProductNameFilter('')
    } else {
      setProductNameFilter(searchName)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameSearch()
    }
  }

  // Fetch products from API
  const {
    data: productsData,
    loading: productsLoading,
    refetch: refetchProducts,
  } = useApi<{
    products: Product[]
  }>(`/api/products?search=${debouncedSearchTerm}${productNameFilter ? `&name=${encodeURIComponent(productNameFilter)}` : ''}&category=${selectedCategory}`)

  // Fetch categories from API
  const { data: categoriesData } = useApi<{ categories: Array<{ _id: string; name: string }> }>("/api/categories")

  const products = productsData?.products || []
  const categories = ["all", ...(categoriesData?.categories?.map((cat) => cat.name) || [])]

  // Get store settings including currency
  const { data: storeData } = useApi<{ store: { currency: string } }>("/api/store/settings")
  const currency = storeData?.store?.currency || "LKR"

  // Calculate totals and discounts
  const { subtotal, itemDiscounts, totalItemDiscount } = cart.reduce((acc, item) => {
    const itemTotal = item.price * item.quantity
    let itemDiscount = 0
    let discountAmount = 0
    
    if (item.discount && item.discount > 0) {
      discountAmount = item.discountType === 'percentage' 
        ? (itemTotal * item.discount) / 100 
        : item.discount * item.quantity
      
      itemDiscount = discountAmount
      
      acc.itemDiscounts.push({
        name: item.name,
        amount: discountAmount,
        type: item.discountType || 'fixed',
        value: item.discount
      })
    }
    
    acc.subtotal += itemTotal
    acc.totalItemDiscount += itemDiscount
    
    return acc
  }, { 
    subtotal: 0, 
    itemDiscounts: [] as Array<{name: string, amount: number, type: string, value: number}>,
    totalItemDiscount: 0 
  })
  
  // Apply cart-wide discount if no item-level discounts
  const hasItemDiscounts = cart.some(item => item.discount && item.discount > 0)
  const cartDiscount = hasItemDiscounts ? 0 : (subtotal * discount) / 100
  const total = subtotal - (hasItemDiscounts ? totalItemDiscount : cartDiscount)

  // Remove the useEffect for automatic printer detection
  // Instead, create a function to check printers on demand
  const checkPrinters = async () => {
    try {
      const printers = await detectPrinters()
      if (printers.length > 0) {
        setConnectedPrinter(printers[0])
        return true
      }
      return false
    } catch (error) {
      console.error('Error detecting printers:', error)
      return false
    }
  }

  // Update initial payment amount when total changes
  useEffect(() => {
    if (cart.length > 0) {
      const newPayments = [...payments]
      newPayments[0].amount = total
      setPayments(newPayments)
      setRemainingAmount(0)
    } else {
      setPayments([{ method: "cash", amount: 0 }])
      setRemainingAmount(0)
    }
  }, [total, cart.length])

  const addToCart = (product: Product) => {
    if (product.currentStock <= 0) {
      toast({
        title: "Out of Stock",
        description: `${product.name} is currently out of stock.`,
        variant: "destructive",
      })
      return
    }

    const existingItem = cart.find((item) => item.id === product._id)
    if (existingItem) {
      if (existingItem.quantity >= product.currentStock) {
        toast({
          title: "Insufficient Stock",
          description: `Only ${product.currentStock} units available.`,
          variant: "destructive",
        })
        return
      }
      setCart(cart.map((item) => (item.id === product._id ? { ...item, quantity: item.quantity + 1 } : item)))
    } else {
      setCart([
        ...cart,
        {
          id: product._id,
          name: product.name,
          price: product.sellingPrice,
          quantity: 1,
          sku: product.sku,
        },
      ])
    }
  }

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(id)
      return
    }
    setCart(cart.map(item => item.id === id ? { ...item, quantity } : item))
  }
  
  const updateItemDiscount = (id: string, discount: number, type: 'percentage' | 'fixed') => {
    setCart(cart.map(item => 
      item.id === id 
        ? { 
            ...item, 
            discount: discount,
            discountType: type
          } 
        : item
    ))
  }

  const removeFromCart = (id: string) => {
    setCart(cart.filter((item) => item.id !== id))
  }

  const clearCart = () => {
    setCart([])
    setCustomer("")
    setDiscount(0)
    setNotes("")
  }

  const handlePrintReceipt = async (sale: Sale) => {
    if (!receiptRef.current) return

    try {
      // First check if we have a printer, if not try to detect one
      if (!connectedPrinter) {
        const printerFound = await checkPrinters()
        if (!printerFound) {
          // If no printer found, show preview dialog
          setShowBillPreview(true)
          return
        }
      }

      // Try to print if we have a printer
      if (connectedPrinter) {
        await printReceipt(receiptRef.current)
      } else {
        setShowBillPreview(true)
      }
    } catch (error) {
      console.error('Printing error:', error)
      toast({
        title: "Printing Error",
        description: "Failed to print receipt. Showing preview instead.",
        variant: "destructive",
      })
      setShowBillPreview(true)
    }
  }

  const [storeDetails, setStoreDetails] = useState<{
    name: string;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
    //  country: string;
    };
    phone: string;
    email?: string;
    taxNumber?: string;
  } | null>(null);

  useEffect(() => {
    const fetchStoreDetails = async () => {
      try {
        const response = await fetch('/api/store');
        const data = await response.json();
        if (data.store) {
          const store = data.store;
          
          setStoreDetails({
            name: store.name,
            address: {
              street: store.address?.street || '',
              city: store.address?.city || '',
              state: store.address?.state || '',
              zipCode: store.address?.zipCode || '',
          //    country: store.address?.country || ''
            },
            phone: store.phone || '',
            email: store.email,
            taxNumber: store.taxNumber
          });
        }
      } catch (error) {
        console.error('Error fetching store details:', error);
      }
    };
  
    fetchStoreDetails();
  }, []);
  const handlePaymentConfirm = async (payments: Array<{
    method: string
    amount: number
    amountTendered?: number
    change?: number
    reference?: string
  }>) => {
    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to cart before checkout.",
      })
      return
    }

    if (!session?.user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to complete your purchase.",
      })
      router.push('/auth/signin?callbackUrl=/dashboard/pos')
      return
    }

    setIsProcessing(true)

    try {
      const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0)
      const paymentStatus = totalPaid >= total ? "fully_paid" : "partially_paid"

      const saleData = {
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          unitPrice: item.price,
          total: item.price * item.quantity,
        })),
        subtotal,
        totalDiscount: cartDiscount,
        totalAmount: total,
        payments: payments.map(payment => ({
          method: payment.method,
          amount: payment.amount,
          amountTendered: payment.amountTendered,
          change: payment.change,
          reference: payment.reference,
          status: "completed",
        })),
        remainingBalance: Math.max(0, total - totalPaid),
        paymentStatus,
        status: paymentStatus === "fully_paid" ? "completed" : "pending",
        notes,
        storeId: session.user.storeId || 'default-store-id',
        cashierId: session.user.id,
        customerId: customer || undefined,
      }

      const { data, error } = await apiCall<{ sale: Sale }>("/api/sales", {
        method: "POST",
        body: JSON.stringify(saleData),
      })

      if (error) {
        toast({
          title: "Error",
          description: error,
        })
        return
      }

      if (data?.sale) {
        // Print receipt using direct printing service
        try {
          const cashPayment = payments.find(p => p.method === 'cash')
          await printerService.printReceipt({
            storeName: storeDetails?.name || "Your Store",
            address: storeDetails?.address 
              ? `${storeDetails.address.street}, ${storeDetails.address.city}`
              : "",
            phone: storeDetails?.phone || "",
            items: cart.map(item => ({
              name: item.name,
              quantity: item.quantity,
              price: item.price * item.quantity
            })),
            subtotal,
            discount: cartDiscount,
            total,
            cash: cashPayment?.amountTendered || total,
            change: cashPayment?.change || 0,
            receiptNo: data.sale.saleNumber,
            date: format(new Date(data.sale.createdAt), "dd/MM/yyyy"),
            time: format(new Date(data.sale.createdAt), "hh:mm a"),
            cashier: data.sale.cashierId?.name || "Admin",
           // taxNumber: storeDetails?.taxNumber
          })
        } catch (printError) {
          console.error('Printing error:', printError)
          toast({
            title: "Printing Error",
            description: "Failed to print receipt. Please check your printer connection.",
            variant: "destructive",
          })
        }

        // Show success message
        toast({
          title: paymentStatus === "fully_paid" ? "Sale Completed" : "Partial Payment Recorded",
          description: `Sale ${data.sale.saleNumber} ${paymentStatus === "fully_paid" ? "completed" : "recorded"} successfully!`,
        })

        // Reset cart and other state
        clearCart()
        setIsProcessing(false)
        setShowPaymentDialog(false)
        
        // Refresh the product list to update stock levels
        await refetchProducts()
      }
    } catch (error) {
      console.error("Error creating sale:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create sale",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleAddPayment = () => {
    if (remainingAmount <= 0) {
      toast({
        title: "Cannot add more payments",
        description: "The total amount has already been covered",
        variant: "destructive",
      })
      return
    }
    setPayments([...payments, { method: "cash", amount: remainingAmount }])
  }

  const handleRemovePayment = (index: number) => {
    const newPayments = payments.filter((_, i) => i !== index)
    setPayments(newPayments)
    calculateRemaining(newPayments)
  }

  const calculateRemaining = (currentPayments: typeof payments) => {
    const totalPaid = currentPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0)
    setRemainingAmount(total - totalPaid)
  }

  const handlePaymentMethodChange = (value: string, index: number) => {
    const newPayments = [...payments]
    newPayments[index] = {
      ...newPayments[index],
      method: value,
      amountTendered: undefined,
      change: undefined,
    }
    setPayments(newPayments)
  }

  const handleAmountChange = (value: string, index: number) => {
    // Round to 2 decimal places to avoid floating point precision issues
    const amount = Math.round((parseFloat(value) || 0) * 100) / 100
    const newPayments = [...payments]
    newPayments[index] = { ...newPayments[index], amount }
    setPayments(newPayments)
    calculateRemaining(newPayments)
  }

  const handleAmountTenderedChange = (value: string, index: number) => {
    // Round to 2 decimal places to avoid floating point precision issues
    const amountTendered = Math.round((parseFloat(value) || 0) * 100) / 100
    const payment = payments[index]
    // Round the change calculation to 2 decimal places
    const change = payment.method === "cash" ? Math.round(Math.max(0, amountTendered - payment.amount) * 100) / 100 : 0

    const newPayments = [...payments]
    newPayments[index] = {
      ...newPayments[index],
      amountTendered,
      change,
    }
    setPayments(newPayments)
  }

  const handleReferenceChange = (value: string, index: number) => {
    const newPayments = [...payments]
    newPayments[index] = { ...newPayments[index], reference: value }
    setPayments(newPayments)
  }

  // Replace the old payment section with this new one
  const paymentSection = (
    <div className="space-y-4">
      <Separator />
      {/* <div className="font-medium flex items-center justify-between">
        <span>Payment Details</span>
        {remainingAmount > 0 && payments.length < 4 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleAddPayment}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Payment
          </Button>
        )}
      </div> */}

      {payments.map((payment, index) => (
        <div key={index} className="space-y-2 border p-3 rounded-lg">
          {/* <div className="flex items-center justify-between">
            <Label>Payment Method {index + 1}</Label>
            {index > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRemovePayment(index)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div> */}

          {/* <Select
            value={payment.method}
            onValueChange={(value) => handlePaymentMethodChange(value, index)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="card">Credit/Debit Card</SelectItem>
              <SelectItem value="mobile">Mobile Payment</SelectItem>
              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
            </SelectContent>
          </Select> */}

          {/* <div className="space-y-2">
            <Label>Amount</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={payment.amount?.toFixed(2) || ""}
              onChange={(e) => handleAmountChange(e.target.value, index)}
              disabled
            />
          </div> */}

          {payment.method === "cash" && (
            <div className="space-y-2">
              <Label>Cash</Label>
              <div className="flex gap-2">
                <Input
                 
                 type="number"
                  onChange={(e) => handleAmountTenderedChange(e.target.value, index)}
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleAmountTenderedChange(payment.amount?.toString() || "0", index)}
                >
                  <Calculator className="h-4 w-4" />
                </Button>
              </div>
              {payment.change !== undefined && payment.change > 0 && (
                <p className="text-sm text-green-600">
                  Change: {formatCurrency(payment.change, currency)}
                </p>
              )}
            </div>
          )}

          {payment.method !== "cash" && (
            <div className="space-y-2">
              <Label>Reference Number</Label>
              <Input
                type="text"
                value={payment.reference || ""}
                onChange={(e) => handleReferenceChange(e.target.value, index)}
              />
            </div>
          )}
        </div>
      ))}

      {remainingAmount > 0 && (
        <div className="text-sm text-yellow-600 font-medium">
          Remaining Amount: {formatCurrency(remainingAmount, currency)}
        </div>
      )}
    </div>
  )

  if (productsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading products...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-10rem)]  bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">POS System</h1>
          <div className="flex items-center space-x-4">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                ref={searchInputRef}
                placeholder="Scan barcode..."
                className="sr-only" // Hide the input visually but keep it accessible
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  // Prevent form submission on enter
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const value = (e.target as HTMLInputElement).value.trim();
                    if (value) {
                      handleBarcodeScan(value);
                    }
                  }
                }}
                autoFocus
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="flex items-center px-4 py-2 rounded-lg bg-gray-50">
                  <Search className="h-4 w-4 text-gray-400 mr-2" />
                  <span className="text-gray-500">Ready to scan...</span>
                </div>
              </div>
            </div>
            <div className="relative w-64 flex">
              <div className="relative flex-1">
                <Input
                  placeholder="Search by name..."
                  className="pl-10 pr-4 py-2 rounded-r-none bg-gray-50 border-0 focus-visible:ring-2 focus-visible:ring-primary"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                {searchName && (
                  <button
                    onClick={() => {
                      setSearchName('')
                      setProductNameFilter('')
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button 
                onClick={handleNameSearch}
                className="rounded-l-none bg-blue-600 hover:bg-blue-700"
              >
                <Search className="h-4 w-4" />
              </Button>
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-40 bg-gray-50 border-0">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category === "all" ? "All Categories" : category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.length > 0 ? (
              products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onAddToCart={addToCart}
                />
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                <div className="bg-gray-100 p-4 rounded-full mb-4">
                  <Search className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900">No products found</h3>
                <p className="text-gray-500 mt-1">
                  Try adjusting your search or filter to find what you're looking for.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Cart Sidebar */}
        <div className="w-96 border-l bg-white flex flex-col">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center">
                <ShoppingCart className="h-5 w-5 mr-2 text-primary" />
                Current Order
                <Badge variant="outline" className="ml-2 bg-blue-50 text-blue-700 border-blue-200">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </Badge>
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCart}
                disabled={cart.length === 0}
                className="text-red-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto" ref={cartItemsRef}>
            <div className="p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-center p-6">
                  <ShoppingCart className="h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900">Your cart is empty</h3>
                  <p className="text-gray-500 mt-1 text-sm">
                    Scan or add products to start a new sale
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="border-b pb-3 last:border-b-0 last:pb-0">
                      <CartItem
                        key={item.id}
                        item={item}
                        onUpdateQuantity={updateQuantity}
                        onUpdateDiscount={updateItemDiscount}
                        onRemove={removeFromCart}
                        currency={currency}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Order Summary */}
          <div className="border-t p-4 space-y-4">
            {/* Customer and Discount */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
               
                {/* Discount */}
                {/* <div>
                  <Label htmlFor="discount" className="text-xs font-medium text-gray-500">Discount</Label>
                  <div className="relative">
                    <Input
                      id="discount"
                      type="number"
                      min="0"
                      max="100"
                      value={discount}
                      onChange={(e) => setDiscount(Number(e.target.value))}
                      className="h-9 pl-8"
                    />
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">%</span>
                  </div>
                </div> */}
              </div>
              {/* <Textarea
                placeholder="Order notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[60px] text-sm"
              /> */}
            </div>

            {/* Bill Summary */}
            <div className="space-y-4">
              <div className="space-y-3">
                {/* <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Subtotal</span>
                  <span className="text-sm font-medium">{formatCurrency(subtotal, currency)}</span>
                </div> */}
                
                {/* Item-level discounts */}
                {itemDiscounts.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Item Discounts:</div>
                    {itemDiscounts.map((discount, index) => (
                      <div key={index} className="flex justify-between pl-2 text-sm">
                        <span className="text-muted-foreground">
                          {discount.name} ({discount.value}{discount.type === 'percentage' ? '%' : ` ${currency}`})
                        </span>
                        <span className="text-green-600">-{formatCurrency(discount.amount, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Cart-wide discount */}
                {!hasItemDiscounts && discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">
                      Cart Discount ({discount}%)
                    </span>
                    <span className="text-sm font-medium text-green-600">
                      -{formatCurrency(cartDiscount, currency)}
                    </span>
                  </div>
                )}
                
                {/* Total discount summary */}
                {(hasItemDiscounts ? totalItemDiscount > 0 : cartDiscount > 0) && (
                  <div className="flex justify-between pt-1 border-t border-gray-100">
                    <span className="text-sm font-medium">Total Discount</span>
                    <span className="text-sm font-medium text-green-600">
                      -{formatCurrency(hasItemDiscounts ? totalItemDiscount : cartDiscount, currency)}
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between pt-2 text-base font-semibold border-t">
                  <span>Total</span>
                  <span>{formatCurrency(total, currency)}</span>
                </div>
              </div>
            </div>

            {/* Payment Section */}
            {paymentSection}

            {/* Action Buttons */}
            <div className="space-y-2">
              <Button
                className="w-full h-12 text-base font-medium"
                size="lg"
                disabled={cart.length === 0 || isProcessing || remainingAmount > 0}
                onClick={() => handlePaymentConfirm(payments)}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-5 w-5 mr-2" />
                    Pay {remainingAmount > 0 ? formatCurrency(remainingAmount, currency) : formatCurrency(total, currency)}
                  </>
                )}
              </Button>
            </div>

            {/* Printer Status */}
            {/* <div className="text-xs text-gray-500 pt-2 border-t flex items-center justify-between">
              <div className="flex items-center">
                <Printer className={`h-3 w-3 mr-1 ${connectedPrinter ? 'text-green-500' : 'text-red-500'}`} />
                <span>{connectedPrinter ? connectedPrinter.name : 'Printer not connected'}</span>
              </div>
              {!connectedPrinter && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs h-6"
                  onClick={checkPrinters}
                >
                  Connect
                </Button>
              )}
            </div> */}
          </div>
        </div>
      </div>

      {/* Receipt Template */}
      <div className="absolute" style={{ left: '-9999px' }}>
        {saleResponse?.data?.sale && (
          <div ref={receiptRef}>
            <ReceiptTemplate
              sale={saleResponse.data.sale}
              store={storeDetails || {
                name: "Your Store",
                address: {
                  street: "",
                  city: "",
                  state: "",
                  zipCode: "",
                //  country: ""
                },
                phone: "",
                currency: currency
              }}
            />
          </div>
        )}
      </div>

      {/* Bill Preview Dialog */}
      {saleResponse?.data?.sale && (
        <BillPreviewDialog
          isOpen={showBillPreview}
          onClose={() => {
            setShowBillPreview(false)
            checkPrinters()
          }}
          sale={saleResponse.data.sale}
          currency={currency}
        />
      )}

      {/* Payment Dialog */}
      <PaymentDialog
        isOpen={showPaymentDialog}
        onClose={() => setShowPaymentDialog(false)}
        totalAmount={total}
        onConfirmPayment={handlePaymentConfirm}
        currency={currency}
      />
    </div>
  )
}

const POSPage = () => {
  return (
    <RoleBasedLayout requiredRole={['admin', 'cashier']}>
      <POSPageContent />
    </RoleBasedLayout>
  )
}

export default POSPage
