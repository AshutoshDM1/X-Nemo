import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import {
  type AuthSession,
  type AuthUser,
  getCurrentSession,
  signInWithEmail as requestSignInWithEmail,
  signOutSession as requestSignOut,
  signUpWithEmail as requestSignUpWithEmail,
} from "@/lib/auth-client";

type AuthContextValue = {
  user: AuthUser | null;
  session: AuthSession | null;
  isLoading: boolean;
  signInWithEmail: (input: { email: string; password: string }) => Promise<AuthUser>;
  signUpWithEmail: (input: { name: string; email: string; password: string }) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const result = await getCurrentSession();
      setUser(result?.user ?? null);
      setSession(result?.session ?? null);
    } catch {
      setUser(null);
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const signInWithEmail = useCallback(
    async (input: { email: string; password: string }) => {
      const signedInUser = await requestSignInWithEmail(input);
      await refreshSession();
      return signedInUser;
    },
    [refreshSession],
  );

  const signUpWithEmail = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const createdUser = await requestSignUpWithEmail(input);
      await refreshSession();
      return createdUser;
    },
    [refreshSession],
  );

  const signOut = useCallback(async () => {
    await requestSignOut();
    setUser(null);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
