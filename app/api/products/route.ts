import { type NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongodb"
import Product from "@/lib/models/Product"
import Category from "@/lib/models/Category" // Import Category model
import { getServerSession } from "next-auth"

export async function GET(request: NextRequest) {
  try {
    await dbConnect()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const name = searchParams.get("name")
    const category = searchParams.get("category")
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "50")

    const query: any = { isActive: true }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } },
      ]
    } else if (name) {
      query.name = { $regex: name, $options: "i" }
    }

    // Fix: Handle category properly
    if (category && category !== "all") {
      // Check if it's a valid ObjectId (24 hex characters)
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(category)
      
      if (isObjectId) {
        // If it's an ObjectId, use it directly
        query.category = category
      } else {
        // If it's a category name, look up the category first
        const categoryDoc = await Category.findOne({ 
          name: { $regex: new RegExp(`^${category}$`, "i") },
          isActive: true 
        })
        
        if (categoryDoc) {
          query.category = categoryDoc._id
        } else {
          // Category not found - return empty results
          return NextResponse.json({
            products: [],
            pagination: {
              page,
              limit,
              total: 0,
              pages: 0,
            },
          })
        }
      }
    }

    const products = await Product.find(query)
      .populate("category", "name")
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    const total = await Product.countDocuments(query)

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Error fetching products:", error)
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 })
  }
}

// POST function remains the same...
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await dbConnect()

    const data = await request.json()

    const product = new Product({
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    await product.save()

    return NextResponse.json({ product }, { status: 201 })
  } catch (error) {
    console.error("Error creating product:", error)
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 })
  }
}