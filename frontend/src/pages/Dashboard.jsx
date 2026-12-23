import { useState } from "react";
import { changePassword, updateProfile } from "../api/auth.js";
import "./Dashboard.css";

function getInitials(user) {
  const parts = [user.firstName, user.lastName].filter(Boolean);
  const fallback = (user.name || "").split(" ").filter(Boolean);
  const source = parts.length > 0 ? parts : fallback;

  return source
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "U";
}

function displayValue(value) {
  return value?.trim() ? value : "—";
}

function isValidName(value) {
  return /^[A-Za-z][A-Za-z .'-]*$/.test(value);
}

function validateName(value, label, required) {
  const trimmed = value.trim();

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

function profileFromUser(user) {
  return {
    firstName: user.firstName || "",
    middleName: user.middleName || "",
    lastName: user.lastName || "",
    email: user.email || "",
    phone: user.phone || "",
  };
}

const emptyPasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function Dashboard({ user, onLogout, onUserUpdate, onOpenAdmin }) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState(() => profileFromUser(user));
  const [profileErrors, setProfileErrors] = useState({});
  const [profileStatus, setProfileStatus] = useState({ type: "", message: "" });
  const [profileLoading, setProfileLoading] = useState(false);

  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordStatus, setPasswordStatus] = useState({ type: "", message: "" });
  const [passwordLoading, setPasswordLoading] = useState(false);

  const initials = getInitials(user);

  function startProfileEdit() {
    setChangingPassword(false);
    setPasswordForm(emptyPasswordForm);
    setPasswordErrors({});
    setProfileForm(profileFromUser(user));
    setProfileErrors({});
    setProfileStatus({ type: "", message: "" });
    setEditingProfile(true);
  }

  function cancelProfileEdit() {
    setEditingProfile(false);
    setProfileErrors({});
    setProfileStatus({ type: "", message: "" });
  }

  function handleProfileChange(event) {
    const { name, value } = event.target;
    const nextValue = name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setProfileForm((current) => ({ ...current, [name]: nextValue }));
    setProfileErrors((current) => ({ ...current, [name]: "" }));
    setProfileStatus({ type: "", message: "" });
  }

  function validateProfile() {
    const nextErrors = {};
    const firstNameError = validateName(profileForm.firstName, "First name", true);
    const middleNameError = validateName(profileForm.middleName, "Middle name", false);
    const lastNameError = validateName(profileForm.lastName, "Last name", true);

    if (firstNameError) nextErrors.firstName = firstNameError;
    if (middleNameError) nextErrors.middleName = middleNameError;
    if (lastNameError) nextErrors.lastName = lastNameError;

    if (!profileForm.email.trim()) {
      nextErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) {
      nextErrors.email = "Enter a valid email, like name@email.com.";
    }

    if (profileForm.phone) {
      if (!/^[6-9]\d{9}$/.test(profileForm.phone)) {
        nextErrors.phone = "Enter a valid 10-digit phone number.";
      }
    } else if (user.phone) {
      nextErrors.phone = "Phone number is required.";
    }

    return nextErrors;
  }

  async function handleProfileSave(event) {
    event.preventDefault();
    const nextErrors = validateProfile();
    setProfileErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setProfileStatus({ type: "error", message: "Please fix the highlighted fields." });
      return;
    }

    setProfileLoading(true);
    setProfileStatus({ type: "", message: "" });

    try {
      const result = await updateProfile({
        firstName: profileForm.firstName,
        middleName: profileForm.middleName,
        lastName: profileForm.lastName,
        email: profileForm.email,
        phone: profileForm.phone,
      });

      setProfileStatus({
        type: result.ok ? "success" : "error",
        message: result.message,
      });

      if (result.ok) {
        onUserUpdate(result.user);
        setEditingProfile(false);
      }
    } catch {
      setProfileStatus({ type: "error", message: "Could not update profile. Please try again." });
    } finally {
      setProfileLoading(false);
    }
  }

  function startPasswordChange() {
    setEditingProfile(false);
    setProfileErrors({});
    setPasswordForm(emptyPasswordForm);
    setPasswordErrors({});
    setPasswordStatus({ type: "", message: "" });
    setChangingPassword(true);
  }

  function cancelPasswordChange() {
    setChangingPassword(false);
    setPasswordForm(emptyPasswordForm);
    setPasswordErrors({});
    setPasswordStatus({ type: "", message: "" });
  }

  function handlePasswordChange(event) {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => ({ ...current, [name]: "" }));
    setPasswordStatus({ type: "", message: "" });
  }

  function validatePassword() {
    const nextErrors = {};

    if (!passwordForm.currentPassword) {
      nextErrors.currentPassword = "Current password is required.";
    }

    if (!passwordForm.newPassword) {
      nextErrors.newPassword = "New password is required.";
    } else if (passwordForm.newPassword.length < 6) {
      nextErrors.newPassword = "Password must be at least 6 characters.";
    } else if (passwordForm.newPassword === passwordForm.currentPassword) {
      nextErrors.newPassword = "New password must be different from the current password.";
    }

    if (!passwordForm.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your new password.";
    } else if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    return nextErrors;
  }

  async function handlePasswordSave(event) {
    event.preventDefault();
    const nextErrors = validatePassword();
    setPasswordErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setPasswordStatus({ type: "error", message: "Please fix the highlighted fields." });
      return;
    }

    setPasswordLoading(true);
    setPasswordStatus({ type: "", message: "" });

    try {
      const result = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      setPasswordStatus({
        type: result.ok ? "success" : "error",
        message: result.message,
      });

      if (result.ok) {
        setPasswordForm(emptyPasswordForm);
        setChangingPassword(false);
      }
    } catch {
      setPasswordStatus({ type: "error", message: "Could not change password. Please try again." });
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <main className="dashboard-page">
      <div className="dashboard-shell">
        <header className="dashboard-header">
          <div className="dashboard-brand">
            <span className="dashboard-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <p>NEXORA</p>
              <strong>Your Identity. Your Digital</strong>
            </div>
          </div>

          <div className="dashboard-user">
            <span className="dashboard-avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            {onOpenAdmin ? (
              <button type="button" className="logout-btn" onClick={onOpenAdmin}>
                Admin panel
              </button>
            ) : null}
            <button type="button" className="logout-btn" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </header>

        <section className="dashboard-hero" aria-labelledby="dashboard-title">
          <div className="hero-profile">
            <span className="hero-avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <p className="dashboard-kicker">Account</p>
              <h1 id="dashboard-title">Welcome back, {user.name}</h1>
              <p>Manage your profile and keep your password private.</p>
            </div>
          </div>
          <span className="status-pill">Active</span>
        </section>

        <section className="dashboard-stats" aria-label="Account summary">
          <article>
            <span>Email</span>
            <strong>{user.email}</strong>
          </article>
          <article>
            <span>Phone</span>
            <strong>{displayValue(user.phone)}</strong>
          </article>
          <article>
            <span>Password</span>
            <strong className="hidden-password" aria-label="Password is hidden">
              ••••••••
            </strong>
          </article>
        </section>

        <section className="dashboard-panels">
          <article className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Profile</h2>
                <p>Your name and contact details.</p>
              </div>
              {editingProfile ? null : (
                <button type="button" className="panel-action" onClick={startProfileEdit}>
                  Edit profile
                </button>
              )}
            </div>

            {editingProfile ? (
              <form className="dashboard-form" onSubmit={handleProfileSave} noValidate>
                <div className="dashboard-name-fields">
                  <div className="dashboard-field">
                    <label htmlFor="profile-first-name">First name</label>
                    <input
                      id="profile-first-name"
                      name="firstName"
                      value={profileForm.firstName}
                      onChange={handleProfileChange}
                      aria-invalid={Boolean(profileErrors.firstName)}
                    />
                    {profileErrors.firstName ? <small>{profileErrors.firstName}</small> : null}
                  </div>
                  <div className="dashboard-field">
                    <label htmlFor="profile-middle-name">Middle name <span>(optional)</span></label>
                    <input
                      id="profile-middle-name"
                      name="middleName"
                      value={profileForm.middleName}
                      onChange={handleProfileChange}
                      aria-invalid={Boolean(profileErrors.middleName)}
                    />
                    {profileErrors.middleName ? <small>{profileErrors.middleName}</small> : null}
                  </div>
                  <div className="dashboard-field name-last">
                    <label htmlFor="profile-last-name">Last name</label>
                    <input
                      id="profile-last-name"
                      name="lastName"
                      value={profileForm.lastName}
                      onChange={handleProfileChange}
                      aria-invalid={Boolean(profileErrors.lastName)}
                    />
                    {profileErrors.lastName ? <small>{profileErrors.lastName}</small> : null}
                  </div>
                </div>

                <div className="dashboard-field">
                  <label htmlFor="profile-email">Email</label>
                  <input
                    id="profile-email"
                    type="email"
                    name="email"
                    value={profileForm.email}
                    onChange={handleProfileChange}
                    aria-invalid={Boolean(profileErrors.email)}
                  />
                  {profileErrors.email ? <small>{profileErrors.email}</small> : null}
                </div>

                <div className="dashboard-field">
                  <label htmlFor="profile-phone">Phone number</label>
                  <input
                    id="profile-phone"
                    type="tel"
                    name="phone"
                    inputMode="numeric"
                    value={profileForm.phone}
                    onChange={handleProfileChange}
                    aria-invalid={Boolean(profileErrors.phone)}
                  />
                  {profileErrors.phone ? <small>{profileErrors.phone}</small> : null}
                </div>

                {profileStatus.message ? (
                  <p className={`dashboard-status ${profileStatus.type}`} role="status">
                    {profileStatus.message}
                  </p>
                ) : null}

                <div className="dashboard-form-actions">
                  <button type="button" className="secondary-btn" onClick={cancelProfileEdit}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-btn" disabled={profileLoading}>
                    {profileLoading ? "Saving..." : "Save profile"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <dl className="profile-grid">
                  <div>
                    <dt>First name</dt>
                    <dd>{displayValue(user.firstName)}</dd>
                  </div>
                  <div>
                    <dt>Middle name</dt>
                    <dd>{displayValue(user.middleName)}</dd>
                  </div>
                  <div>
                    <dt>Last name</dt>
                    <dd>{displayValue(user.lastName)}</dd>
                  </div>
                  <div>
                    <dt>Full name</dt>
                    <dd>{user.name}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{user.email}</dd>
                  </div>
                  <div>
                    <dt>Phone number</dt>
                    <dd>{displayValue(user.phone)}</dd>
                  </div>
                </dl>
                {profileStatus.message ? (
                  <p className={`dashboard-status ${profileStatus.type}`} role="status">
                    {profileStatus.message}
                  </p>
                ) : null}
              </>
            )}
          </article>

          <article className="dashboard-panel security-panel">
            <div className="panel-heading">
              <div>
                <h2>Security</h2>
                <p>Your password stays hidden.</p>
              </div>
              {changingPassword ? null : (
                <button type="button" className="panel-action" onClick={startPasswordChange}>
                  Change password
                </button>
              )}
            </div>

            {changingPassword ? (
              <form className="dashboard-form" onSubmit={handlePasswordSave} noValidate>
                <p className="security-note">Enter your current password, then choose a new one.</p>

                <div className="dashboard-field">
                  <label htmlFor="current-password">Current password</label>
                  <input
                    id="current-password"
                    type="password"
                    name="currentPassword"
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    aria-invalid={Boolean(passwordErrors.currentPassword)}
                  />
                  {passwordErrors.currentPassword ? <small>{passwordErrors.currentPassword}</small> : null}
                </div>

                <div className="dashboard-field">
                  <label htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    name="newPassword"
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    aria-invalid={Boolean(passwordErrors.newPassword)}
                  />
                  {passwordErrors.newPassword ? <small>{passwordErrors.newPassword}</small> : null}
                </div>

                <div className="dashboard-field">
                  <label htmlFor="confirm-new-password">Confirm new password</label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    aria-invalid={Boolean(passwordErrors.confirmPassword)}
                  />
                  {passwordErrors.confirmPassword ? <small>{passwordErrors.confirmPassword}</small> : null}
                </div>

                {passwordStatus.message ? (
                  <p className={`dashboard-status ${passwordStatus.type}`} role="status">
                    {passwordStatus.message}
                  </p>
                ) : null}

                <div className="dashboard-form-actions">
                  <button type="button" className="secondary-btn" onClick={cancelPasswordChange}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-btn" disabled={passwordLoading}>
                    {passwordLoading ? "Updating..." : "Update password"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="security-card">
                  <div>
                    <span>Current password</span>
                    <strong className="hidden-password" aria-label="Password is hidden">
                      ••••••••
                    </strong>
                  </div>
                  <p>Hidden for your safety. Use Change password to update it.</p>
                </div>
                <ul>
                  <li>
                    <strong>Sign-in options</strong>
                    <span>Use your email or phone number with your password.</span>
                  </li>
                  <li>
                    <strong>Session</strong>
                    <span>Sign out to end this session on this browser.</span>
                  </li>
                </ul>
                {passwordStatus.message ? (
                  <p className={`dashboard-status ${passwordStatus.type}`} role="status">
                    {passwordStatus.message}
                  </p>
                ) : null}
              </>
            )}
          </article>
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
