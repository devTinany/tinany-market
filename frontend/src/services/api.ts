import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

// enviar o token em cada pedido
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // token invalido volta ao login
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        window.location.href = "/";
      }
    }
    return Promise.reject(error);
    }
);

export default api;