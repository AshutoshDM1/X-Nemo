import { createContext, type ReactNode, useCallback, useContext } from "react";
import { authClient } from "@/lib/auth-client";

type SessionResult = ReturnType<typeof authClient.useSession>["data"];
type AuthUser = NonNullable<SessionResult>["user"];
type AuthSession = NonNullable<SessionResult>["session"];

type AuthContextValue = {
  user: AuthUser | null;
  session: AuthSession | null;
  isLoading: boolean;
  signInWithEmail: (input: { email: string; password: string }) => Promise<void>;
  signUpWithEmail: (input: { name: string; email: string; password: string }) => Promise<void>;
  signInWithSocial: (provider: "google" | "github", callbackURL: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession();

  const refreshSession = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const signInWithEmail = useCallback(
    async (input: { email: string; password: string }) => {
      const { error } = await authClient.signIn.email({
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw new Error(error.message ?? "Unable to sign in.");
      }
      await refetch();
    },
    [refetch],
  );

  const signUpWithEmail = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const { error } = await authClient.signUp.email({
        name: input.name,
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw new Error(error.message ?? "Unable to create account.");
      }
      await refetch();
    },
    [refetch],
  );

  const signInWithSocial = useCallback(
    async (provider: "google" | "github", callbackURL: string) => {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL,
      });
      if (error) {
        throw new Error(error.message ?? `Unable to sign in with ${provider}.`);
      }
      await refetch();
    },
    [refetch],
  );

  const signOut = useCallback(async () => {
    await authClient.signOut();
    await refetch();
  }, [refetch]);

  return (
    <AuthContext.Provider
      value={{
        user: data?.user ?? null,
        session: data?.session ?? null,
        isLoading: isPending,
        signInWithEmail,
        signUpWithEmail,
        signInWithSocial,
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
