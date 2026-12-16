import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, clearToken, getToken, setToken } from "./api";
import type { Workspace } from "../types";

interface AuthContextValue {
  ready: boolean;
  workspace: Workspace | null;
  email: string | null;
  signIn: (token: string, workspace: Workspace, email: string) => void;
  signOut: () => void;
  updateWorkspacePlan: (plan: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();

    if (!token) {
      setReady(true);
      return;
    }

    api
      .get<{ user: { email: string }; workspace: Workspace }>("/auth/me")
      .then((data) => {
        setWorkspace(data.workspace);
        setEmail(data.user.email);
      })
      .catch(() => {
        clearToken();
      })
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback(
    (token: string, nextWorkspace: Workspace, nextEmail: string) => {
      setToken(token);
      setWorkspace(nextWorkspace);
      setEmail(nextEmail);
    },
    []
  );

  const signOut = useCallback(() => {
    clearToken();
    setWorkspace(null);
    setEmail(null);
  }, []);

  const updateWorkspacePlan = useCallback((plan: string) => {
    setWorkspace((current) => (current ? { ...current, plan } : current));
  }, []);

  const value = useMemo(
    () => ({
      ready,
      workspace,
      email,
      signIn,
      signOut,
      updateWorkspacePlan,
    }),
    [ready, workspace, email, signIn, signOut, updateWorkspacePlan]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus dipakai di dalam AuthProvider");
  }
  return context;
}
