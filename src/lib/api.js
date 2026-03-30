import axios from "axios";

function trimTrailingSlash(value) {
  return value.replace(/\/+$/, "");
}

function getConfiguredBaseUrl() {
  const viteBaseUrl = import.meta.env?.VITE_API_BASE_URL?.trim();
  if (viteBaseUrl) {
    return viteBaseUrl;
  }

  const legacyBaseUrl =
    typeof process !== "undefined"
      ? process.env?.REACT_APP_API_BASE_URL?.trim()
      : "";

  return legacyBaseUrl;
}

function getApiBaseUrl() {
  const configuredBaseUrl = getConfiguredBaseUrl();
  if (configuredBaseUrl) {
    return trimTrailingSlash(configuredBaseUrl);
  }

  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:8000";
    }

    return trimTrailingSlash(origin);
  }

  return "http://localhost:8000";
}

export const API_BASE_URL = getApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

export function apiUrl(path) {
  return new URL(path.replace(/^\//, ""), `${API_BASE_URL}/`).toString();
}

export function isRequestCanceled(error) {
  return (
    axios.isCancel?.(error) ||
    error?.code === "ERR_CANCELED" ||
    error?.name === "AbortError"
  );
}

export function getErrorMessage(error, fallbackMessage) {
  const responseDetail = error?.response?.data?.detail;
  if (typeof responseDetail === "string" && responseDetail.trim()) {
    return responseDetail;
  }

  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
}
