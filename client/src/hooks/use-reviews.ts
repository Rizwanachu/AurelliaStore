import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api, buildUrl, type CreateReviewInput } from "@shared/routes";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useProductReviews(productId: string) {
  return useQuery({
    queryKey: [api.products.reviews.list.path, productId],
    queryFn: async () => {
      const url = buildUrl(api.products.reviews.list.path, { id: productId });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return [];
      if (!res.ok) throw new Error("Failed to fetch reviews");
      return parseWithLogging(api.products.reviews.list.responses[200], await res.json(), "products.reviews.list");
    },
  });
}

export function useCreateReview(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateReviewInput) => {
      const validated = api.products.reviews.create.input.parse(input);
      const url = buildUrl(api.products.reviews.create.path, { id: productId });
      const res = await fetch(url, {
        method: api.products.reviews.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.products.reviews.create.responses[400], await res.json(), "reviews.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.products.reviews.create.responses[401], await res.json(), "reviews.create.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.products.reviews.create.responses[404], await res.json(), "reviews.create.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to create review");
      }

      return parseWithLogging(api.products.reviews.create.responses[201], await res.json(), "reviews.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.products.reviews.list.path, productId] });
      await qc.invalidateQueries({ queryKey: [api.products.get.path, productId] });
    },
  });
}
