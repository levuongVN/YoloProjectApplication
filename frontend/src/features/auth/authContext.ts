import type { Session } from "@supabase/supabase-js";
import { createContext, useContext } from "react";

export const AuthContext = createContext<{ session: Session | null; loading: boolean; failed: boolean }>({
  session: null, loading: false, failed: false,
});

export function useAuth() {
  return useContext(AuthContext);
}
