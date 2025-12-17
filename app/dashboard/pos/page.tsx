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
import { Search, ShoppingCart, Plus, Minus, Trash2, CreditCard, Scan, User, Printer, Receipt, Loader2, Calculator, X, ChevronLeft, ChevronRight, Check } from "lucide-react"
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
import { motion } from "framer-motion"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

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

interface Customer {
  _id: string
  name: string
  phone?: string
  email?: string
  address?: string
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

interface ReceiptData {
  storeName: string
  address: string
  phone: string
  items: Array<{
    name: string
    quantity: number
    price: number
  }>
  subtotal: number
  discount: number
  total: number
  cash: number
  change: number
  receiptNo: string
  date: string
  time: string
  cashier: string
  customer?: {
    name: string
    phone: string
  }
}

// Receipt Dialog Component
function ReceiptDialog({ 
  receiptData, 
  isOpen, 
  onClose, 
  currency 
}: { 
  receiptData: ReceiptData 
  isOpen: boolean 
  onClose: () => void 
  currency: string 
}) {
  const receiptRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  const handlePrint = async () => {
    try {
      // Try to print using the printer service
      const result = await printerService.printReceipt(receiptData)
      
      if (result.success) {
        toast({
          title: "Print Successful",
          description: result.message,
        })
      } else {
        // Show message that printing is not available
        toast({
          title: "Printing Not Available",
          description: result.message || "Please use the printer service to print receipts",
          variant: "default"
        })
      }
    } catch (error) {
      console.error('Print error:', error)
      toast({
        title: "Print Error",
        description: "Failed to print receipt",
        variant: "destructive"
      })
    }
  }

  if (!isOpen) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
  <div className="flex flex-col items-center text-center">
    {/* Success animation */}
    <div className="flex justify-center mb-4">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: "spring" }}
        className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center"
      >
        <Check className="h-6 w-6 text-white" />
      </motion.div>
    </div>
    
    {/* DialogTitle handles the heading - DON'T add another h2 inside */}
    <DialogTitle className="text-xl font-bold">
      Sale Completed
    </DialogTitle>
    
    {/* Subtitle - regular paragraph */}
    <p className="text-sm text-gray-500 mt-1">
      Receipt #{receiptData.receiptNo}
    </p>
  </div>
</DialogHeader>
        
        {/* Receipt Preview */}
        <div className="bg-gray-50 p-4 rounded-lg border max-h-[400px] overflow-y-auto">
          <div ref={receiptRef} className="receipt-preview">
            {/* Store Info */}
            {/* <div className="text-center mb-4">
              <h3 className="font-bold text-lg">{receiptData.storeName}</h3>
              {receiptData.address && (
                <p className="text-xs text-gray-600">{receiptData.address}</p>
              )}
              {receiptData.phone && (
                <p className="text-xs text-gray-600">Tel: {receiptData.phone}</p>
              )}
            </div> */}

            {/* <Separator className="my-3" /> */}

            {/* Receipt Info */}
            <div className="flex justify-between text-sm mb-2">
              <div>
                <div className="font-medium">Receipt #</div>
                <div>{receiptData.receiptNo}</div>
              </div>
              <div className="text-right">
                <div className="font-medium">Date & Time</div>
                <div>
                  {receiptData.date} {receiptData.time}
                </div>
              </div>
            </div>

            <div className="text-sm mb-3">
              <div className="font-medium">Cashier</div>
              <div>{receiptData.cashier}</div>
            </div>

            {/* Customer */}
            {receiptData.customer && (
              <div className="text-sm mb-4 p-2 bg-blue-50 rounded border border-blue-100">
                <div className="font-medium text-blue-700">Customer</div>
                <div>{receiptData.customer.name}</div>
                {receiptData.customer.phone && (
                  <div className="text-xs">Phone: {receiptData.customer.phone}</div>
                )}
              </div>
            )}

            <Separator className="my-3" />

            {/* Items */}
            <div className="mb-4">
              <div className="font-medium text-sm mb-2">ITEMS</div>
              <div className="space-y-1">
                {receiptData.items.map((item, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <div className="flex-1">
                      <span className="font-medium">{item.quantity} x</span> {item.name}
                    </div>
                    <div className="font-medium">
                      {item.price.toFixed(2)} {currency}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator className="my-3" />

            {/* Totals */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span className="font-medium">
                  {receiptData.subtotal.toFixed(2)} {currency}
                </span>
              </div>
              
              {receiptData.discount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount:</span>
                  <span className="font-medium">
                    -{receiptData.discount.toFixed(2)} {currency}
                  </span>
                </div>
              )}
              
              <div className="flex justify-between font-bold text-base pt-2 border-t">
                <span>TOTAL:</span>
                <span>
                  {receiptData.total.toFixed(2)} {currency}
                </span>
              </div>
              
              <div className="flex justify-between text-sm pt-2">
                <span>Cash:</span>
                <span className="font-medium">
                  {receiptData.cash.toFixed(2)} {currency}
                </span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span>Change:</span>
                <span className="font-medium">
                  {receiptData.change.toFixed(2)} {currency}
                </span>
              </div>
            </div>

            {/* <Separator className="my-4" /> */}

            {/* Footer */}
            {/* <div className="text-center">
              <p className="text-sm text-gray-600">Thank you for your business!</p>
              <p className="text-xs text-gray-500 mt-1">
                {new Date().getFullYear()} {receiptData.storeName}
              </p>
            </div> */}
          </div>
        </div>

        <DialogFooter className="sm:justify-between gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Close
          </Button>
          <Button
            onClick={handlePrint}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            <Printer className="h-4 w-4 mr-2" />
            Print Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
// This is a client component that handles the POS interface
function POSPageContent() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const categoriesContainerRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()
  
  // State variables
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerSearch, setCustomerSearch] = useState("")
  const [customerSearchResults, setCustomerSearchResults] = useState<Customer[]>([])
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false)
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  })
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("")
  const [productNameFilter, setProductNameFilter] = useState("")
  const [searchName, setSearchName] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [customer, setCustomer] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [discount, setDiscount] = useState(0)
  const [notes, setNotes] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [connectedPrinter, setConnectedPrinter] = useState<Printer | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)
  const cartItemsRef = useRef<HTMLDivElement>(null)
  const [cart, setCart] = useState<CartItem[]>([])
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
  
  // Receipt Dialog State
  const [showReceiptDialog, setShowReceiptDialog] = useState(false)
  const [currentReceiptData, setCurrentReceiptData] = useState<ReceiptData | null>(null)
  
  // Store Details
  const [storeDetails, setStoreDetails] = useState<{
    name: string;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
    };
    phone: string;
    email?: string;
    taxNumber?: string;
  } | null>(null)

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=/dashboard/pos')
    }
  }, [status, router])

  // Focus search input on load and handle barcode scanner input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Tab' || e.key === 'Backspace') {
        if (searchInputRef.current) {
          searchInputRef.current.focus()
          
          if (e.key.length === 1 && /[0-9a-zA-Z]/.test(e.key)) {
            const currentValue = searchInputRef.current.value || ''
            searchInputRef.current.value = currentValue + e.key
            e.preventDefault()
          }
          
          if (e.key === 'Enter') {
            const searchTerm = searchInputRef.current.value.trim()
            if (searchTerm) {
              handleBarcodeScan(searchTerm)
              searchInputRef.current.value = ''
              searchInputRef.current.focus()
            }
            e.preventDefault()
          }
        }
      }
    }

    if (searchInputRef.current) {
      searchInputRef.current.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Fetch store details
  useEffect(() => {
    const fetchStoreDetails = async () => {
      try {
        const response = await fetch('/api/store')
        const data = await response.json()
        if (data.store) {
          const store = data.store
          
          setStoreDetails({
            name: store.name,
            address: {
              street: store.address?.street || '',
              city: store.address?.city || '',
              state: store.address?.state || '',
              zipCode: store.address?.zipCode || '',
            },
            phone: store.phone || '',
            email: store.email,
            taxNumber: store.taxNumber
          })
        }
      } catch (error) {
        console.error('Error fetching store details:', error)
      }
    }
  
    fetchStoreDetails()
  }, [])

  // Debounce search term
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)

    return () => {
      clearTimeout(timerId)
    }
  }, [searchTerm])

  // Auto-scroll cart to bottom when items change
  useEffect(() => {
    if (cartItemsRef.current) {
      cartItemsRef.current.scrollTop = cartItemsRef.current.scrollHeight
    }
  }, [cart])

  // Debounce customer search
  useEffect(() => {
    const timerId = setTimeout(() => {
      searchCustomers(customerSearch)
    }, 300)

    return () => {
      clearTimeout(timerId)
    }
  }, [customerSearch])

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

  // Get store settings including currency
  const { data: storeData } = useApi<{ store: { currency: string } }>("/api/store/settings")

  const products = productsData?.products || []
  const categories = ["all", ...(categoriesData?.categories?.map((cat) => cat.name) || [])]
  const currency = storeData?.store?.currency || "PHP"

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
  
  const hasItemDiscounts = cart.some(item => item.discount && item.discount > 0)
  const cartDiscount = hasItemDiscounts ? 0 : (subtotal * discount) / 100
  const total = subtotal - (hasItemDiscounts ? totalItemDiscount : cartDiscount)

  // Update initial payment amount when total changes
  useEffect(() => {
    if (cart.length > 0) {
      // Only update if the payment amount is different from total
      setPayments(prevPayments => {
        if (prevPayments[0]?.amount === total && prevPayments.length === 1) {
          return prevPayments // No change needed
        }
        
        // Update first payment to match total
        const newPayments = [...prevPayments]
        if (newPayments.length === 0) {
          newPayments.push({ method: "cash", amount: total })
        } else {
          newPayments[0] = { 
            ...newPayments[0], 
            method: "cash", 
            amount: total 
          }
        }
        return newPayments
      })
      setRemainingAmount(0)
    } else {
      // Clear cart, reset payments
      setPayments([{ method: "cash", amount: 0 }])
      setRemainingAmount(0)
    }
  }, [total, cart.length])

  // Functions
  const searchCustomers = async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setCustomerSearchResults([])
      return
    }

    try {
      setIsSearchingCustomers(true)
      const response = await fetch(`/api/customers?search=${encodeURIComponent(searchTerm)}`)
      const data = await response.json()
      if (data.customers) {
        setCustomerSearchResults(data.customers.slice(0, 5))
      }
    } catch (error) {
      console.error('Error searching customers:', error)
      toast({
        title: "Error",
        description: "Failed to search customers",
        variant: "destructive",
      })
    } finally {
      setIsSearchingCustomers(false)
    }
  }

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCustomerSearchResults([])
    setCustomerSearch("")
    
    toast({
      title: "Customer Selected",
      description: `${customer.name} added to sale`,
    })
  }

  const handleClearCustomer = () => {
    setSelectedCustomer(null)
    setCustomerSearch("")
    setCustomerSearchResults([])
  }

  const handleCreateCustomer = async () => {
    if (!newCustomer.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Customer name is required",
        variant: "destructive",
      })
      return
    }

    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCustomer),
      })

      const data = await response.json()

      if (data.customer) {
        setSelectedCustomer(data.customer)
        setShowCustomerForm(false)
        setNewCustomer({
          name: "",
          phone: "",
          email: "",
          address: "",
        })
        
        toast({
          title: "Success",
          description: "Customer created and added to sale",
        })
      }
    } catch (error) {
      console.error('Error creating customer:', error)
      toast({
        title: "Error",
        description: "Failed to create customer",
        variant: "destructive",
      })
    }
  }

  const handleBarcodeScan = async (barcode: string) => {
    if (!barcode) return
    
    try {
      const response = await fetch(`/api/products?search=${barcode}`)
      const data = await response.json()
      
      if (data.products && data.products.length > 0) {
        const product = data.products[0]
        addToCart(product)
        
        toast({
          title: 'Product added',
          description: `Added ${product.name} to cart`,
        })
        
        if (typeof window !== 'undefined' && window.Audio) {
          const audio = new Audio('/sounds/beep.mp3')
          audio.play().catch(e => console.log('Audio play failed:', e))
        }
        
        setSearchTerm('')
        setDebouncedSearchTerm('')
      } else {
        toast({
          title: 'Product not found',
          description: `No product found with SKU: ${barcode}`,
          variant: 'destructive'
        })
        
        if (typeof window !== 'undefined' && window.Audio) {
          const audio = new Audio('/sounds/error.mp3')
          audio.play().catch(e => console.log('Audio play failed:', e))
        }
      }
    } catch (error) {
      console.error('Error looking up product:', error)
      toast({
        title: 'Error',
        description: 'Failed to look up product',
        variant: 'destructive'
      })
    } finally {
      if (searchInputRef.current) {
        searchInputRef.current.value = ''
        searchInputRef.current.focus()
      }
    }
  }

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
    setSelectedCustomer(null)
  }

  const handlePrintReceipt = async (sale: Sale) => {
    if (!receiptRef.current) return

    try {
      if (!connectedPrinter) {
        const printerFound = await checkPrinters()
        if (!printerFound) {
          setShowBillPreview(true)
          return
        }
      }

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

  // Payment handlers with useCallback to prevent infinite loops
  const handleAmountTenderedChange = useCallback((value: string, index: number) => {
    const amountTendered = Math.round((parseFloat(value) || 0) * 100) / 100
    setPayments(prevPayments => {
      const payment = prevPayments[index]
      const change = payment.method === "cash" 
        ? Math.round(Math.max(0, amountTendered - payment.amount) * 100) / 100 
        : 0

      const newPayments = [...prevPayments]
      newPayments[index] = {
        ...newPayments[index],
        amountTendered,
        change,
      }
      return newPayments
    })
  }, [])

  const handlePaymentMethodChange = useCallback((value: string, index: number) => {
    setPayments(prevPayments => {
      const newPayments = [...prevPayments]
      newPayments[index] = {
        ...newPayments[index],
        method: value,
        amountTendered: undefined,
        change: undefined,
      }
      return newPayments
    })
  }, [])

  const handleAmountChange = useCallback((value: string, index: number) => {
    const amount = Math.round((parseFloat(value) || 0) * 100) / 100
    setPayments(prevPayments => {
      const newPayments = [...prevPayments]
      newPayments[index] = { ...newPayments[index], amount }
      
      // Calculate remaining amount
      const totalPaid = newPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0)
      setRemainingAmount(Math.max(0, total - totalPaid))
      
      return newPayments
    })
  }, [total])

  const handleReferenceChange = useCallback((value: string, index: number) => {
    setPayments(prevPayments => {
      const newPayments = [...prevPayments]
      newPayments[index] = { ...newPayments[index], reference: value }
      return newPayments
    })
  }, [])

  const handleRemovePayment = useCallback((index: number) => {
    setPayments(prevPayments => {
      const newPayments = prevPayments.filter((_, i) => i !== index)
      
      // Calculate remaining after removal
      const totalPaid = newPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0)
      setRemainingAmount(Math.max(0, total - totalPaid))
      
      return newPayments
    })
  }, [total])

  const handleAddPayment = useCallback(() => {
    if (remainingAmount <= 0) {
      toast({
        title: "Cannot add more payments",
        description: "The total amount has already been covered",
        variant: "destructive",
      })
      return
    }
    setPayments(prevPayments => [...prevPayments, { method: "cash", amount: remainingAmount }])
  }, [remainingAmount, toast])

  // Replace the handlePaymentConfirm function with this:
const handlePaymentConfirm = async () => {
  if (cart.length === 0) {
    toast({
      title: "Empty Cart",
      description: "Please add items to cart before checkout.",
      variant: "destructive"
    })
    return
  }

  if (!session?.user?.id) {
    toast({
      title: "Authentication Required",
      description: "Please sign in to complete your purchase.",
      variant: "destructive"
    })
    router.push('/auth/signin?callbackUrl=/dashboard/pos')
    return
  }

  setIsProcessing(true)

  try {
    // Calculate total paid
    const totalPaid = payments.reduce((sum, payment) => sum + (payment.amount || 0), 0)
    const paymentStatus = totalPaid >= total ? "fully_paid" : "partially_paid"

    // Get cash payment details
    const cashPayment = payments.find(p => p.method === 'cash')
    const cashAmount = cashPayment?.amountTendered || total
    const changeAmount = cashPayment?.change || 0

    // Prepare sale data
    const saleData = {
      items: cart.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        unitPrice: item.price,
        total: item.price * item.quantity,
        discount: item.discount || 0,
        discountType: item.discountType || 'none'
      })),
      subtotal,
      totalDiscount: cartDiscount + totalItemDiscount,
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
      customerDetails: selectedCustomer ? {
        name: selectedCustomer.name,
        phone: selectedCustomer.phone,
        email: selectedCustomer.email,
        address: selectedCustomer.address
      } : undefined
    }

    // Call API to create sale
    const { data, error } = await apiCall<{ sale: Sale }>("/api/sales", {
      method: "POST",
      body: JSON.stringify(saleData),
    })

    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive"
      })
      return
    }

    if (data?.sale) {
      // Prepare receipt data for dialog
      const receiptData = {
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
        discount: hasItemDiscounts ? totalItemDiscount : cartDiscount,
        total,
        cash: cashAmount,
        change: changeAmount,
        receiptNo: data.sale.saleNumber,
        date: format(new Date(), "dd/MM/yyyy"),
        time: format(new Date(), "hh:mm a"),
        cashier: session.user.name || "Cashier",
        customer: selectedCustomer ? {
          name: selectedCustomer.name,
          phone: selectedCustomer.phone || ""
        } : undefined
      }

      // Store receipt data for dialog
      setCurrentReceiptData(receiptData)

      // Show success message
      toast({
        title: paymentStatus === "fully_paid" ? "Sale Completed" : "Partial Payment Recorded",
        description: `Sale ${data.sale.saleNumber} ${paymentStatus === "fully_paid" ? "completed" : "recorded"} successfully!`,
      })

      // Play success sound
      if (typeof window !== 'undefined' && window.Audio) {
        try {
          const audio = new Audio('/sounds/success.mp3')
          audio.play().catch(e => console.log('Audio play failed:', e))
        } catch (e) {
          console.log('Sound playback error:', e)
        }
      }

      // Reset cart and show receipt dialog
      clearCart()
      setIsProcessing(false)
      setShowReceiptDialog(true)
      
      // Refresh product list
      await refetchProducts()
    }
  } catch (error) {
    console.error("Error creating sale:", error)
    toast({
      title: "Error",
      description: error instanceof Error ? error.message : "Failed to create sale",
      variant: "destructive"
    })
    
    // Play error sound
    if (typeof window !== 'undefined' && window.Audio) {
      try {
        const audio = new Audio('/sounds/error.mp3')
        audio.play().catch(e => console.log('Audio play failed:', e))
      } catch (e) {
        console.log('Sound playback error:', e)
      }
    }
  } finally {
    setIsProcessing(false)
  }
}


  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoriesContainerRef.current) {
      const scrollAmount = 200
      const currentScroll = categoriesContainerRef.current.scrollLeft
      const newScroll = direction === 'left' 
        ? currentScroll - scrollAmount 
        : currentScroll + scrollAmount
      
      categoriesContainerRef.current.scrollTo({
        left: newScroll,
        behavior: 'smooth'
      })
    }
  }

  // Payment section component
  const paymentSection = (
    <div className="space-y-4">
      <Separator />
      {payments.map((payment, index) => (
        <div key={index} className="space-y-2 border p-3 rounded-lg">
          {payment.method === "cash" && (
            <div className="space-y-2">
              <Label>Cash</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Enter cash amount"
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
    <div className="h-[calc(100vh-10rem)] bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">POS System</h1>
          <div className="flex items-center space-x-4">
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4">
          <div className="relative items-center py-4">
            {/* Categories container */}
            <div className='flex bg-white p-4 rounded-md'>
              <div 
                ref={categoriesContainerRef}
                className="flex-1 overflow-x-auto scrollbar-hide"
              >
                <div className="flex space-x-2 py-1 min-w-max">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`
                        px-4 py-3 rounded-lg border transition-all duration-200
                        flex flex-col items-center justify-center min-w-[120px]
                        h-[70px] shrink-0
                        ${selectedCategory === category 
                          ? 'bg-blue-600 text-white border-blue-600 shadow-md' 
                          : 'bg-gray-200 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
                        }
                      `}
                    >
                      <span className="font-medium text-sm">
                        {category === "all" ? "All Products" : category}
                      </span>
                      {selectedCategory === category && (
                        <div className="mt-1">
                          <div className="h-1 w-6 bg-white/50 rounded-full"></div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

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
            {/* Bill Summary */}
            <div className="space-y-4">
              <div className="space-y-3">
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
    disabled={cart.length === 0 || isProcessing}
    onClick={handlePaymentConfirm} // Changed from () => handlePaymentConfirm(payments)
  >
    {isProcessing ? (
      <>
        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
        Processing...
      </>
    ) : (
      <>
        <CreditCard className="h-5 w-5 mr-2" />
        Pay {formatCurrency(total, currency)}
      </>
    )}
  </Button>
</div>
          </div>
        </div>
      </div>

      {/* Receipt Template (hidden) */}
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
  onConfirmPayment={handlePaymentConfirm} // No parameters needed now
  currency={currency}
/>

      {/* Receipt Dialog */}
      {showReceiptDialog && currentReceiptData && (
        <ReceiptDialog
          receiptData={currentReceiptData}
          isOpen={showReceiptDialog}
          onClose={() => {
            setShowReceiptDialog(false)
            setCurrentReceiptData(null)
          }}
          currency={currency}
        />
      )}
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