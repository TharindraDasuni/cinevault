"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

interface AuthValue {
  user: User | null;
  ready: boolean;
  configError: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    try {
      const supabase = getSupabase();

      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (active) {
            setUser(data.session?.user ?? null);
            setReady(true);
          }
        })
        .catch(() => {
          if (active) {
            setReady(true);
          }
        });

      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        setUser(session?.user ?? null);
        if (event === "SIGNED_OUT") {
          router.replace("/login");
        }
      });

      unsubscribe = () => data.subscription.unsubscribe();
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : "Authentication is not configured.");
      setReady(true);
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ user, ready, configError, signOut }),
    [user, ready, configError, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
