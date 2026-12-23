import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { OtpChallenge } from "../models/OtpChallenge.js";
import { User } from "../models/User.js";
import { deliverOtp, deliveryMessage } from "../services/otpDelivery.js";
import {
  buildFullName,
  createOtp,
  getPhoneDigits,
  isValidEmail,
  isValidName,
  isValidPhone,
  maskEmail,
  maskPhone,
  sendError,
  toPublicUser,
} from "../utils/userHelpers.js";

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: "7d",
  });
}

async function findUserByIdentifier(identifier = "") {
  const email = identifier.trim().toLowerCase();
  const phone = getPhoneDigits(identifier);

  return User.findOne({
    $or: [{ email }, ...(phone ? [{ phone }] : [])],
  });
}

async function findConflict(email, phone) {
  const emailExists = await User.findOne({ email: email.toLowerCase() });
  if (emailExists) {
    return "This email is already registered. Please login.";
  }

  const phoneExists = await User.findOne({ phone });
  if (phoneExists) {
    return "This phone number is already registered. Please login.";
  }

  return "";
}

function validateName(value, label, required) {
  const trimmed = (value || "").trim();

  if (!trimmed) {
    return required ? `${label} is required.` : "";
  }

  if (trimmed.length < 2) {
    return `${label} must be at least 2 characters.`;
  }

  if (!isValidName(trimmed)) {
    return `${label} can only contain letters.`;
  }

  return "";
}

async function loadChallenge(challengeId, purpose) {
  if (!challengeId) {
    return { error: "Please request a new OTP." };
  }

  const challenge = await OtpChallenge.findById(challengeId);
  if (!challenge || challenge.purpose !== purpose) {
    return { error: "Please request a new OTP." };
  }

  if (challenge.expiresAt.getTime() < Date.now()) {
    await challenge.deleteOne();
    return { error: "This OTP has expired. Please request a new one." };
  }

  return { challenge };
}

export async function login(req, res) {
  const identifier = String(req.body.identifier || "").trim();
  const password = String(req.body.password || "");

  if (!identifier || !password) {
    return sendError(res, 400, "Email, phone number, or password is incorrect.");
  }

  const user = await findUserByIdentifier(identifier);

  if (user && !user.passwordHash) {
    return sendError(res, 401, "This account uses Google sign-in. Continue with Google.");
  }

  const passwordMatches = user?.passwordHash
    ? await bcrypt.compare(password, user.passwordHash)
    : false;

  if (!user || !passwordMatches) {
    return sendError(res, 401, "Email, phone number, or password is incorrect.");
  }

  return res.json({
    ok: true,
    token: signToken(user),
    user: toPublicUser(user),
    message: `Login successful. Welcome, ${user.name}.`,
  });
}

export async function me(req, res) {
  return res.json({
    ok: true,
    user: toPublicUser(req.user),
  });
}

export function googleConfig(_req, res) {
  return res.json({
    ok: true,
    enabled: Boolean(env.googleClientId),
    clientId: env.googleClientId,
  });
}

async function readGoogleProfile({ credential, accessToken }) {
  if (credential) {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    const payload = await response.json();

    if (!response.ok || payload.aud !== env.googleClientId || payload.email_verified !== "true") {
      return null;
    }

    return payload;
  }

  if (!accessToken) {
    return null;
  }

  const response = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const payload = await response.json();

  if (!response.ok || !payload.email || payload.email_verified === false) {
    return null;
  }

  return payload;
}

export async function googleLogin(req, res) {
  if (!env.googleClientId) {
    return sendError(
      res,
      503,
      "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID in backend/.env."
    );
  }

  const credential = String(req.body.credential || "");
  const accessToken = String(req.body.accessToken || "");
  if (!credential && !accessToken) {
    return sendError(res, 400, "Google sign-in failed. Please try again.");
  }

  let profile;
  try {
    profile = await readGoogleProfile({ credential, accessToken });
  } catch {
    return sendError(res, 502, "Could not verify the Google account. Please try again.");
  }

  if (!profile?.email) {
    return sendError(res, 401, "Google sign-in failed. Please try again.");
  }

  const email = String(profile.email).trim().toLowerCase();
  const googleId = String(profile.sub || "");
  let user = await User.findOne({ $or: [{ googleId }, { email }] });

  if (!user) {
    const firstName = String(profile.given_name || profile.name || "Google").trim() || "Google";
    const lastName = String(profile.family_name || "User").trim() || "User";
    const nameParts = { firstName, middleName: "", lastName };

    user = await User.create({
      ...nameParts,
      name: buildFullName(nameParts),
      email,
      phone: "",
      passwordHash: "",
      googleId,
      role: "user",
    });
  } else if (!user.googleId) {
    user.googleId = googleId;
    await user.save();
  }

  return res.json({
    ok: true,
    token: signToken(user),
    user: toPublicUser(user),
    message: `Login successful. Welcome, ${user.name}.`,
  });
}

export async function sendRegisterOtp(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = getPhoneDigits(req.body.phone || "");

  if (!isValidEmail(email)) {
    return sendError(res, 400, "Enter a valid email, like name@email.com.");
  }

  if (!isValidPhone(phone)) {
    return sendError(res, 400, "Enter a valid 10-digit phone number.");
  }

  const conflict = await findConflict(email, phone);
  if (conflict) {
    return sendError(res, 409, conflict);
  }

  const otp = createOtp();
  await OtpChallenge.deleteMany({ purpose: "register", email, phone });

  let delivery;
  try {
    delivery = await deliverOtp({
      channel: "phone",
      email,
      phone,
      otp,
      purpose: "register",
    });
  } catch (error) {
    console.error("Register OTP delivery failed", error);
    return sendError(res, 502, "Could not send OTP. Please try again.");
  }

  const challenge = await OtpChallenge.create({
    purpose: "register",
    email,
    phone,
    channel: delivery.channel,
    destination: delivery.destination,
    otpHash: await bcrypt.hash(otp, 8),
    verified: false,
    expiresAt: new Date(Date.now() + env.otpTtlMs),
  });

  return res.json({
    ok: true,
    challengeId: challenge._id.toString(),
    channel: delivery.channel,
    maskedPhone: maskPhone(phone),
    maskedDestination:
      delivery.channel === "email" ? maskEmail(email) : maskPhone(phone),
    previewUrl: delivery.previewUrl || "",
    message: deliveryMessage(delivery),
  });
}

export async function verifyRegisterOtp(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = getPhoneDigits(req.body.phone || "");
  const otp = String(req.body.otp || "").trim();
  const current = await loadChallenge(req.body.challengeId, "register");

  if (current.error) {
    return sendError(res, 400, current.error);
  }

  if (current.challenge.email !== email || current.challenge.phone !== phone) {
    await current.challenge.deleteOne();
    return sendError(res, 400, "Phone details changed. Please request a new OTP.");
  }

  const matches = await bcrypt.compare(otp, current.challenge.otpHash);
  if (!matches) {
    return sendError(res, 400, "Incorrect OTP. Please try again.");
  }

  current.challenge.verified = true;
  await current.challenge.save();

  return res.json({
    ok: true,
    challengeId: current.challenge._id.toString(),
    message: "OTP verified. Now create your password.",
  });
}

export async function completeRegister(req, res) {
  const firstName = String(req.body.firstName || "").trim();
  const middleName = String(req.body.middleName || "").trim();
  const lastName = String(req.body.lastName || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = getPhoneDigits(req.body.phone || "");
  const password = String(req.body.password || "");
  const current = await loadChallenge(req.body.challengeId, "register");

  if (current.error) {
    return sendError(res, 400, current.error);
  }

  if (current.challenge.email !== email || current.challenge.phone !== phone) {
    return sendError(res, 400, "Phone details changed. Please request a new OTP.");
  }

  if (!current.challenge.verified) {
    return sendError(res, 400, "Verify the OTP before setting a password.");
  }

  const nameError =
    validateName(firstName, "First name", true) ||
    validateName(middleName, "Middle name", false) ||
    validateName(lastName, "Last name", true);

  if (nameError) {
    return sendError(res, 400, nameError);
  }

  if (password.length < 6) {
    return sendError(res, 400, "Password must be at least 6 characters.");
  }

  const conflict = await findConflict(email, phone);
  if (conflict) {
    return sendError(res, 409, conflict);
  }

  const nameParts = { firstName, middleName, lastName };

  try {
    await User.create({
      ...nameParts,
      name: buildFullName(nameParts),
      email,
      phone,
      passwordHash: await bcrypt.hash(password, 10),
      role: "user",
    });
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(res, 409, "This email or phone number is already registered. Please login.");
    }
    throw error;
  }

  await current.challenge.deleteOne();

  return res.json({
    ok: true,
    message: "Account created. You can now sign in with your email or phone number.",
  });
}

export async function findAccountForReset(req, res) {
  const identifier = String(req.body.identifier || "").trim();
  const user = await findUserByIdentifier(identifier);

  if (!user) {
    return sendError(res, 404, "No account found with this email or phone number.");
  }

  return res.json({
    ok: true,
    account: {
      email: user.email,
      phone: user.phone || "",
      maskedEmail: maskEmail(user.email),
      maskedPhone: maskPhone(user.phone),
    },
  });
}

export async function sendPasswordOtp(req, res) {
  const identifier = String(req.body.identifier || "").trim();
  const channel = req.body.channel;
  const user = await findUserByIdentifier(identifier);

  if (!user) {
    return sendError(res, 404, "No account found with this email or phone number.");
  }

  if (channel !== "email" && channel !== "phone") {
    return sendError(res, 400, "Choose email or phone to receive the OTP.");
  }

  if (channel === "phone" && !user.phone) {
    return sendError(res, 400, "This account does not have a phone number.");
  }

  const otp = createOtp();
  await OtpChallenge.deleteMany({ purpose: "reset", email: user.email });

  let delivery;
  try {
    delivery = await deliverOtp({
      channel,
      email: user.email,
      phone: user.phone,
      otp,
      purpose: "reset",
    });
  } catch (error) {
    console.error("Password OTP delivery failed", error);
    return sendError(res, 502, "Could not send OTP. Please try again.");
  }

  const challenge = await OtpChallenge.create({
    purpose: "reset",
    email: user.email,
    phone: user.phone || "",
    channel: delivery.channel,
    destination: delivery.destination,
    otpHash: await bcrypt.hash(otp, 8),
    verified: false,
    expiresAt: new Date(Date.now() + env.otpTtlMs),
  });

  return res.json({
    ok: true,
    challengeId: challenge._id.toString(),
    channel: delivery.channel,
    maskedDestination:
      delivery.channel === "email" ? maskEmail(user.email) : maskPhone(user.phone),
    previewUrl: delivery.previewUrl || "",
    message: deliveryMessage(delivery),
  });
}

export async function verifyPasswordOtp(req, res) {
  const otp = String(req.body.otp || "").trim();
  const current = await loadChallenge(req.body.challengeId, "reset");

  if (current.error) {
    return sendError(res, 400, current.error);
  }

  const matches = await bcrypt.compare(otp, current.challenge.otpHash);
  if (!matches) {
    return sendError(res, 400, "Incorrect OTP. Please try again.");
  }

  current.challenge.verified = true;
  await current.challenge.save();

  return res.json({
    ok: true,
    challengeId: current.challenge._id.toString(),
    message: "OTP verified. You can now set a new password.",
  });
}

export async function resetPassword(req, res) {
  const password = String(req.body.password || "");
  const current = await loadChallenge(req.body.challengeId, "reset");

  if (current.error) {
    return sendError(res, 400, current.error);
  }

  if (!current.challenge.verified) {
    return sendError(res, 400, "Verify the OTP before setting a new password.");
  }

  if (password.length < 6) {
    return sendError(res, 400, "Password must be at least 6 characters.");
  }

  const user = await User.findOne({ email: current.challenge.email });
  if (!user) {
    await current.challenge.deleteOne();
    return sendError(res, 404, "Account not found. Please start again.");
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  await user.save();
  await current.challenge.deleteOne();

  return res.json({
    ok: true,
    message: "Password updated. You can now sign in with your new password.",
  });
}
