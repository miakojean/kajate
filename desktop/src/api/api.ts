import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000", // ou "http://localhost:8000/api" selon ton kajate_backend/urls.py
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Ajoute automatiquement le token Bearer s'il existe
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;