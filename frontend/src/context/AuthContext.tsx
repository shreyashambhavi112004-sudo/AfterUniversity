import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  ApiError,
  AUTH_SESSION_EXPIRED_EVENT,
  apiFetch,
  clearSession,
  getStoredSession,
  storeSession,
  type AuthSession,
  type AuthUser,
  type Role,
} from "../api/client";

export type { AuthUser, Role };

export type LoginResult =
  | { ok: true; role: Role }
  | {
      ok: false;
      status: number;
      message: string;
      universityEmailVerified?: boolean;
      personalEmailVerified?: boolean;
    };

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  role: Role | null;
  login: (universityEmail: string, password: string) => Promise<LoginResult>;
  logout: () => void;
}

const DASHBOARD_PATHS: Record<Role, string> = {
  student: "/dashboard/student",
  employer: "/dashboard/employer",
  admin: "/dashboard/admin",
};

/** Where a given role lands after signing in (or where it is sent when logged out). */
export function dashboardPathFor(role: Role | null): string {
  return role ? DASHBOARD_PATHS[role] : "/login";
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() =>
    getStoredSession()
  );

  useEffect(() => {
    const handleExpired = () => setSession(null);
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  const login = useCallback(
    async (universityEmail: string, password: string): Promise<LoginResult> => {
      try {
        const data = await apiFetch<{ token?: string; user?: AuthUser }>(
          "/auth/login",
          {
            method: "POST",
            auth: false,
            body: { universityEmail, password },
          }
        );

        if (!data?.token || !data?.user) {
          return {
            ok: false,
            status: 200,
            message: "The server returned an incomplete login response.",
          };
        }

        const next: AuthSession = { token: data.token, user: data.user };
        storeSession(next);
        setSession(next);

        return { ok: true, role: data.user.role };
      } catch (error) {
        if (error instanceof ApiError) {
          return {
            ok: false,
            status: error.status,
            message: error.message,
            universityEmailVerified:
              typeof error.payload?.universityEmailVerified === "boolean"
                ? (error.payload.universityEmailVerified as boolean)
                : undefined,
            personalEmailVerified:
              typeof error.payload?.personalEmailVerified === "boolean"
                ? (error.payload.personalEmailVerified as boolean)
                : undefined,
          };
        }

        return {
          ok: false,
          status: 0,
          message: "Unable to connect to the server. Please check your connection and try again.",
        };
      }
    },
    []
  );

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      role: session?.user.role ?? null,
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
}
