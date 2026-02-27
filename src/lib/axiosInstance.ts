// import axios from "axios";

// const normalizeApiBaseUrl = (url?: string) => {
//   const fallbackUrl = "http://183.83.177.187:9051";
//   const value = (url || fallbackUrl).trim();

//   if (!value) {
//     return fallbackUrl;
//   }

//   if (value.startsWith("http://")) {
//     const withoutProtocol = value.slice("http://".length);
//     const host = withoutProtocol.split("/")[0].split(":")[0];
//     const isLocalhost = host === "localhost" || host === "127.0.0.1";
//     return isLocalhost ? value : `http://183.83.177.187:9051`;
//   }

//   if (!/^https?:\/\//i.test(value)) {
//     return `http://${value}`;
//   }

//   return value;
// };

// // Create axios instance with default config
// const axiosInstance = axios.create({
//   baseURL: normalizeApiBaseUrl("http://183.83.177.187:9051"),
//   timeout: 10000,
//   headers: {
//     "Content-Type": "application/json",
//   },
// });

import axios from "axios";

const axiosInstance = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "https://interviewaiagentbackend.azurewebsites.net",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
// axiosInstance.interceptors.request.use(
//   (config) => {
//     // Add auth token if available
//     const token = localStorage.getItem('authToken')
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`
//     }
//     return config
//   },
//   (error) => {
//     return Promise.reject(error)
//   }
// )

// // Response interceptor
// axiosInstance.interceptors.response.use(
//   (response) => {
//     return response.data
//   },
//   (error) => {
//     // Handle common errors
//     if (error.response?.status === 401) {
//       // Handle unauthorized - clear token and redirect to login
//       localStorage.removeItem('authToken')
//       window.location.href = '/login'
//     }

//     const message = error.response?.data?.message || error.message || 'An error occurred'
//     return Promise.reject(new Error(message))
//   }
// )

export default axiosInstance;
