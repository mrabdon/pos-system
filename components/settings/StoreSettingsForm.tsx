'use client'

import { useState, useEffect } from 'react'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/components/ui/use-toast'
import { Loader2, Plus, Trash2, Printer, Building2, MapPin, AlertCircle, Settings } from 'lucide-react'

interface StoreSettingsFormProps {
  onError?: (error: string) => void
}

type StoreFormData = {
  name: string
  phone: string
  email?: string
  taxNumber?: string
  currency: string
  timezone: string
  'address.street': string
  'address.city': string
  'address.state': string
  'address.zipCode': string
  'address.country': string
  autoBackup: boolean
  lowStockAlerts: boolean
  loyaltyProgram: boolean
  multiCurrency: boolean
  isActive: boolean
}

type StoreData = {
  name: string
  address: {
    street: string
    city: string
    state: string
    zipCode: string
    country: string
  }
  phone: string
  email: string
  taxNumber: string
  currency: string
  timezone: string
  printers: Array<{
    name: string
    type: "receipt" | "label" | "kitchen" | "thermal"
    connection: string
    isDefault: boolean
  }>
  settings: {
    autoBackup: boolean
    lowStockAlerts: boolean
    loyaltyProgram: boolean
    multiCurrency: boolean
  }
  isActive: boolean
  createdAt: string
  updatedAt: string
}

type Printer = {
  name: string
  type: "receipt" | "label" | "kitchen" | "thermal"
  connection: string
  isDefault: boolean
}

export const StoreSettingsForm: FC<StoreSettingsFormProps> = ({ onError }) => {
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [printers, setPrinters] = useState<Printer[]>([])
  const { toast } = useToast()
  
  const { register, handleSubmit, reset, formState: { errors }, watch, setValue } = useForm<StoreFormData>({
    mode: 'onBlur',
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      taxNumber: '',
      currency: 'PHP',
      timezone: 'Asia/Manila',
      'address.street': '',
      'address.city': '',
      'address.state': '',
      'address.zipCode': '',
      'address.country': '',
      autoBackup: true,
      lowStockAlerts: true,
      loyaltyProgram: false,
      multiCurrency: false,
      isActive: true
    },
    resolver: async (data) => {
      const errors: Record<string, { type: string; message: string }> = {}
      
      if (!data.name) {
        errors.name = { type: 'required', message: 'Store name is required' }
      }
      
      if (!data.phone) {
        errors.phone = { type: 'required', message: 'Phone number is required' }
      }
      
      if (!data['address.street']) {
        errors['address.street'] = { type: 'required', message: 'Street address is required' }
      }
      
      if (!data['address.city']) {
        errors['address.city'] = { type: 'required', message: 'City is required' }
      }
      
      if (!data['address.country']) {
        errors['address.country'] = { type: 'required', message: 'Country is required' }
      }
      
      return {
        values: data as any,
        errors
      } as const
    }
  })

  useEffect(() => {
    const fetchStoreData = async () => {
      try {
        const response = await fetch('/api/store', {
          credentials: 'include'
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch store data');
        }
        
        const data = await response.json();
        
        if (data.store) {
          const { address, printers: storePrinters, settings, ...storeData } = data.store;
          
          reset({
            ...storeData,
            // Flatten the address object for the form
            'address.street': address?.street || '',
            'address.city': address?.city || '',
            'address.state': address?.state || '',
            'address.zipCode': address?.zipCode || '',
            'address.country': address?.country || '',
            // Settings
            autoBackup: settings?.autoBackup ?? true,
            lowStockAlerts: settings?.lowStockAlerts ?? true,
            loyaltyProgram: settings?.loyaltyProgram ?? false,
            multiCurrency: settings?.multiCurrency ?? false,
            isActive: storeData.isActive ?? true
          });
          
          // Set printers
          setPrinters(storePrinters || []);
        }
      } catch (error) {
        console.error('Error fetching store data:', error)
        const errorMessage = error instanceof Error ? error.message : 'Failed to load store settings'
        toast({
          title: 'Error',
          description: errorMessage,
          variant: 'destructive',
        })
        if (onError) {
          onError(errorMessage)
        }
      } finally {
        setIsLoading(false)
      }
    }

    fetchStoreData()
  }, [reset, toast, onError])

  const addPrinter = () => {
    const newPrinter: Printer = {
      name: '',
      type: 'receipt',
      connection: '',
      isDefault: printers.length === 0
    }
    setPrinters([...printers, newPrinter])
  }

  const removePrinter = (index: number) => {
    const updatedPrinters = printers.filter((_, i) => i !== index)
    // If we're removing the default printer, make the first one default
    if (printers[index]?.isDefault && updatedPrinters.length > 0) {
      updatedPrinters[0].isDefault = true
    }
    setPrinters(updatedPrinters)
  }

  const updatePrinter = (index: number, field: keyof Printer, value: any) => {
    const updatedPrinters = [...printers]
    updatedPrinters[index] = { ...updatedPrinters[index], [field]: value }
    
    // If setting this printer as default, unset others
    if (field === 'isDefault' && value === true) {
      updatedPrinters.forEach((printer, i) => {
        if (i !== index) printer.isDefault = false
      })
    }
    
    setPrinters(updatedPrinters)
  }

  const onSubmit = async (formData: StoreFormData) => {
    try {
      setIsSubmitting(true);
      
      // Transform form data to match the Store model
      const storeData = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email || undefined,
        taxNumber: formData.taxNumber || undefined,
        currency: formData.currency,
        timezone: formData.timezone,
        address: {
          street: formData['address.street'],
          city: formData['address.city'],
          state: formData['address.state'],
          zipCode: formData['address.zipCode'],
          country: formData['address.country']
        },
        printers: printers,
        settings: {
          autoBackup: formData.autoBackup,
          lowStockAlerts: formData.lowStockAlerts,
          loyaltyProgram: formData.loyaltyProgram,
          multiCurrency: formData.multiCurrency
        },
        isActive: formData.isActive,
        updatedAt: new Date()
      };

      const response = await fetch('/api/store', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(storeData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save store settings')
      }

      toast({
        title: 'Success',
        description: 'Store settings saved successfully',
      })
    } catch (error) {
      console.error('Error saving store settings:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to save store settings'
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      })
      if (onError) {
        onError(errorMessage)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading store settings...</span>
      </div>
    )
  }
  
  const hasErrors = Boolean(errors && Object.keys(errors).length > 0)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {hasErrors ? (
        <div className="p-4 mb-6 text-red-600 bg-red-50 border border-red-200 rounded-lg">
          <h3 className="font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Validation Errors
          </h3>
          <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
            {Object.entries(errors).map(([field, error]) => (
              <li key={field}>
                {error?.message || `Error in ${field}`}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Store Information */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 pb-2 border-b border-gray-200">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Building2 className="h-4 w-4 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Store Information</h3>
            <p className="text-sm text-gray-600">Basic store details and contact information</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium text-gray-700">Store Name *</Label>
            <Input
              id="name"
              {...register('name', { required: 'Store name is required' })}
              placeholder="Enter store name"
              className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            />
            {errors.name && <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.name.message}
            </p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm font-medium text-gray-700">Phone Number *</Label>
            <Input
              id="phone"
              {...register('phone')}
              placeholder="Enter phone number"
              className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            />
            {errors.phone && <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.phone.message}
            </p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gray-500" />
            <Label className="text-sm font-medium text-gray-700">Address Information</Label>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="address.street" className="text-sm font-medium text-gray-700">Street Address *</Label>
              <Input
                id="address.street"
                {...register('address.street')}
                placeholder="Enter street address"
                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
              {errors['address.street'] && <p className="text-sm text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors['address.street'].message}
              </p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="address.city" className="text-sm font-medium text-gray-700">City *</Label>
              <Input
                id="address.city"
                {...register('address.city')}
                placeholder="Enter city"
                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
              {errors['address.city'] && <p className="text-sm text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors['address.city'].message}
              </p>}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="address.state" className="text-sm font-medium text-gray-700">State/Province</Label>
              <Input
                id="address.state"
                {...register('address.state')}
                placeholder="Enter state/province"
                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address.zipCode" className="text-sm font-medium text-gray-700">Postal Code</Label>
              <Input
                id="address.zipCode"
                {...register('address.zipCode')}
                placeholder="Enter postal code"
                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address.country" className="text-sm font-medium text-gray-700">Country *</Label>
              <Input
                id="address.country"
                {...register('address.country')}
                placeholder="Enter country"
                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
              {errors['address.country'] && <p className="text-sm text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors['address.country'].message}
              </p>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium text-gray-700">Email Address</Label>
            <Input
              id="email"
              type="email"
              {...register('email')}
              placeholder="Enter email address"
              className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="taxNumber" className="text-sm font-medium text-gray-700">Tax Number</Label>
            <Input
              id="taxNumber"
              {...register('taxNumber')}
              placeholder="Enter tax number"
              className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="currency" className="text-sm font-medium text-gray-700">Currency</Label>
            <select
              id="currency"
              {...register('currency', { required: 'Currency is required' })}
              className="flex h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="PHP">Philippine Peso (PHP)</option>
              <option value="USD">US Dollar (USD)</option>
              <option value="EUR">Euro (EUR)</option>
              <option value="GBP">British Pound (GBP)</option>
            </select>
            {errors.currency && <p className="text-sm text-red-500 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.currency.message}
            </p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone" className="text-sm font-medium text-gray-700">Timezone</Label>
            <select
              id="timezone"
              {...register('timezone')}
              className="flex h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="Asia/Manila">Asia/Manila (Philippines)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Europe/London">Europe/London</option>
            </select>
          </div>
        </div>
      </div>

      {/* Printer Settings */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 pb-2 border-b border-gray-200">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Printer className="h-4 w-4 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Printer Configuration</h3>
            <p className="text-sm text-gray-600">Configure receipt and label printers for your store</p>
          </div>
        </div>

        <div className="space-y-6">
          {printers.map((printer, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-6 bg-gray-50/50 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-gray-900 flex items-center gap-2">
                  <Printer className="h-4 w-4 text-purple-600" />
                  Printer {index + 1}
                </h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removePrinter(index)}
                  className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Printer Name</Label>
                  <Input
                    value={printer.name}
                    onChange={(e) => updatePrinter(index, 'name', e.target.value)}
                    placeholder="e.g., HPRT TP805L"
                    className="h-11 border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Type</Label>
                  <Select
                    value={printer.type}
                    onValueChange={(value) => updatePrinter(index, 'type', value as "receipt" | "label" | "kitchen" | "thermal")}
                  >
                    <SelectTrigger className="h-11 border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="receipt">Receipt Printer</SelectItem>
                      <SelectItem value="label">Label Printer</SelectItem>
                      <SelectItem value="kitchen">Kitchen Printer</SelectItem>
                      <SelectItem value="thermal">Thermal Printer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Connection</Label>
                  <Input
                    value={printer.connection}
                    onChange={(e) => updatePrinter(index, 'connection', e.target.value)}
                    placeholder="e.g., USB001, COM1, Network"
                    className="h-11 border-gray-300 focus:border-purple-500 focus:ring-purple-500"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center space-x-3 pt-8">
                    <Switch
                      checked={printer.isDefault}
                      onCheckedChange={(checked) => updatePrinter(index, 'isDefault', checked)}
                    />
                    <Label className="text-sm font-medium text-gray-700">Set as Default</Label>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          <Button
            type="button"
            variant="outline"
            onClick={addPrinter}
            className="w-full h-12 border-dashed border-2 border-gray-300 hover:border-purple-400 hover:bg-purple-50 text-purple-600 hover:text-purple-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Printer
          </Button>
        </div>
      </div>

     

      <div className="flex justify-end pt-6 border-t border-gray-200">
        <Button 
          type="submit" 
          disabled={isSubmitting}
          className="h-12 px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-300"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving Changes...
            </>
          ) : (
            'Save Changes'
          )}
        </Button>
      </div>
    </form>
  )
}
