import { useEffect, useMemo, useState } from "react";
import type { CartItem } from "@shared/schema";

const STORAGE_KEY = "aurelle.cart.v1";

function safeParse(json: string | null): CartItem[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed as CartItem[];
  } catch {
    return [];
  }
}

export function useCartState() {
  const [items, setItems] = useState<CartItem[]>(() => safeParse(localStorage.getItem(STORAGE_KEY)));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const count = useMemo(() => items.reduce((acc, i) => acc + (i.quantity || 0), 0), [items]);

  const addItem = (next: CartItem) => {
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.productId === next.productId && (p.variantId || "") === (next.variantId || ""));
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: Math.min(20, (copy[idx].quantity || 0) + next.quantity) };
        return copy;
      }
      return [...prev, next];
    });
  };

  const setQuantity = (key: { productId: string; variantId?: string }, quantity: number) => {
    setItems((prev) => {
      const q = Math.max(1, Math.min(20, quantity));
      return prev.map((p) =>
        p.productId === key.productId && (p.variantId || "") === (key.variantId || "") ? { ...p, quantity: q } : p
      );
    });
  };

  const removeItem = (key: { productId: string; variantId?: string }) => {
    setItems((prev) => prev.filter((p) => !(p.productId === key.productId && (p.variantId || "") === (key.variantId || ""))));
  };

  const clear = () => setItems([]);

  return { items, setItems, addItem, setQuantity, removeItem, clear, count };
}
