import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Product from "@/lib/models/Product"
import { getServerSession } from "next-auth"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    // Generate a unique barcode (EAN-13 format)
    const generateBarcode = () => {
      const prefix = "123" // Company prefix
      const productCode = Math.floor(Math.random() * 1000000000)
        .toString()
        .padStart(9, "0")
      const code = prefix + productCode

      // Calculate check digit for EAN-13
      let sum = 0
      for (let i = 0; i < 12; i++) {
        sum += Number.parseInt(code[i]) * (i % 2 === 0 ? 1 : 3)
      }
      const checkDigit = (10 - (sum % 10)) % 10

      return code + checkDigit
    }

    let barcode = generateBarcode()

    // Ensure barcode is unique
    let existingProduct = await Product.findOne({ barcode })
    while (existingProduct) {
      barcode = generateBarcode()
      existingProduct = await Product.findOne({ barcode })
    }

    const product = await Product.findByIdAndUpdate(params.id, { barcode, updatedAt: new Date() }, { new: true })

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    return NextResponse.json({ product, barcode })
  } catch (error) {
    console.error("Error generating barcode:", error)
    return NextResponse.json({ error: "Failed to generate barcode" }, { status: 500 })
  }
}
