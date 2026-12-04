import type { Session } from "@supabase/supabase-js";
import { createContext, useContext } from "react";

export const AuthContext = createContext<{ session: Session | null; loading: boolean; failed: boolean; isCurrentAccount: (id: string) => boolean }>({
  session: null, loading: false, failed: false, isCurrentAccount: () => false,
});

export function useAuth() {
  return useContext(AuthContext);
}
