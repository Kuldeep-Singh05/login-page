import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import {
  buildFullName,
  getPhoneDigits,
  isValidEmail,
  isValidName,
  isValidPhone,
  sendError,
  toPublicUser,
} from "../utils/userHelpers.js";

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

export async function updateProfile(req, res) {
  const firstName = String(req.body.firstName || "").trim();
  const middleName = String(req.body.middleName || "").trim();
  const lastName = String(req.body.lastName || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = getPhoneDigits(req.body.phone || "");

  const nameError =
    validateName(firstName, "First name", true) ||
    validateName(middleName, "Middle name", false) ||
    validateName(lastName, "Last name", true);

  if (nameError) {
    return sendError(res, 400, nameError);
  }

  if (!isValidEmail(email)) {
    return sendError(res, 400, "Enter a valid email, like name@email.com.");
  }

  if (phone) {
    if (!isValidPhone(phone)) {
      return sendError(res, 400, "Enter a valid 10-digit phone number.");
    }
  } else if (req.user.phone) {
    return sendError(res, 400, "Phone number is required.");
  }

  const emailTaken = await User.findOne({
    email,
    _id: { $ne: req.user._id },
  });

  if (emailTaken) {
    return sendError(res, 409, "This email is already registered.");
  }

  if (phone) {
    const phoneTaken = await User.findOne({
      phone,
      _id: { $ne: req.user._id },
    });

    if (phoneTaken) {
      return sendError(res, 409, "This phone number is already registered.");
    }
  }

  req.user.firstName = firstName;
  req.user.middleName = middleName;
  req.user.lastName = lastName;
  req.user.name = buildFullName({ firstName, middleName, lastName });
  req.user.email = email;
  req.user.phone = phone;

  try {
    await req.user.save();
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(res, 409, "This email or phone number is already registered.");
    }
    throw error;
  }

  return res.json({
    ok: true,
    user: toPublicUser(req.user),
    message: "Profile updated successfully.",
  });
}

export async function changePassword(req, res) {
  const currentPassword = String(req.body.currentPassword || "");
  const newPassword = String(req.body.newPassword || "");

  const matches = await bcrypt.compare(currentPassword, req.user.passwordHash);
  if (!matches) {
    return sendError(res, 400, "Current password is incorrect.");
  }

  if (newPassword.length < 6) {
    return sendError(res, 400, "Password must be at least 6 characters.");
  }

  if (currentPassword === newPassword) {
    return sendError(res, 400, "New password must be different from the current password.");
  }

  req.user.passwordHash = await bcrypt.hash(newPassword, 10);
  await req.user.save();

  return res.json({
    ok: true,
    message: "Password changed successfully.",
  });
}
