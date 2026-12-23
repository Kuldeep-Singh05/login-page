export const ADMIN_EMAIL = "zoe.k@example.net";

export function splitName(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return { firstName: "", middleName: "", lastName: "" };
  }

  if (parts.length === 1) {
    return { firstName: parts[0], middleName: "", lastName: "" };
  }

  if (parts.length === 2) {
    return { firstName: parts[0], middleName: "", lastName: parts[1] };
  }

  return {
    firstName: parts[0],
    middleName: parts.slice(1, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
}

export function buildFullName({ firstName = "", middleName = "", lastName = "", name = "" } = {}) {
  const combined = [firstName, middleName, lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");

  return combined || name.trim();
}

export function toPublicUser(user) {
  return {
    firstName: user.firstName || "",
    middleName: user.middleName || "",
    lastName: user.lastName || "",
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role === "admin" ? "admin" : "user",
  };
}

export function getPhoneDigits(value = "") {
  return String(value).replace(/\D/g, "");
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidPhone(value) {
  return /^[6-9]\d{9}$/.test(getPhoneDigits(value));
}

export function isValidName(value) {
  return /^[A-Za-z][A-Za-z .'-]*$/.test(value);
}

export function maskEmail(email) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}***@${domain}`;
}

export function maskPhone(phone) {
  if (!phone) {
    return "";
  }

  return `${phone.slice(0, 2)}******${phone.slice(-2)}`;
}

export function createOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function sendError(res, status, message) {
  return res.status(status).json({ ok: false, message });
}
