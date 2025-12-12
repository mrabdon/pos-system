"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Scan, Camera, Download, Package, Printer } from "lucide-react"
import { useApi, apiCall } from "@/hooks/use-api"
import { useToast } from "@/hooks/use-toast"

interface Product {
  _id: string
  name: string
  sku: string
  barcode: string
  price: number
  currentStock: number
  category: string
}

export default function BarcodePage() {
  const [isScanning, setIsScanning] = useState(false)
  const [scannedCode, setScannedCode] = useState("")
  const [manualCode, setManualCode] = useState("")
  const [batchCodes, setBatchCodes] = useState("")
  const [scanHistory, setScanHistory] = useState<Array<{ code: string; timestamp: Date; product?: Product }>>([])
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const { toast } = useToast()

  // Fetch products for barcode lookup
  const { data: productsData } = useApi<{ products: Product[] }>("/api/products")
  const products = productsData?.products || []

  // Simulate barcode scanner
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === "Enter" && scannedCode) {
        handleBarcodeScanned(scannedCode)
        setScannedCode("")
      } else if (event.key.length === 1) {
        setScannedCode((prev) => prev + event.key)
      }
    }

    if (isScanning) {
      window.addEventListener("keypress", handleKeyPress)
      return () => window.removeEventListener("keypress", handleKeyPress)
    }
  }, [isScanning, scannedCode])

  const handleBarcodeScanned = async (code: string) => {
    const product = products.find((p) => p.barcode === code || p.sku === code)

    const scanEntry = {
      code,
      timestamp: new Date(),
      product,
    }

    setScanHistory((prev) => [scanEntry, ...prev.slice(0, 49)]) // Keep last 50 scans

    if (product) {
      toast({
        title: "Product Found",
        description: `${product.name} - $${product.price.toFixed(2)}`,
      })
    } else {
      toast({
        title: "Product Not Found",
        description: `No product found for barcode: ${code}`,
        variant: "destructive",
      })
    }
  }

  const handleManualScan = () => {
    if (manualCode.trim()) {
      handleBarcodeScanned(manualCode.trim())
      setManualCode("")
    }
  }

  const handleBatchScan = () => {
    const codes = batchCodes.split("\n").filter((code) => code.trim())
    codes.forEach((code) => handleBarcodeScanned(code.trim()))
    setBatchCodes("")
    toast({
      title: "Batch Scan Complete",
      description: `Processed ${codes.length} barcodes`,
    })
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setCameraEnabled(true)
      }
    } catch (error) {
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please check permissions.",
        variant: "destructive",
      })
    }
  }

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
      setCameraEnabled(false)
    }
  }

  const generateBarcode = async (productId: string) => {
    try {
      const { data, error } = await apiCall(`/api/products/${productId}/barcode`, {
        method: "POST",
      })

      if (error) {
        throw new Error(error)
      }

      toast({
        title: "Barcode Generated",
        description: "New barcode has been assigned to the product",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate barcode",
        variant: "destructive",
      })
    }
  }

  const printLabels = (selectedProducts: Product[]) => {
    // Simulate label printing
    toast({
      title: "Printing Labels",
      description: `Sending ${selectedProducts.length} labels to printer...`,
    })
  }

  const exportScanHistory = () => {
    const csv = [
      "Timestamp,Barcode,Product Name,SKU,Price,Stock",
      ...scanHistory.map((scan) =>
        [
          scan.timestamp.toISOString(),
          scan.code,
          scan.product?.name || "Unknown",
          scan.product?.sku || "",
          scan.product?.price || "",
          scan.product?.currentStock || "",
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `scan-history-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Barcode Management</h1>
          <p className="text-muted-foreground">Scan, generate, and manage product barcodes</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportScanHistory}>
            <Download className="h-4 w-4 mr-2" />
            Export History
          </Button>
        </div>
      </div>

      <Tabs defaultValue="scanner" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="scanner">Scanner</TabsTrigger>
          <TabsTrigger value="generator">Generator</TabsTrigger>
          <TabsTrigger value="printer">Label Printer</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="scanner">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Barcode Scanner</CardTitle>
                <CardDescription>Scan barcodes using hardware scanner or camera</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Hardware Scanner</Label>
                  <Switch checked={isScanning} onCheckedChange={setIsScanning} />
                </div>
                {isScanning && (
                  <div className="p-4 border-2 border-dashed border-blue-300 rounded-lg text-center">
                    <Scan className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <p className="text-sm text-muted-foreground">Scanner active - scan a barcode</p>
                    {scannedCode && <p className="text-sm font-mono mt-2">{scannedCode}</p>}
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Manual Entry</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter barcode manually"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleManualScan()}
                    />
                    <Button onClick={handleManualScan}>Scan</Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Camera Scanner</Label>
                  <div className="space-y-2">
                    {!cameraEnabled ? (
                      <Button onClick={startCamera} className="w-full">
                        <Camera className="h-4 w-4 mr-2" />
                        Start Camera
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <video ref={videoRef} autoPlay playsInline className="w-full h-48 bg-black rounded-lg" />
                        <Button onClick={stopCamera} variant="outline" className="w-full">
                          Stop Camera
                        </Button>
                      </div>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Batch Scan</Label>
                  <Textarea
                    placeholder="Enter multiple barcodes (one per line)"
                    value={batchCodes}
                    onChange={(e) => setBatchCodes(e.target.value)}
                    rows={4}
                  />
                  <Button onClick={handleBatchScan} className="w-full">
                    Process Batch
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Scan History</CardTitle>
                <CardDescription>Recent barcode scans and lookups</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {scanHistory.length > 0 ? (
                    scanHistory.map((scan, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <p className="font-mono text-sm">{scan.code}</p>
                          <p className="text-xs text-muted-foreground">{scan.timestamp.toLocaleTimeString()}</p>
                        </div>
                        <div className="text-right">
                          {scan.product ? (
                            <div>
                              <p className="text-sm font-medium">{scan.product.name}</p>
                              <Badge variant="default">${scan.product.price.toFixed(2)}</Badge>
                            </div>
                          ) : (
                            <Badge variant="destructive">Not Found</Badge>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No scans yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="generator">
          <Card>
            <CardHeader>
              <CardTitle>Barcode Generator</CardTitle>
              <CardDescription>Generate and assign barcodes to products</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Current Barcode</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.slice(0, 10).map((product) => (
                    <TableRow key={product._id}>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell>{product.sku}</TableCell>
                      <TableCell>
                        {product.barcode ? (
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded">{product.barcode}</code>
                        ) : (
                          <Badge variant="outline">No Barcode</Badge>
                        )}
                      </TableCell>
                      <TableCell>${(product.price || 0).toFixed(2)}</TableCell>
                      <TableCell>{product.currentStock}</TableCell>
                      <TableCell>
                        <Button size="sm" onClick={() => generateBarcode(product._id)}>
                          {product.barcode ? "Regenerate" : "Generate"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="printer">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Label Templates</CardTitle>
                <CardDescription>Choose label format and design</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="border-2 border-dashed border-gray-300 p-4 rounded-lg text-center cursor-pointer hover:border-blue-500">
                    <Package className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">Standard Label</p>
                    <p className="text-xs text-muted-foreground">30mm x 20mm</p>
                  </div>
                  <div className="border-2 border-dashed border-gray-300 p-4 rounded-lg text-center cursor-pointer hover:border-blue-500">
                    <Package className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">Large Label</p>
                    <p className="text-xs text-muted-foreground">50mm x 30mm</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Label Content</Label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Switch defaultChecked />
                      <Label>Product Name</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch defaultChecked />
                      <Label>Barcode</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch defaultChecked />
                      <Label>Price</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch />
                      <Label>SKU</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch />
                      <Label>Category</Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Print Queue</CardTitle>
                <CardDescription>Select products to print labels</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => printLabels(products.slice(0, 5))}>
                      <Printer className="h-4 w-4 mr-2" />
                      Print Selected
                    </Button>
                    <Button size="sm" variant="outline">
                      Print All
                    </Button>
                    <Button size="sm" variant="outline">
                      Clear Queue
                    </Button>
                  </div>

                  <div className="border rounded-lg p-4">
                    <h4 className="font-medium mb-2">Preview</h4>
                    <div className="bg-white border-2 border-dashed border-gray-300 p-4 text-center">
                      <div className="text-xs font-mono">||||| |||| |||||</div>
                      <div className="text-sm font-medium mt-1">Sample Product</div>
                      <div className="text-lg font-bold">$19.99</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Printer Status</Label>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Zebra ZD420 - Ready</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Scanner Settings</CardTitle>
                <CardDescription>Configure barcode scanner behavior</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Auto-scan on focus</Label>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Sound on scan</Label>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Vibrate on scan</Label>
                  <Switch />
                </div>
                <div className="space-y-2">
                  <Label>Scan timeout (seconds)</Label>
                  <Input type="number" defaultValue="5" />
                </div>
                <div className="space-y-2">
                  <Label>Supported formats</Label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Switch defaultChecked />
                      <Label>Code 128</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch defaultChecked />
                      <Label>EAN-13</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch defaultChecked />
                      <Label>UPC-A</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch />
                      <Label>QR Code</Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Printer Settings</CardTitle>
                <CardDescription>Configure label printer options</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Default Printer</Label>
                  <select className="w-full p-2 border rounded">
                    <option>Zebra ZD420</option>
                    <option>Brother QL-800</option>
                    <option>DYMO LabelWriter</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Print Quality</Label>
                  <select className="w-full p-2 border rounded">
                    <option>High (300 DPI)</option>
                    <option>Medium (200 DPI)</option>
                    <option>Low (150 DPI)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Label Size</Label>
                  <select className="w-full p-2 border rounded">
                    <option>30mm x 20mm</option>
                    <option>50mm x 30mm</option>
                    <option>Custom</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <Label>Auto-cut labels</Label>
                  <Switch defaultChecked />
                </div>
                <div className="space-y-2">
                  <Label>Print density</Label>
                  <Input type="range" min="1" max="10" defaultValue="5" />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
