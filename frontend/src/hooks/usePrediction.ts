import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import type { MockScenario } from "../services/mockPredictionService";

export function usePrediction() {
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  return useMutation({
    gcTime: 0,
    retry: false,
    async mutationFn({ file, scenario, intent }: { file: File; scenario: MockScenario; intent?: string }) {
      active.current?.abort();
      const controller = new AbortController();
      active.current = controller;
      try {
        const { predict } = await import("../services/predictionService");
        return await predict(file, scenario, controller.signal, intent);
      } finally {
        if (active.current === controller) active.current = null;
      }
    },
  });
}
