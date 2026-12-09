import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import {
  AuthProvider,
  useAuth,
} from "./context/AuthContext";

// ==========================================
// Page Imports
// ==========================================

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Favorites from "./pages/Favorites";
import AdminDashboard from "./pages/AdminDashboard";

// ==========================================
// Route Protection Components
// ==========================================

import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";

// ==========================================
// Public Route
// ==========================================

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  // Wait for authentication initialization

  if (loading) {
    return (
      <div className="session-loading">
        Loading your session...
      </div>
    );
  }

  // Redirect authenticated users

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// ==========================================
// Main Application
// ==========================================

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Default Route */}

          <Route
            path="/"
            element={
              <Navigate to="/dashboard" replace />
            }
          />

          {/* Public Login Page */}

          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* Public Registration Page */}

          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          {/* Protected User Dashboard */}

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Protected Speech History */}

          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <History />
              </ProtectedRoute>
            }
          />

          {/* Protected Favorites Page */}

          <Route
            path="/favorites"
            element={
              <ProtectedRoute>
                <Favorites />
              </ProtectedRoute>
            }
          />

          {/* Protected Administrator Dashboard */}

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          {/* Unknown Route - Always Last */}

          <Route
            path="*"
            element={
              <Navigate to="/" replace />
            }
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;