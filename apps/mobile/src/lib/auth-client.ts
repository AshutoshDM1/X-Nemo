import { Platform } from "react-native";
import { getApiBaseUrl } from "@/config/env";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthSession = {
  id: string;
  userId: string;
  token: string;
  expiresAt: string;
};

export type AuthState = {
  user: AuthUser;
  session: AuthSession;
};

const TOKEN_STORAGE_KEY = "nemo_auth_token";
let memoryToken: string | null = null;

function readStoredToken(): string | null {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return memoryToken;
    }
  }
  return memoryToken;
}

function writeStoredToken(token: string | null): void {
  memoryToken = token;
  if (Platform.OS === "web" && typeof window !== "undefined") {
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted web contexts
    }
  }
}

type BetterAuthErrorPayload = {
  message?: string;
  code?: string;
};

async function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const token = readStoredToken();
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const setAuthToken = response.headers.get("set-auth-token");
  if (setAuthToken) {
    writeStoredToken(setAuthToken);
  }

  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const errPayload = (data ?? {}) as BetterAuthErrorPayload;
    throw new Error(errPayload.message ?? `Authentication request failed (${response.status})`);
  }

  return data as T;
}

type SignInOrUpResponse = {
  token?: string | null;
  user: AuthUser;
};

export async function signUpWithEmail(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const data = await authFetch<SignInOrUpResponse>("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify(input),
  });

  if (data.token) {
    writeStoredToken(data.token);
  }
  return data.user;
}

export async function signInWithEmail(input: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const data = await authFetch<SignInOrUpResponse>("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify(input),
  });

  if (data.token) {
    writeStoredToken(data.token);
  }
  return data.user;
}

export async function getCurrentSession(): Promise<AuthState | null> {
  const data = await authFetch<AuthState | null>("/api/auth/get-session", {
    method: "GET",
  });
  return data?.user && data?.session ? data : null;
}

export async function fetchAuthenticatedProfile(): Promise<AuthState> {
  return authFetch<AuthState>("/api/v1/user/me", { method: "GET" });
}

export async function signOutSession(): Promise<void> {
  try {
    await authFetch("/api/auth/sign-out", {
      method: "POST",
      body: JSON.stringify({}),
    });
  } finally {
    writeStoredToken(null);
  }
}

type SocialSignInResponse = {
  url?: string;
  redirect?: boolean;
};

export async function startSocialSignIn(
  provider: "google" | "apple",
  callbackURL: string,
): Promise<string> {
  const data = await authFetch<SocialSignInResponse>("/api/auth/sign-in/social", {
    method: "POST",
    body: JSON.stringify({ provider, callbackURL }),
  });

  if (!data?.url) {
    throw new Error(`No OAuth redirect URL returned for ${provider}`);
  }
  return data.url;
}
