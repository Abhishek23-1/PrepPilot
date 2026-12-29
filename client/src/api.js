import axios from "axios";
import { io } from "socket.io-client";

export const getToken = () => localStorage.getItem("pp_token");
export const setToken = (t) => (t ? localStorage.setItem("pp_token", t) : localStorage.removeItem("pp_token"));

export const api = axios.create({ baseURL: "/api" });
api.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export const errorText = (e) => e?.response?.data?.error || e?.message || "Something went wrong.";

export const connectSocket = () => io({ auth: { token: getToken() } });
