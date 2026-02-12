import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  api,
  buildUrl,
  type CreateProductInput,
  type ProductDetail,
  type ProductsListResponse,
  type UpdateProductInput,
} from "@shared/routes";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useProducts(params?: z.infer<typeof api.products.list.input>) {
  const queryKey = [api.products.list.path, params ? JSON.stringify(params) : ""];
  return useQuery({
    queryKey,
    queryFn: async () => {
      const input = api.products.list.input?.parse(params);
      const qs = input
        ? `?${new URLSearchParams(
            Object.entries(input as Record<string, unknown>)
              .filter(([, v]) => v !== undefined && v !== null && v !== "")
              .map(([k, v]) => [k, String(v)])
          ).toString()}`
        : "";
      const res = await fetch(`${api.products.list.path}${qs}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
      const json = await res.json();
      return parseWithLogging<ProductsListResponse>(api.products.list.responses[200], json, "products.list");
    },
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: [api.products.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.products.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Failed to fetch product: ${res.status}`);
      const json = await res.json();
      return parseWithLogging<ProductDetail>(api.products.get.responses[200], json, "products.get");
    },
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateProductInput) => {
      const validated = api.products.create.input.parse(input);
      const res = await fetch(api.products.create.path, {
        method: api.products.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.products.create.responses[400], await res.json(), "products.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.products.create.responses[401], await res.json(), "products.create.401");
          throw new Error(`401: ${err.message}`);
        }
        throw new Error("Failed to create product");
      }

      return parseWithLogging(api.products.create.responses[201], await res.json(), "products.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.products.list.path] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: UpdateProductInput }) => {
      const validated = api.products.update.input.parse(updates);
      const url = buildUrl(api.products.update.path, { id });
      const res = await fetch(url, {
        method: api.products.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.products.update.responses[400], await res.json(), "products.update.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.products.update.responses[401], await res.json(), "products.update.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.products.update.responses[404], await res.json(), "products.update.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to update product");
      }

      return parseWithLogging(api.products.update.responses[200], await res.json(), "products.update.200");
    },
    onSuccess: async (_data, vars) => {
      await qc.invalidateQueries({ queryKey: [api.products.list.path] });
      await qc.invalidateQueries({ queryKey: [api.products.get.path, vars.id] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const url = buildUrl(api.products.delete.path, { id });
      const res = await fetch(url, { method: api.products.delete.method, credentials: "include" });

      if (!res.ok) {
        if (res.status === 401) {
          const err = parseWithLogging(api.products.delete.responses[401], await res.json(), "products.delete.401");
          throw new Error(`401: ${err.message}`);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.products.delete.responses[404], await res.json(), "products.delete.404");
          throw new Error(err.message);
        }
        throw new Error("Failed to delete product");
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.products.list.path] });
    },
  });
}
