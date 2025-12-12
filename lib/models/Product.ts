import mongoose from "mongoose"

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  sku: { type: String, required: true, unique: true },
  barcode: String,
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
  brand: String,
  costPrice: { type: Number, required: true },
  sellingPrice: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  unit: { type: String, default: "pcs" },
  minStockLevel: { type: Number, default: 10 },
  maxStockLevel: { type: Number, default: 1000 },
  currentStock: { type: Number, default: 0 },
  reservedStock: { type: Number, default: 0 },
  locations: [
    {
      storeId: { type: mongoose.Schema.Types.ObjectId, ref: "Store" },
      quantity: Number,
      location: String,
    },
  ],
  suppliers: [{ type: mongoose.Schema.Types.ObjectId, ref: "Supplier" }],
  images: [String],
  isActive: { type: Boolean, default: true },
  trackInventory: { type: Boolean, default: true },
  allowBackorder: { type: Boolean, default: false },
  weight: Number,
  dimensions: {
    length: Number,
    width: Number,
    height: Number,
  },
  expiryDate: Date,
  batchNumber: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

export default mongoose.models.Product || mongoose.model("Product", ProductSchema)
