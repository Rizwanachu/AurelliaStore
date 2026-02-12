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

export function useAddresses() {
  return useQuery({
    queryKey: [api.addresses.list.path],
    queryFn: async () => {
      const res = await fetch(api.addresses.list.path, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) throw new Error("401: Unauthorized");
        throw new Error("Failed to fetch addresses");
      }
      return parseWithLogging(api.addresses.list.responses[200], await res.json(), "addresses.list.200");
    },
  });
}

export function useCreateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: z.infer<typeof api.addresses.create.input>) => {
      const validated = api.addresses.create.input.parse(input);
      const res = await fetch(api.addresses.create.path, {
        method: api.addresses.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.addresses.create.responses[400], await res.json(), "addresses.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.addresses.create.responses[401], await res.json(), "addresses.create.401");
          throw new Error(`401: ${err.message}`);
        }
        throw new Error("Failed to create address");
      }

      return parseWithLogging(api.addresses.create.responses[201], await res.json(), "addresses.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.addresses.list.path] });
    },
  });
}

export function useUpdateAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: z.infer<typeof api.addresses.update.input> }) => {
      const validated = api.addresses.update.input.parse(updates);
      const url = buildUrl(api.addresses.update.path, { id });
      const res = await fetch(url, {
        method: api.addresses.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.addresses.update.responses[400], await res.json(), "addresses.update.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.addresses.update.responses[401], await res.json(), "addresses.update.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.addresses.update.responses[404], await res.json(), "addresses.update.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to update address");
      }

      return parseWithLogging(api.addresses.update.responses[200], await res.json(), "addresses.update.200");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.addresses.list.path] });
    },
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const url = buildUrl(api.addresses.delete.path, { id });
      const res = await fetch(url, { method: api.addresses.delete.method, credentials: "include" });

      if (!res.ok) {
        if (res.status === 401) {
          const err = parseWithLogging(api.addresses.delete.responses[401], await res.json(), "addresses.delete.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.addresses.delete.responses[404], await res.json(), "addresses.delete.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to delete address");
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.addresses.list.path] });
    },
  });
}
