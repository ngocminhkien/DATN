import { ApiEnvelope } from "../types/supplyChain";

export async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = (await response.json()) as ApiEnvelope<T> & { detail?: string };
  if (!response.ok || payload.success === false) {
    const errorMessage =
      payload.error?.message ||
      payload.detail ||
      `Yêu cầu API thất bại (${response.status})`;
    throw new Error(errorMessage);
  }
  return payload.data;
}

export async function fetchApiEnvelope<T>(path: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = (await response.json()) as ApiEnvelope<T> & { detail?: string };
  if (!response.ok || payload.success === false) {
    const errorMessage =
      payload.error?.message ||
      payload.detail ||
      `Yêu cầu API thất bại (${response.status})`;
    throw new Error(errorMessage);
  }
  return payload;
}
