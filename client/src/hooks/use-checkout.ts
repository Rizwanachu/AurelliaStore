import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { api, type CheckoutInput } from "@shared/routes";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useCheckout() {
  return useMutation({
    mutationFn: async (input: CheckoutInput) => {
      const validated = api.checkout.create.input.parse(input);
      const res = await fetch(api.checkout.create.path, {
        method: api.checkout.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.checkout.create.responses[400], await res.json(), "checkout.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.checkout.create.responses[401], await res.json(), "checkout.create.401");
          throw new Error(`401: ${err.message}`);
        }
        throw new Error("Failed to checkout");
      }

      return parseWithLogging(api.checkout.create.responses[201], await res.json(), "checkout.create.201");
    },
  });
}
