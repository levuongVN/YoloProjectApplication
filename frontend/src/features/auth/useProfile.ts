import { useQuery } from "@tanstack/react-query";
import { getProfile } from "../../services/accountService";
import { useAuth } from "./authContext";

export function useProfile(fresh = false) {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["private", session?.user.id, "profile"],
    queryFn: ({ signal }) => getProfile(signal, session?.user.id),
    enabled: !!session,
    retry: false,
    refetchOnMount: fresh ? "always" : true,
    refetchOnWindowFocus: fresh ? "always" : true,
    refetchInterval: fresh ? 30_000 : false,
  });
}
