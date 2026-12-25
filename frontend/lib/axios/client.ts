import axios, { type InternalAxiosRequestConfig } from "axios";

type RetryConfig = InternalAxiosRequestConfig & { daThuLamMoi?: boolean };

let yeuCauLamMoi: Promise<void> | null = null;
let henKiemTraPhien: ReturnType<typeof setTimeout> | null = null;

function dangKyKiemTraHetPhien(hetHanLuc: number) {
  if (henKiemTraPhien) clearTimeout(henKiemTraPhien);
  henKiemTraPhien = setTimeout(() => {
    void clientApi.get<{ user: unknown | null }>("/auth/me").then(({ data }) => {
      if (!data.user) window.location.href = "/auth/login";
    }).catch((loi) => {
      if (axios.isAxiosError(loi) && loi.response?.status === 401) {
        window.location.href = "/auth/login";
      } else {
        dangKyKiemTraHetPhien(Date.now() + 10_000);
      }
    });
  }, Math.max(0, hetHanLuc - Date.now()));
}

async function guiYeuCauLamMoi(): Promise<void> {
  const gui = () => axios.post("/api/auth/refresh").then((response) => {
    const hetHanLuc = Number(response.headers["x-refresh-expires-at"]);
    if (Number.isFinite(hetHanLuc) && hetHanLuc > 0) dangKyKiemTraHetPhien(hetHanLuc);
  });
  if (typeof navigator !== "undefined" && navigator.locks) {
    await navigator.locks.request("taskment-auth-refresh", gui);
    return;
  }
  await gui();
}

export const clientApi = axios.create({
  baseURL: "/api",          
  withCredentials: true,   
  timeout: 15000,

});

clientApi.interceptors.response.use(
  (res) => {
    if (res.config.url?.startsWith("/auth/logout")) {
      if (henKiemTraPhien) clearTimeout(henKiemTraPhien);
      henKiemTraPhien = null;
      return res;
    }
    const hetHanLuc = Number(res.headers["x-refresh-expires-at"]);
    if (Number.isFinite(hetHanLuc) && hetHanLuc > 0) dangKyKiemTraHetPhien(hetHanLuc);
    return res;
  },
  async (error) => {
    const config = error.config as RetryConfig | undefined;
    if (config?.url?.startsWith("/auth/logout")) {
      if (henKiemTraPhien) clearTimeout(henKiemTraPhien);
      henKiemTraPhien = null;
    }
    const laAuthRoute = config?.url?.startsWith("/auth/passwordless/")
      || config?.url?.startsWith("/auth/refresh")
      || config?.url?.startsWith("/auth/logout");

    if (error.response?.status !== 401 || !config || config.daThuLamMoi || laAuthRoute) {
      return Promise.reject(error);
    }

    config.daThuLamMoi = true;
    try {
      yeuCauLamMoi ??= guiYeuCauLamMoi().finally(() => {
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
