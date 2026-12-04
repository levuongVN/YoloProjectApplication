import { useQuery } from "@tanstack/react-query";
import { getProfile } from "../../services/accountService";
import { useAuth } from "./authContext";

export function useProfile() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["private", session?.user.id, "profile"],
    queryFn: ({ signal }) => getProfile(signal, session?.user.id),
    enabled: !!session,
    retry: false,
  });
}
