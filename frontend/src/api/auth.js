const TOKEN_KEY = "smart-auth-token";
const SESSION_KEY = "smart-auth-session";
const OTP_KEY = "smart-auth-reset-otp";
const REGISTER_OTP_KEY = "smart-auth-register-otp";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function saveToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

function saveChallengeId(key, challengeId) {
  if (challengeId) {
    sessionStorage.setItem(key, challengeId);
  }
}

function loadChallengeId(key) {
  return sessionStorage.getItem(key);
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };
  const token = getToken();

  if (auth || token) {
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;

  try {
    response = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return {
      ok: false,
      message: "Could not reach the server. Make sure the backend is running.",
    };
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 401 && auth) {
    clearSession();
  }

  if (!response.ok) {
    return {
      ok: false,
      message: data.message || "Request failed. Please try again.",
    };
  }

  return {
    ok: true,
    ...data,
  };
}

export function isAdmin(user) {
  return user?.role === "admin";
}

export function getSession() {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export async function restoreSession() {
  const token = getToken();
  if (!token) {
    clearSession();
    return null;
  }

  const result = await request("/api/auth/me", { auth: true });
  if (!result.ok || !result.user) {
    if (result.message?.includes("Could not reach the server")) {
      return getSession();
    }
    clearSession();
    return null;
  }

  saveSession(result.user);
  return result.user;
}

export async function loginUser({ identifier, password }) {
  const result = await request("/api/auth/login", {
    method: "POST",
    body: { identifier, password },
  });

  if (result.ok) {
    saveToken(result.token);
    saveSession(result.user);
  }

  return result;
}

export async function getGoogleConfig() {
  return request("/api/auth/google/config");
}

export async function loginWithGoogle({ credential, accessToken }) {
  const result = await request("/api/auth/google", {
    method: "POST",
    body: { credential, accessToken },
  });

  if (result.ok) {
    saveToken(result.token);
    saveSession(result.user);
  }

  return result;
}

export function clearRegisterOtpChallenge() {
  sessionStorage.removeItem(REGISTER_OTP_KEY);
}

export async function sendRegisterOtp({ email, phone }) {
  const result = await request("/api/auth/register/otp", {
    method: "POST",
    body: { email, phone },
  });

  if (result.ok) {
    saveChallengeId(REGISTER_OTP_KEY, result.challengeId);
  }

  return result;
}

export async function verifyRegisterOtp({ otp, email, phone }) {
  const challengeId = loadChallengeId(REGISTER_OTP_KEY);
  if (!challengeId) {
    return {
      ok: false,
      message: "Please request a new OTP.",
    };
  }

  const result = await request("/api/auth/register/verify", {
    method: "POST",
    body: { challengeId, otp, email, phone },
  });

  if (result.ok) {
    saveChallengeId(REGISTER_OTP_KEY, result.challengeId);
  }

  return result;
}

export async function completeRegisterAfterOtp({
  firstName,
  middleName,
  lastName,
  email,
  phone,
  password,
}) {
  const challengeId = loadChallengeId(REGISTER_OTP_KEY);
  if (!challengeId) {
    return {
      ok: false,
      message: "Please request a new OTP.",
    };
  }

  const result = await request("/api/auth/register/complete", {
    method: "POST",
    body: {
      challengeId,
      firstName,
      middleName,
      lastName,
      email,
      phone,
      password,
    },
  });

  if (result.ok) {
    clearRegisterOtpChallenge();
  }

  return result;
}

export function clearOtpChallenge() {
  sessionStorage.removeItem(OTP_KEY);
}

export async function findAccountForReset(identifier) {
  return request("/api/auth/forgot/find", {
    method: "POST",
    body: { identifier },
  });
}

export async function sendPasswordOtp({ identifier, channel }) {
  const result = await request("/api/auth/forgot/otp", {
    method: "POST",
    body: { identifier, channel },
  });

  if (result.ok) {
    saveChallengeId(OTP_KEY, result.challengeId);
  }

  return result;
}

export async function verifyPasswordOtp({ otp }) {
  const challengeId = loadChallengeId(OTP_KEY);
  if (!challengeId) {
    return {
      ok: false,
      message: "Please request a new OTP.",
    };
  }

  const result = await request("/api/auth/forgot/verify", {
    method: "POST",
    body: { challengeId, otp },
  });

  if (result.ok) {
    saveChallengeId(OTP_KEY, result.challengeId);
  }

  return result;
}

export async function resetPassword({ password }) {
  const challengeId = loadChallengeId(OTP_KEY);
  if (!challengeId) {
    return {
      ok: false,
      message: "Please request a new OTP.",
    };
  }

  const result = await request("/api/auth/forgot/reset", {
    method: "POST",
    body: { challengeId, password },
  });

  if (result.ok) {
    clearOtpChallenge();
  }

  return result;
}

export async function updateProfile({ firstName, middleName, lastName, email, phone }) {
  const result = await request("/api/users/profile", {
    method: "PUT",
    auth: true,
    body: { firstName, middleName, lastName, email, phone },
  });

  if (result.ok) {
    saveSession(result.user);
  }

  return result;
}

export async function changePassword({ currentPassword, newPassword }) {
  return request("/api/users/password", {
    method: "PUT",
    auth: true,
    body: { currentPassword, newPassword },
  });
}

export async function listUsersForAdmin() {
  return request("/api/admin/users", { auth: true });
}

export async function deleteUserAsAdmin({ targetEmail }) {
  return request(`/api/admin/users/${encodeURIComponent(targetEmail)}`, {
    method: "DELETE",
    auth: true,
  });
}
