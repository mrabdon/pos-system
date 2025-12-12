import mongoose from "mongoose"

const SmsLogSchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    recipients: [{ 
      phone: { type: String, required: true },
      status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
      messageId: String,
      error: String
    }],
    totalRecipients: { type: Number, required: true },
    successfulSends: { type: Number, default: 0 },
    failedSends: { type: Number, default: 0 },
    sentBy: { 
      type: String,
      required: true,
      default: 'system'
    },
    senderId: { type: String, default: 'NanoPOS' }
  },
  { timestamps: true }
)

export default mongoose.models.SmsLog || mongoose.model("SmsLog", SmsLogSchema)
