import axios, { type InternalAxiosRequestConfig } from "axios";

type RetryConfig = InternalAxiosRequestConfig & { daThuLamMoi?: boolean };

let yeuCauLamMoi: Promise<void> | null = null;

export const clientApi = axios.create({
  baseURL: "/api",          
  withCredentials: true,   
  timeout: 15000,

});

clientApi.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config = error.config as RetryConfig | undefined;
    const laAuthRoute = config?.url?.startsWith("/auth/passwordless/")
      || config?.url?.startsWith("/auth/refresh")
      || config?.url?.startsWith("/auth/logout");

    if (error.response?.status !== 401 || !config || config.daThuLamMoi || laAuthRoute) {
      return Promise.reject(error);
    }

    config.daThuLamMoi = true;
    try {
      yeuCauLamMoi ??= axios.post("/api/auth/refresh").then(() => undefined).finally(() => {
        yeuCauLamMoi = null;
      });
      await yeuCauLamMoi;
      return clientApi(config);
    } catch (loiLamMoi) {
      if (axios.isAxiosError(loiLamMoi) && loiLamMoi.response?.status === 401) {
        window.location.href = "/auth/login";
      }
      return Promise.reject(loiLamMoi);
    }
  }
);
