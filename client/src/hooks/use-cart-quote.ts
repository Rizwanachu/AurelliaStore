import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { api, type CartQuoteInput, type CartQuoteResponse } from "@shared/routes";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useCartQuote() {
  return useMutation({
    mutationFn: async (input: CartQuoteInput): Promise<CartQuoteResponse> => {
      const validated = api.cart.quote.input.parse(input);
      const res = await fetch(api.cart.quote.path, {
        method: api.cart.quote.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.cart.quote.responses[400], await res.json(), "cart.quote.400");
          throw new Error(err.message);
        }
        throw new Error("Failed to quote cart");
      }

      return parseWithLogging(api.cart.quote.responses[200], await res.json(), "cart.quote.200");
    },
  });
}
