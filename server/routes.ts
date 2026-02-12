import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";

function getUserId(req: any): string {
  return req.user?.claims?.sub;
}

function isAdmin(req: any): boolean {
  const email = (req.user?.claims?.email as string | undefined) ?? "";
  return email.toLowerCase().endsWith("@replit.com");
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Products
  app.get(api.products.list.path, async (req, res) => {
    const input = api.products.list.input?.parse(req.query);
    const products = await storage.listProducts({
      q: input?.q,
      category: input?.category,
      featured: input?.featured,
      active: input?.active,
      limit: input?.limit,
    });
    res.json(products);
  });

  app.get(api.products.get.path, async (req, res) => {
    const id = req.params.id;
    const product = await storage.getProductDetail(id);
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json(product);
  });

  app.post(api.products.create.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.products.create.input.parse(req.body);
      const created = await storage.createProduct(input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  app.put(api.products.update.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.products.update.input.parse(req.body);
      const updated = await storage.updateProduct(req.params.id, input as any);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      if (err instanceof Error && err.message === "NotFound") {
        return res.status(404).json({ message: "Not found" });
      }
      throw err;
    }
  });

  app.delete(api.products.delete.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (err) {
      if (err instanceof Error && err.message === "NotFound") {
        return res.status(404).json({ message: "Not found" });
      }
      throw err;
    }
  });

  // Reviews
  app.get(api.products.reviews.list.path, async (req, res) => {
    const productId = req.params.id;
    const detail = await storage.getProductDetail(productId);
    if (!detail) return res.status(404).json({ message: "Not found" });
    const reviews = await storage.listReviews(detail.id);
    res.json(reviews);
  });

  app.post(api.products.reviews.create.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const productId = req.params.id;
    const detail = await storage.getProductDetail(productId);
    if (!detail) return res.status(404).json({ message: "Not found" });

    try {
      const input = api.products.reviews.create.input.parse(req.body);
      const created = await storage.createReview(detail.id, userId, input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  // Wishlist
  app.get(api.wishlist.list.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const items = await storage.listWishlist(userId);
    res.json(items);
  });

  app.post(api.wishlist.add.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      const input = api.wishlist.add.input.parse(req.body);
      await storage.addWishlist(userId, input.productId);
      res.status(201).json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  app.delete(api.wishlist.remove.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      await storage.removeWishlist(userId, req.params.id);
      res.status(204).send();
    } catch (err) {
      if (err instanceof Error && err.message === "NotFound") {
        return res.status(404).json({ message: "Not found" });
      }
      throw err;
    }
  });

  // Addresses
  app.get(api.addresses.list.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const list = await storage.listAddresses(userId);
    res.json(list);
  });

  app.post(api.addresses.create.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      const input = api.addresses.create.input.parse(req.body);
      const created = await storage.createAddress(userId, input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  app.put(api.addresses.update.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      const input = api.addresses.update.input.parse(req.body);
      const updated = await storage.updateAddress(userId, req.params.id, input as any);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      if (err instanceof Error && err.message === "NotFound") {
        return res.status(404).json({ message: "Not found" });
      }
      throw err;
    }
  });

  app.delete(api.addresses.delete.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      await storage.deleteAddress(userId, req.params.id);
      res.status(204).send();
    } catch (err) {
      if (err instanceof Error && err.message === "NotFound") {
        return res.status(404).json({ message: "Not found" });
      }
      throw err;
    }
  });

  // Cart quote
  app.post(api.cart.quote.path, async (req, res) => {
    try {
      const input = api.cart.quote.input.parse(req.body);
      const quote = await storage.quoteCart(input as any);
      res.json(quote);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  // Checkout
  app.post(api.checkout.create.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      const input = api.checkout.create.input.parse(req.body);
      const created = await storage.checkout(userId, input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  // Orders
  app.get(api.orders.my.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const list = await storage.listMyOrders(userId);
    res.json(list);
  });

  app.get(api.orders.get.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const order = await storage.getMyOrder(userId, req.params.id);
    if (!order) return res.status(404).json({ message: "Not found" });
    res.json(order);
  });

  // Admin
  app.get(api.admin.metrics.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    const metrics = await storage.adminMetrics();
    res.json(metrics);
  });

  app.get(api.admin.orders.list.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    const list = await storage.adminListOrders();
    res.json(list);
  });

  app.patch(api.admin.orders.updateStatus.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.admin.orders.updateStatus.input.parse(req.body);
      const updated = await storage.adminUpdateOrderStatus(req.params.id, input.status, input.trackingNumber);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      if (err instanceof Error && err.message === "NotFound") {
        return res.status(404).json({ message: "Not found" });
      }
      throw err;
    }
  });

  app.get(api.admin.discountCodes.list.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    const list = await storage.adminListDiscountCodes();
    res.json(list);
  });

  app.post(api.admin.discountCodes.create.path, isAuthenticated, async (req: any, res) => {
    if (!isAdmin(req)) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.admin.discountCodes.create.input.parse(req.body);
      const created = await storage.adminCreateDiscountCode(input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0]?.message ?? "Invalid input",
          field: err.errors[0]?.path?.join("."),
        });
      }
      throw err;
    }
  });

  return httpServer;
}
