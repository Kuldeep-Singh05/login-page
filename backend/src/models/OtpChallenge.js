import mongoose from "mongoose";

const otpChallengeSchema = new mongoose.Schema(
  {
    purpose: { type: String, enum: ["register", "reset"], required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    channel: { type: String, enum: ["email", "phone"], required: true },
    destination: { type: String, required: true },
    otpHash: { type: String, required: true },
    verified: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

otpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpChallenge = mongoose.model("OtpChallenge", otpChallengeSchema);
