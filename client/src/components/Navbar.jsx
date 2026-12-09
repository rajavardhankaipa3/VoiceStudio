import {
  NavLink,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import "./Navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const userInitial =
    user?.name?.charAt(0).toUpperCase() || "U";

  const navClass = ({ isActive }) =>
    `studio-nav-link ${isActive ? "active" : ""}`;

  return (
    <nav className="studio-navbar">

      {/* Application Logo */}

      <NavLink
        to="/dashboard"
        className="studio-brand"
      >
        <span className="studio-brand-icon">
          {"\u{1F399}\uFE0F"}
        </span>

        <span>Voice Studio</span>
      </NavLink>

      {/* Navigation Links */}

      <div className="studio-nav-links">

        <NavLink
          to="/dashboard"
          className={navClass}
        >
          Dashboard
        </NavLink>

        <NavLink
          to="/history"
          className={navClass}
        >
          History
        </NavLink>

        <NavLink
          to="/favorites"
          className={navClass}
        >
          {"\u2605"} Favorites
        </NavLink>

        {/* Administrator Navigation */}

        {isAdmin && (
          <NavLink
            to="/admin"
            className={navClass}
          >
            {"\u{1F6E1}\uFE0F"} Admin Dashboard
          </NavLink>
        )}

      </div>

      {/* User Profile */}

      <div className="studio-user-section">

        <div className="studio-user-avatar">
          {userInitial}
        </div>

        <div className="studio-user-info">

          <span className="studio-user-name">
            {user?.name || "User"}
          </span>

          <span className="studio-user-role">
            {isAdmin
              ? "Administrator"
              : "Member"}
          </span>

        </div>

        <button
          type="button"
          className="studio-logout-btn"
          onClick={handleLogout}
        >
          Logout
        </button>

      </div>

    </nav>
  );
}