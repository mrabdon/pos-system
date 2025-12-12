import mongoose from "mongoose"

const stockMovementSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  sku: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ["in", "out", "adjustment"],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  user: {
    type: String,
    required: true
  }
}, {
  timestamps: true
})

export default mongoose.models.StockMovement || mongoose.model("StockMovement", stockMovementSchema)
