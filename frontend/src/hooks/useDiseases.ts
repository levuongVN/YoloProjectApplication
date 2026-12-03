import { useQuery } from "@tanstack/react-query";

export function useDiseases() {
  return useQuery({
    queryKey: ["disease-catalog"],
    queryFn: async ({ signal }) => {
      const { listDiseases } = await import("../services/diseaseService");
      return listDiseases(signal);
    },
  });
}
