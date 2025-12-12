import mongoose from "mongoose"

const SaleSchema = new mongoose.Schema({
  saleNumber: { type: String, required: true, unique: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  cashierId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true },
  items: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
      quantity: { type: Number, required: true },
      unitPrice: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },
  ],
  subtotal: { type: Number, required: true },
  totalDiscount: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  payments: [
    {
      method: { type: String, enum: ["cash", "card", "mobile", "bank_transfer"], required: true },
      amount: { type: Number, required: true },
      amountTendered: { type: Number }, // For cash payments, the amount given by customer
      change: { type: Number, default: 0 }, // For cash payments, the change to return
      reference: String,
      status: { type: String, enum: ["pending", "completed", "failed"], default: "completed" },
      timestamp: { type: Date, default: Date.now },
    },
  ],
  remainingBalance: { type: Number, default: 0 }, // For partial payments
  paymentStatus: { type: String, enum: ["fully_paid", "partially_paid", "unpaid"], default: "unpaid" },
  status: { type: String, enum: ["pending", "completed", "cancelled", "refunded"], default: "completed" },
  notes: String,
  loyaltyPointsEarned: { type: Number, default: 0 },
  loyaltyPointsUsed: { type: Number, default: 0 },
  tableNumber: String,
  tip: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

export default mongoose.models.Sale || mongoose.model("Sale", SaleSchema)
