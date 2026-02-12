import { useQuery } from "@tanstack/react-query";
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

export function useMyOrders() {
  return useQuery({
    queryKey: [api.orders.my.path],
    queryFn: async () => {
      const res = await fetch(api.orders.my.path, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) throw new Error("401: Unauthorized");
        throw new Error("Failed to fetch orders");
      }
      return parseWithLogging(api.orders.my.responses[200], await res.json(), "orders.my.200");
    },
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: [api.orders.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.orders.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) throw new Error("401: Unauthorized");
        if (res.status === 404) return null;
        throw new Error("Failed to fetch order");
      }
      return parseWithLogging(api.orders.get.responses[200], await res.json(), "orders.get.200");
    },
  });
}
