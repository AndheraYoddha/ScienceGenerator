import type { HealthResponse, Session } from "@shared/types";

const ANON_STORAGE_KEY = "graphabstract_anon_id";

function createRandomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `anon-${crypto.randomUUID()}`;
  }
  return `anon-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function getAnonymousId(): string {
  if (typeof window === "undefined") {
    return "anon-guest-default";
  }
  try {
    let existing = window.localStorage.getItem(ANON_STORAGE_KEY);
    if (!existing || !existing.trim()) {
      existing = createRandomId();
      window.localStorage.setItem(ANON_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return "anon-guest-default";
  }
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("x-anon-id")) {
    headers.set("x-anon-id", getAnonymousId());
  }

  const res = await fetch(url, { ...init, headers });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(errMsg, res.status);
  }

  return data as T;
}

export const api = {
  getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>("/api/health");
  },

  listSessions(): Promise<Session[]> {
    return requestJson<Session[]>("/api/sessions");
  },

  getSession(sessionId: string): Promise<Session> {
    return requestJson<Session>(`/api/sessions/${encodeURIComponent(sessionId)}`);
  },

  createSession(): Promise<Session> {
    return requestJson<Session>("/api/sessions", { method: "POST" });
  },

  deleteSession(sessionId: string): Promise<{ deleted: boolean }> {
    return requestJson<{ deleted: boolean }>(
      `/api/sessions/${encodeURIComponent(sessionId)}`,
      { method: "DELETE" },
    );
  },

  uploadManuscript(sessionId: string, file: File): Promise<Session> {
    const formData = new FormData();
    formData.append("file", file);
    return requestJson<Session>(
      `/api/sessions/${encodeURIComponent(sessionId)}/upload`,
      {
        method: "POST",
        body: formData,
      },
    );
  },

  generateAbstract(sessionId: string): Promise<Session> {
    return requestJson<Session>(
      `/api/sessions/${encodeURIComponent(sessionId)}/generate`,
      { method: "POST" },
    );
  },

  refineAbstract(sessionId: string, prompt: string): Promise<Session> {
    return requestJson<Session>(
      `/api/sessions/${encodeURIComponent(sessionId)}/refine`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      },
    );
  },

  resetDemo(): Promise<{ reset: boolean; count: number; sessions: Session[] }> {
    return requestJson<{ reset: boolean; count: number; sessions: Session[] }>(
      "/api/demo/reset",
      { method: "POST" },
    );
  },

  getSvgDownloadUrl(sessionId: string, iterationIndex: number): string {
    return `/api/sessions/${encodeURIComponent(sessionId)}/iterations/${iterationIndex}/download`;
  },
};
