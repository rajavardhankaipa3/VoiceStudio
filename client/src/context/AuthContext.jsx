
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  loginUser,
  registerUser,
  getCurrentUser,
} from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore login session

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token =
          sessionStorage.getItem("token");

        if (!token) {
          return;
        }

        const data = await getCurrentUser();

        setUser(data.user);

      } catch (error) {
  console.error("Session restoration failed:", {
    status: error.response?.status,
    message: error.response?.data?.message || error.message,
    code: error.code,
  });

  sessionStorage.removeItem("token");
  setUser(null);

      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Register

  const register = async (userData) => {
    return await registerUser(userData);
  };

  // Login

  const login = async (credentials) => {
    const data = await loginUser(credentials);

    sessionStorage.setItem(
      "token",
      data.token
    );

    setUser(data.user);

    return data;
  };

  // Logout

  const logout = () => {
    sessionStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
