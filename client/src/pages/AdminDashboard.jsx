
import {
  useEffect,
  useState,
} from "react";

import Navbar from "../components/Navbar";

import { useAuth } from "../context/AuthContext";

import {
  getAdminProfile,
  getAdminUsers,
  getAdminUserById,
  updateAdminUserStatus,
} from "../services/api";

import "./AdminDashboard.css";

// ==========================================
// Initial Filter Configuration
// ==========================================

const initialFilters = {
  search: "",
  role: "all",
  status: "all",
  page: 1,
  limit: 10,
};

// ==========================================
// Format Date
// ==========================================

const formatDate = (value) => {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

// ==========================================
// Error Message Helper
// ==========================================

const getErrorMessage = (error, fallback) => {
  return error.response?.data?.message || fallback;
};

// ==========================================
// Administrator Dashboard
// ==========================================

export default function AdminDashboard() {
  const { user } = useAuth();

  // Administrator Profile

  const [admin, setAdmin] = useState(null);

  // User Management

  const [users, setUsers] = useState([]);

  const [filters, setFilters] = useState(
    initialFilters
  );

  const [searchInput, setSearchInput] =
    useState("");

  const [pagination, setPagination] =
    useState({
      currentPage: 1,
      pageSize: 10,
      totalUsers: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });

  // Dashboard Statistics

  const [statistics, setStatistics] =
    useState({
      total: null,
      active: null,
      inactive: null,
    });

  // Loading and Messages

  const [loading, setLoading] =
    useState(true);

  const [profileError, setProfileError] =
    useState("");

  const [error, setError] = useState("");

  const [success, setSuccess] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // Individual User Details

  const [selectedUser, setSelectedUser] =
    useState(null);

  const [detailsLoading, setDetailsLoading] =
    useState(false);

  // Account Status Confirmation

  const [confirmation, setConfirmation] =
    useState(null);

  const [updating, setUpdating] =
    useState(false);

  // ==========================================
  // 1. Load Administrator Profile
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        setProfileError("");

        const data = await getAdminProfile();

        if (!cancelled) {
          setAdmin(data.admin);
        }
      } catch (error) {
        if (!cancelled) {
          setAdmin(null);

          setProfileError(
            getErrorMessage(
              error,
              "Unable to load administrator profile."
            )
          );
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ==========================================
  // 2. Load Dashboard Statistics
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadStatistics = async () => {
      try {
        const [total, active, inactive] =
          await Promise.all([
            getAdminUsers({
              limit: 1,
            }),

            getAdminUsers({
              status: "active",
              limit: 1,
            }),

            getAdminUsers({
              status: "inactive",
              limit: 1,
            }),
          ]);

        if (!cancelled) {
          setStatistics({
            total: total.pagination.totalUsers,
            active: active.pagination.totalUsers,
            inactive:
              inactive.pagination.totalUsers,
          });
        }
      } catch {
        if (!cancelled) {
          setStatistics({
            total: null,
            active: null,
            inactive: null,
          });
        }
      }
    };

    loadStatistics();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // ==========================================
  // 3. Load Users
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAdminUsers(filters);

        if (cancelled) return;

        const totalPages =
          data.pagination.totalPages;

        // Return to the last available page
        // if the current page no longer exists.

        if (
          filters.page > Math.max(1, totalPages)
        ) {
          setFilters((previous) => ({
            ...previous,
            page: Math.max(1, totalPages),
          }));

          return;
        }

        setUsers(data.users);
        setPagination(data.pagination);
      } catch (error) {
        if (!cancelled) {
          setUsers([]);

          setError(
            getErrorMessage(
              error,
              "Unable to retrieve users."
            )
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [filters, refreshKey]);

  // ==========================================
  // 4. Search Users
  // ==========================================

  const handleSearch = (event) => {
    event.preventDefault();

    setFilters((previous) => ({
      ...previous,
      search: searchInput.trim(),
      page: 1,
    }));
  };

  // ==========================================
  // 5. Change Filters
  // ==========================================

  const handleFilterChange = (event) => {
    const { name, value } = event.target;

    setFilters((previous) => ({
      ...previous,
      [name]:
        name === "limit" ? Number(value) : value,
      page: 1,
    }));
  };

  // ==========================================
  // 6. Reset Filters
  // ==========================================

  const resetFilters = () => {
    setSearchInput("");

    setFilters({
      ...initialFilters,
    });
  };

  // ==========================================
  // 7. Change Page
  // ==========================================

  const changePage = (page) => {
    if (
      page < 1 ||
      page > pagination.totalPages
    ) {
      return;
    }

    setFilters((previous) => ({
      ...previous,
      page,
    }));
  };

  // ==========================================
  // 8. View Individual User
  // ==========================================

  const viewUser = async (id) => {
    try {
      setDetailsLoading(true);
      setSelectedUser(null);
      setError("");

      const data = await getAdminUserById(id);

      setSelectedUser(data.user);
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Unable to retrieve user details."
        )
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // ==========================================
  // 9. Request Account Status Change
  // ==========================================

  const requestStatusChange = (account) => {
    if (
      account.role === "admin" ||
      account.id === user?.id
    ) {
      return;
    }

    setConfirmation({
      account,
      newStatus: !account.isActive,
    });
  };

  // ==========================================
  // 10. Confirm Account Status Change
  // ==========================================

  const confirmStatusChange = async () => {
    if (!confirmation || updating) return;

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      const data = await updateAdminUserStatus(
        confirmation.account.id,
        confirmation.newStatus
      );

      setSuccess(data.message);

      setSelectedUser((previous) =>
        previous?.id === data.user.id
          ? data.user
          : previous
      );

      setConfirmation(null);

      // Refresh user table and statistics.

      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Unable to update account status."
        )
      );

      setConfirmation(null);
    } finally {
      setUpdating(false);
    }
  };

  // ==========================================
  // 11. Refresh Dashboard
  // ==========================================

  const refreshDashboard = () => {
    setSuccess("");
    setError("");

    setRefreshKey((previous) => previous + 1);
  };

  // ==========================================
  // Dashboard Interface
  // ==========================================

  return (
    <div className="dashboard-page">
      <Navbar />

      <main className="admin-container">

        {/* Dashboard Header */}

        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">
              ADMINISTRATION
            </span>

            <h1>Admin Dashboard</h1>

            <p>
              Manage users and monitor account access.
            </p>
          </div>

          <button
            type="button"
            className="admin-button admin-primary"
            onClick={refreshDashboard}
            disabled={loading || updating}
          >
            Refresh Dashboard
          </button>
        </header>

        {/* Administrator Profile */}

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <h2>Administrator Profile</h2>

            {admin && (
              <span className="admin-badge active">
                Authorized
              </span>
            )}
          </div>

          {profileError ? (
            <p className="admin-error">
              {profileError}
            </p>
          ) : !admin ? (
            <p>Loading administrator profile...</p>
          ) : (
            <div className="admin-profile-grid">
              <div>
                <span>Name</span>
                <strong>{admin.name}</strong>
              </div>

              <div>
                <span>Email</span>
                <strong>{admin.email}</strong>
              </div>

              <div>
                <span>Role</span>
                <strong>Administrator</strong>
              </div>

              <div>
                <span>Account Status</span>
                <strong>
                  {admin.isActive
                    ? "Active"
                    : "Inactive"}
                </strong>
              </div>
            </div>
          )}
        </section>

        {/* Dashboard Statistics */}

        <section className="admin-statistics">
          <article className="admin-stat-card">
            <span>Total Accounts</span>

            <strong>
              {statistics.total ?? "—"}
            </strong>

            <p>All registered accounts</p>
          </article>

          <article className="admin-stat-card">
            <span>Active Accounts</span>

            <strong className="admin-green">
              {statistics.active ?? "—"}
            </strong>

            <p>Accounts with application access</p>
          </article>

          <article className="admin-stat-card">
            <span>Inactive Accounts</span>

            <strong className="admin-red">
              {statistics.inactive ?? "—"}
            </strong>

            <p>Accounts currently disabled</p>
          </article>
        </section>

        {/* Success and Error Messages */}

        {success && (
          <div
            className="admin-alert admin-success"
            role="status"
          >
            <span>{success}</span>

            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success message"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div
            className="admin-alert admin-error"
            role="alert"
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error message"
            >
              ×
            </button>
          </div>
        )}

        {/* User Management */}

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>User Management</h2>

              <p>
                Search, filter and manage accounts.
              </p>
            </div>

            <span className="admin-result-count">
              {pagination.totalUsers} matching accounts
            </span>
          </div>

          {/* Search */}

          <form
            className="admin-search-form"
            onSubmit={handleSearch}
          >
            <input
              type="search"
              placeholder="Search by name or email..."
              aria-label="Search users"
              value={searchInput}
              maxLength={100}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />

            <button
              type="submit"
              className="admin-button admin-primary"
            >
              Search
            </button>
          </form>

          {/* Filters */}

          <div className="admin-filters">
            <label>
              Role

              <select
                name="role"
                value={filters.role}
                onChange={handleFilterChange}
              >
                <option value="all">
                  All Roles
                </option>

                <option value="user">
                  Normal Users
                </option>

                <option value="admin">
                  Administrators
                </option>
              </select>
            </label>

            <label>
              Account Status

              <select
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
              >
                <option value="all">
                  All Status
                </option>

                <option value="active">
                  Active
                </option>

                <option value="inactive">
                  Inactive
                </option>
              </select>
            </label>

            <label>
              Rows per page

              <select
                name="limit"
                value={filters.limit}
                onChange={handleFilterChange}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>

            <button
              type="button"
              className="admin-button admin-secondary"
              onClick={resetFilters}
            >
              Reset Filters
            </button>
          </div>

          {/* Users Table */}

          {loading ? (
            <div
              className="admin-empty-state"
              role="status"
            >
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <div className="admin-empty-state">
              <h3>
                {error
                  ? "Unable to load users"
                  : "No users found"}
              </h3>

              <p>
                {error
                  ? "Try refreshing the dashboard."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((account) => (
                    <tr key={account.id}>
                      <td>
                        <strong>
                          {account.name}
                        </strong>
                      </td>

                      <td>{account.email}</td>

                      <td>
                        <span
                          className={
                            account.role === "admin"
                              ? "admin-badge administrator"
                              : "admin-badge member"
                          }
                        >
                          {account.role === "admin"
                            ? "Admin"
                            : "User"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`admin-badge ${
                            account.isActive
                              ? "active"
                              : "inactive"
                          }`}
                        >
                          {account.isActive
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      <td>
                        {formatDate(account.createdAt)}
                      </td>

                      <td>
                        <div className="admin-actions">
                          <button
                            type="button"
                            className="admin-button admin-view"
                            onClick={() =>
                              viewUser(account.id)
                            }
                            disabled={detailsLoading}
                          >
                            View
                          </button>

                          {account.role === "admin" ||
                          account.id === user?.id ? (
                            <span className="admin-protected">
                              Protected
                            </span>
                          ) : (
                            <button
                              type="button"
                              className={`admin-button ${
                                account.isActive
                                  ? "admin-danger"
                                  : "admin-activate"
                              }`}
                              onClick={() =>
                                requestStatusChange(account)
                              }
                              disabled={updating}
                            >
                              {account.isActive
                                ? "Deactivate"
                                : "Activate"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}

          {!loading && pagination.totalPages > 0 && (
            <div className="admin-pagination">
              <span>
                Page {pagination.currentPage} of{" "}
                {pagination.totalPages}
              </span>

              <div>
                <button
                  type="button"
                  className="admin-button admin-secondary"
                  disabled={
                    !pagination.hasPreviousPage
                  }
                  onClick={() =>
                    changePage(
                      pagination.currentPage - 1
                    )
                  }
                >
                  Previous
                </button>

                <button
                  type="button"
                  className="admin-button admin-secondary"
                  disabled={!pagination.hasNextPage}
                  onClick={() =>
                    changePage(
                      pagination.currentPage + 1
                    )
                  }
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* User Details Loading */}

        {detailsLoading && (
          <p role="status">
            Loading account details...
          </p>
        )}

        {/* User Details Modal */}

        {selectedUser && (
          <div className="admin-modal-overlay">
            <section
              className="admin-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-details-title"
            >
              <div className="admin-panel-heading">
                <h2 id="admin-details-title">
                  User Details
                </h2>

                <button
                  type="button"
                  className="admin-close"
                  onClick={() =>
                    setSelectedUser(null)
                  }
                  aria-label="Close user details"
                >
                  ×
                </button>
              </div>

              <dl className="admin-details">
                <dt>User ID</dt>
                <dd>{selectedUser.id}</dd>

                <dt>Name</dt>
                <dd>{selectedUser.name}</dd>

                <dt>Email</dt>
                <dd>{selectedUser.email}</dd>

                <dt>Role</dt>
                <dd>{selectedUser.role}</dd>

                <dt>Status</dt>
                <dd>
                  {selectedUser.isActive
                    ? "Active"
                    : "Inactive"}
                </dd>

                <dt>Created At</dt>
                <dd>
                  {formatDate(selectedUser.createdAt)}
                </dd>

                <dt>Last Updated</dt>
                <dd>
                  {formatDate(selectedUser.updatedAt)}
                </dd>
              </dl>

              <button
                type="button"
                className="admin-button admin-primary"
                onClick={() =>
                  setSelectedUser(null)
                }
              >
                Close
              </button>
            </section>
          </div>
        )}

        {/* Account Status Confirmation Modal */}

        {confirmation && (
          <div className="admin-modal-overlay">
            <section
              className="admin-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-confirm-title"
            >
              <h2 id="admin-confirm-title">
                {confirmation.newStatus
                  ? "Activate Account"
                  : "Deactivate Account"}
              </h2>

              <p>
                Are you sure you want to{" "}
                {confirmation.newStatus
                  ? "activate"
                  : "deactivate"}{" "}
                <strong>
                  {confirmation.account.name}
                </strong>
                ?
              </p>

              <p className="admin-confirm-description">
                {confirmation.newStatus
                  ? "This user will regain application access."
                  : "This user will no longer be able to access protected application features."}
              </p>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-button admin-secondary"
                  disabled={updating}
                  onClick={() =>
                    setConfirmation(null)
                  }
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className={`admin-button ${
                    confirmation.newStatus
                      ? "admin-activate"
                      : "admin-danger"
                  }`}
                  disabled={updating}
                  onClick={confirmStatusChange}
                >
                  {updating
                    ? "Updating..."
                    : "Confirm"}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
