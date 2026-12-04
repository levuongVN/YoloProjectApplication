import type { Session } from "@supabase/supabase-js";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "./authContext";
import { authClient, authConfigured } from "./supabase";

export function AuthProvider({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const account = useRef<string | undefined>(undefined);
  const [state, setState] = useState({ session: null as Session | null, loading: authConfigured, failed: false });
  useEffect(() => {
    if (!authConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void authClient().then((client) => {
      if (!active) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        const current = session?.user.id;
        const previous = account.current;
        account.current = current;
        if (previous && current !== previous) {
          const queryKey = ["private", previous];
          void cache.cancelQueries({ queryKey });
          cache.removeQueries({ queryKey });
          const mutations = cache.getMutationCache();
          for (const mutation of mutations.findAll({ mutationKey: queryKey })) mutations.remove(mutation);
        }
        setState({ session, loading: false, failed: false });
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }).catch(() => {
      if (active) setState({ session: null, loading: false, failed: true });
    });
    return () => { active = false; unsubscribe?.(); };
  }, [cache]);
  return <AuthContext.Provider value={{ ...state, isCurrentAccount: (id) => account.current === id }}>{children}</AuthContext.Provider>;
}
