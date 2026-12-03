import { useQuery } from "@tanstack/react-query";
import { listDiseases } from "../services/diseaseService";

export function useDiseases() {
  return useQuery({ queryKey: ["disease-catalog"], queryFn: ({ signal }) => listDiseases(signal) });
}
