import { useEffect, useMemo, useState } from "react";
import { deleteUserAsAdmin, listUsersForAdmin } from "../api/auth.js";
import "./Admin.css";

function getInitials(user) {
  const parts = [user.firstName, user.lastName].filter(Boolean);
  const fallback = (user.name || "").split(" ").filter(Boolean);
  const source = parts.length > 0 ? parts : fallback;

  return (
    source
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U"
  );
}

function displayValue(value) {
  return value?.trim() ? value : "—";
}

function Admin({ user, onLogout, onOpenAccount }) {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total: 0, admins: 0, members: 0, withPhone: 0 });
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedEmail, setSelectedEmail] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  async function loadPanel() {
    setLoading(true);
    try {
      const result = await listUsersForAdmin();
      if (!result.ok) {
        setStatus({ type: "error", message: result.message });
        setUsers([]);
        return;
      }

      setUsers(result.users);
      setStats(result.stats);
      setSelectedEmail((current) =>
        result.users.some((item) => item.email === current)
          ? current
          : result.users[0]?.email || ""
      );
    } catch {
      setStatus({ type: "error", message: "Could not load users. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPanel();
  }, [user.email]);

  const filteredUsers = useMemo(() => {
    const value = query.trim().toLowerCase();

    return users.filter((item) => {
      const matchesRole = roleFilter === "all" || item.role === roleFilter;
      const haystack = `${item.name} ${item.email} ${item.phone || ""}`.toLowerCase();
      return matchesRole && (!value || haystack.includes(value));
    });
  }, [users, query, roleFilter]);

  const selectedUser =
    filteredUsers.find((item) => item.email === selectedEmail) ||
    users.find((item) => item.email === selectedEmail) ||
    null;

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setDeleting(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await deleteUserAsAdmin({
        targetEmail: pendingDelete.email,
      });

      setStatus({
        type: result.ok ? "success" : "error",
        message: result.message,
      });

      if (result.ok) {
        setPendingDelete(null);
        await loadPanel();
      }
    } catch {
      setStatus({ type: "error", message: "Could not delete this user. Please try again." });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="admin-page">
      <div className="admin-shell">
        <header className="admin-header">
          <div className="admin-brand">
            <span className="admin-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <p>NEXORA</p>
              <strong>Admin panel</strong>
            </div>
          </div>

          <div className="admin-user">
            <span className="admin-avatar" aria-hidden="true">
              {getInitials(user)}
            </span>
            <div>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <button type="button" className="admin-secondary" onClick={onOpenAccount}>
              My account
            </button>
            <button type="button" className="admin-signout" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </header>

        <section className="admin-hero">
          <div>
            <p className="admin-kicker">Administration</p>
            <h1>Manage NEXORA users</h1>
            <p>Review registered accounts, search users, and remove access when needed.</p>
          </div>
        </section>

        <section className="admin-stats" aria-label="User summary">
          <article>
            <span>Total users</span>
            <strong>{stats.total}</strong>
          </article>
          <article>
            <span>Members</span>
            <strong>{stats.members}</strong>
          </article>
          <article>
            <span>Admins</span>
            <strong>{stats.admins}</strong>
          </article>
          <article>
            <span>With phone</span>
            <strong>{stats.withPhone}</strong>
          </article>
        </section>

        {status.message ? (
          <p className={`admin-status ${status.type}`} role="status">
            {status.message}
          </p>
        ) : null}

        <section className="admin-layout">
          <article className="admin-panel">
            <div className="admin-toolbar">
              <div>
                <h2>Users</h2>
                <p>{loading ? "Loading accounts..." : `${filteredUsers.length} shown`}</p>
              </div>
              <div className="admin-filters">
                <input
                  type="search"
                  placeholder="Search name, email, or phone"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search users"
                />
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  aria-label="Filter by role"
                >
                  <option value="all">All roles</option>
                  <option value="user">Members</option>
                  <option value="admin">Admins</option>
                </select>
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="4">{loading ? "Loading..." : "No users match this search."}</td>
                    </tr>
                  ) : (
                    filteredUsers.map((item) => (
                      <tr
                        key={item.email}
                        className={item.email === selectedEmail ? "selected" : ""}
                      >
                        <td>
                          <button
                            type="button"
                            className="admin-user-btn"
                            onClick={() => setSelectedEmail(item.email)}
                          >
                            <strong>{item.name}</strong>
                            <span>{item.email}</span>
                          </button>
                        </td>
                        <td>{displayValue(item.phone)}</td>
                        <td>
                          <span className={`role-pill ${item.role}`}>{item.role}</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-danger"
                            disabled={item.email === user.email}
                            onClick={() => {
                              setSelectedEmail(item.email);
                              setPendingDelete(item);
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="admin-panel admin-detail">
            <h2>User details</h2>
            {selectedUser ? (
              <>
                <div className="admin-detail-head">
                  <span className="admin-avatar" aria-hidden="true">
                    {getInitials(selectedUser)}
                  </span>
                  <div>
                    <strong>{selectedUser.name}</strong>
                    <span>{selectedUser.email}</span>
                  </div>
                </div>
                <dl>
                  <div>
                    <dt>First name</dt>
                    <dd>{displayValue(selectedUser.firstName)}</dd>
                  </div>
                  <div>
                    <dt>Middle name</dt>
                    <dd>{displayValue(selectedUser.middleName)}</dd>
                  </div>
                  <div>
                    <dt>Last name</dt>
                    <dd>{displayValue(selectedUser.lastName)}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{displayValue(selectedUser.phone)}</dd>
                  </div>
                  <div>
                    <dt>Role</dt>
                    <dd>{selectedUser.role}</dd>
                  </div>
                  <div>
                    <dt>Password</dt>
                    <dd aria-label="Password is hidden">••••••••</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="admin-empty">Select a user to view details.</p>
            )}
          </article>
        </section>
      </div>

      {pendingDelete ? (
        <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div className="admin-modal-card">
            <h2 id="delete-title">Delete user?</h2>
            <p>
              {pendingDelete.name} ({pendingDelete.email}) will be removed from NEXORA.
            </p>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="admin-secondary"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete user"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export default Admin;
