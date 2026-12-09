import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();

  // Wait for authentication verification

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p>Verifying administrator access...</p>
      </div>
    );
  }

  // Redirect unauthenticated users

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Restrict normal users

  if (user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  // Allow administrators

  return children;
}