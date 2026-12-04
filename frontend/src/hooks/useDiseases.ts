import { useQuery } from "@tanstack/react-query";

export function useDiseases(enabled = true) {
  return useQuery({
    queryKey: ["disease-catalog"],
    enabled,
    queryFn: async ({ signal }) => {
      const { listDiseases } = await import("../services/diseaseService");
      return listDiseases(signal);
    },
  });
}
