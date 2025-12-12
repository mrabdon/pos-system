import mongoose from "mongoose"

const StoreSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: String,
    zipCode: String,
    country: { type: String, required: true },
  },
  phone: { type: String, required: true },
  email: String,
  taxNumber: String,
  currency: { type: String, default: "LKR" },
  timezone: { type: String, default: "Asia/Manila" },
  printers: [
    {
      name: { type: String, required: true },
      type: { 
        type: String, 
        enum: ["receipt", "label", "kitchen", "thermal"],
        default: "receipt"
      },
      connection: { type: String, required: true },
      isDefault: { type: Boolean, default: false },
    },
  ],
  settings: {
    autoBackup: { type: Boolean, default: true },
    lowStockAlerts: { type: Boolean, default: true },
    loyaltyProgram: { type: Boolean, default: false },
    multiCurrency: { type: Boolean, default: false },
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
})

// Pre-save middleware to ensure only one printer is default
StoreSchema.pre('save', function(next) {
  if (this.printers && this.printers.length > 0) {
    const defaultPrinters = this.printers.filter(p => p.isDefault);
    if (defaultPrinters.length === 0) {
      // If no default printer, make the first one default
      this.printers[0].isDefault = true;
    } else if (defaultPrinters.length > 1) {
      // If multiple default printers, make only the first one default
      this.printers.forEach((printer, index) => {
        printer.isDefault = index === this.printers.findIndex(p => p.isDefault);
      });
    }
  }
  next();
});

export default mongoose.models.Store || mongoose.model("Store", StoreSchema)
