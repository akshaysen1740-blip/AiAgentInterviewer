import axiosInstance from "@/lib/axiosInstance";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export const login = async (
  credentials: LoginCredentials,
): Promise<LoginResponse> => {
  try {
    const response = await axiosInstance.post("/recruiters/login", {
      Email: credentials.email,
      Password: credentials.password,
    });

    const data = response.data;

    if (data?.token) {
      localStorage.setItem("authToken", data.token);
    }

    return data;
  } catch (error) {
    console.error("Failed to login:", error);
    throw error;
  }
};

// Logout user
export const logout = (): void => {
  try {
    localStorage.removeItem("authToken");
    // Optionally call an API endpoint to invalidate token on backend
    // await axiosInstance.post('/auth/logout')
  } catch (error) {
    console.error("Failed to logout:", error);
  }
};

// Get current user from token (if available)
export const getCurrentUser = async (): Promise<AuthUser | null> => {
  try {
    const token = localStorage.getItem("authToken");
    if (!token) {
      return null;
    }

    const response = await axiosInstance.get("/auth/me");
    return response.data;
  } catch (error) {
    console.error("Failed to get current user:", error);
    return null;
  }
};

// Verify a token (e.g., from a link)
export const verifyToken = async (token: string): Promise<boolean> => {
  try {
    const response = await axiosInstance.post("/auth/verify-token", { token });
    const data = response.data;
    // API may return boolean or string, normalize to boolean
    if (typeof data === "boolean") return data;
    if (typeof data === "string") return data.toLowerCase() === "true";
    return Boolean(data);
  } catch (error) {
    console.error("Failed to verify token:", error);
    // treat errors as invalid token
    return false;
  }
};
