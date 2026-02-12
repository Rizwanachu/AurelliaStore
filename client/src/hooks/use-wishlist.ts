import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api, buildUrl } from "@shared/routes";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useWishlist() {
  return useQuery({
    queryKey: [api.wishlist.list.path],
    queryFn: async () => {
      const res = await fetch(api.wishlist.list.path, { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch wishlist");
      return parseWithLogging(api.wishlist.list.responses[200], await res.json(), "wishlist.list");
    },
  });
}

export function useAddToWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (productId: string) => {
      const validated = api.wishlist.add.input.parse({ productId });
      const res = await fetch(api.wishlist.add.path, {
        method: api.wishlist.add.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.wishlist.add.responses[400], await res.json(), "wishlist.add.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.wishlist.add.responses[401], await res.json(), "wishlist.add.401");
          throw new Error(`401: ${err.message}`);
        }
        throw new Error("Failed to add to wishlist");
      }
      return parseWithLogging(api.wishlist.add.responses[201], await res.json(), "wishlist.add.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.wishlist.list.path] });
    },
  });
}

export function useRemoveFromWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (productId: string) => {
      const url = buildUrl(api.wishlist.remove.path, { id: productId });
      const res = await fetch(url, { method: api.wishlist.remove.method, credentials: "include" });

      if (!res.ok) {
        if (res.status === 401) {
          const err = parseWithLogging(api.wishlist.remove.responses[401], await res.json(), "wishlist.remove.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.wishlist.remove.responses[404], await res.json(), "wishlist.remove.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to remove from wishlist");
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.wishlist.list.path] });
    },
  });
}
