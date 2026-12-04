import type { Session } from "@supabase/supabase-js";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "./authContext";
import { authClient, authConfigured } from "./supabase";

export function AuthProvider({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const [state, setState] = useState({ session: null as Session | null, loading: authConfigured, failed: false });
  useEffect(() => {
    if (!authConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    let previous: string | undefined;
    void authClient().then((client) => {
      if (!active) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        const current = session?.user.id;
        if (previous && current !== previous) {
          const queryKey = ["private", previous];
          void cache.cancelQueries({ queryKey });
          cache.removeQueries({ queryKey });
        }
        previous = current;
        setState({ session, loading: false, failed: false });
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }).catch(() => {
      if (active) setState({ session: null, loading: false, failed: true });
    });
    return () => { active = false; unsubscribe?.(); };
  }, [cache]);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
