import mongoose from "mongoose"

const SupplierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  contactPerson: String,
  email: String,
  phone: String,
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
  },
  taxNumber: String,
  paymentTerms: String,
  creditLimit: Number,
  currentBalance: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

export default mongoose.models.Supplier || mongoose.model("Supplier", SupplierSchema)
