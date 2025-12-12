import mongoose from "mongoose"

const SmsSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    notifyLkUserId: {
      type: String,
      required: true,
      trim: true
    },
    notifyLkApiKey: {
      type: String,
      required: true,
      trim: true
    },
    notifyLkSenderId: {
      type: String,
      default: 'NanoPOS',
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastUpdatedBy: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
)

// Prevent duplicate settings per user
SmsSettingsSchema.index({ userId: 1 }, { unique: true })

export default mongoose.models.SmsSettings || mongoose.model("SmsSettings", SmsSettingsSchema)
