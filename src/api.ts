// src/api/api.ts
import axios from "axios";

const api = axios.create({
  baseURL: "https://api.aiocaller.com",
});

api.interceptors.request.use((config: any) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401: clear storage and redirect to login so the user is
// never silently stuck with an expired token.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      // Use replace so the back-button won't return to a protected page.
      window.location.replace("/#/login");
    }
    return Promise.reject(error);
  }
);

export default api;
