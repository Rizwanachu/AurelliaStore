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

export function useAdminMetrics() {
  return useQuery({
    queryKey: [api.admin.metrics.path],
    queryFn: async () => {
      const res = await fetch(api.admin.metrics.path, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) throw new Error("401: Unauthorized");
        throw new Error("Failed to fetch metrics");
      }
      return parseWithLogging(api.admin.metrics.responses[200], await res.json(), "admin.metrics.200");
    },
  });
}

export function useAdminOrders() {
  return useQuery({
    queryKey: [api.admin.orders.list.path],
    queryFn: async () => {
      const res = await fetch(api.admin.orders.list.path, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) throw new Error("401: Unauthorized");
        throw new Error("Failed to fetch admin orders");
      }
      return parseWithLogging(api.admin.orders.list.responses[200], await res.json(), "admin.orders.list.200");
    },
  });
}

export function useUpdateAdminOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: z.infer<typeof api.admin.orders.updateStatus.input>;
    }) => {
      const validated = api.admin.orders.updateStatus.input.parse(input);
      const url = buildUrl(api.admin.orders.updateStatus.path, { id });
      const res = await fetch(url, {
        method: api.admin.orders.updateStatus.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.admin.orders.updateStatus.responses[400], await res.json(), "admin.orders.updateStatus.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.admin.orders.updateStatus.responses[401], await res.json(), "admin.orders.updateStatus.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.admin.orders.updateStatus.responses[404], await res.json(), "admin.orders.updateStatus.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to update order status");
      }

      return parseWithLogging(api.admin.orders.updateStatus.responses[200], await res.json(), "admin.orders.updateStatus.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.admin.orders.list.path] });
      await qc.invalidateQueries({ queryKey: [api.admin.metrics.path] });
    },
  });
}

export function useAdminDiscountCodes() {
  return useQuery({
    queryKey: [api.admin.discountCodes.list.path],
    queryFn: async () => {
      const res = await fetch(api.admin.discountCodes.list.path, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) throw new Error("401: Unauthorized");
        throw new Error("Failed to fetch discount codes");
      }
      return parseWithLogging(api.admin.discountCodes.list.responses[200], await res.json(), "admin.discountCodes.list.200");
    },
  });
}

export function useCreateDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: z.infer<typeof api.admin.discountCodes.create.input>) => {
      const validated = api.admin.discountCodes.create.input.parse(input);
      const res = await fetch(api.admin.discountCodes.create.path, {
        method: api.admin.discountCodes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.admin.discountCodes.create.responses[400], await res.json(), "admin.discountCodes.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.admin.discountCodes.create.responses[401], await res.json(), "admin.discountCodes.create.401");
          throw new Error(`401: ${err.message}`);
        }
        throw new Error("Failed to create discount code");
      }

      return parseWithLogging(api.admin.discountCodes.create.responses[201], await res.json(), "admin.discountCodes.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.admin.discountCodes.list.path] });
    },
  });
}
