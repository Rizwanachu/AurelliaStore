import { db } from "./db";
import {
  addresses,
  discountCodes,
  orderItems,
  orders,
  productImages,
  productReviews,
  productVariants,
  products,
  wishlists,
  type Address,
  type AdminMetricsResponse,
  type CheckoutRequest,
  type CheckoutResponse,
  type CreateProductRequest,
  type DiscountCode,
  type InsertAddress,
  type InsertDiscountCode,
  type Order,
  type OrderItem,
  type Product,
  type ProductDetailResponse,
  type ProductImage,
  type ProductListItem,
  type ProductReview,
  type ProductVariant,
  type UpdateProductRequest,
} from "@shared/schema";
import { and, asc, count, desc, eq, ilike, inArray, sql, sum } from "drizzle-orm";
import { authStorage } from "./replit_integrations/auth";

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function moneyToNumber(n: string | number): number {
  if (typeof n === "number") return n;
  const parsed = Number(n);
  return Number.isFinite(parsed) ? parsed : 0;
}

function orderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase();
  return `AUR-${y}${m}${d}-${rand}`;
}

export interface IStorage {
  listProducts(params?: {
    q?: string;
    category?: string;
    featured?: boolean;
    active?: boolean;
    limit?: number;
  }): Promise<ProductListItem[]>;
  getProductDetail(idOrSlug: string): Promise<ProductDetailResponse | undefined>;
  createProduct(input: CreateProductRequest): Promise<Product>;
  updateProduct(id: string, input: UpdateProductRequest): Promise<Product>;
  deleteProduct(id: string): Promise<void>;

  listReviews(productId: string): Promise<ProductReview[]>;
  createReview(productId: string, userId: string, input: Omit<ProductReview, "id" | "productId" | "userId" | "createdAt">): Promise<ProductReview>;

  listWishlist(userId: string): Promise<ProductListItem[]>;
  addWishlist(userId: string, productId: string): Promise<void>;
  removeWishlist(userId: string, productId: string): Promise<void>;

  listAddresses(userId: string): Promise<Address[]>;
  createAddress(userId: string, input: InsertAddress): Promise<Address>;
  updateAddress(userId: string, id: string, input: Partial<InsertAddress>): Promise<Address>;
  deleteAddress(userId: string, id: string): Promise<void>;

  quoteCart(input: { items: { productId: string; variantId?: string; quantity: number }[]; discountCode?: string }): Promise<import("@shared/schema").CartResponse>;
  checkout(userId: string, input: CheckoutRequest): Promise<CheckoutResponse>;

  listMyOrders(userId: string): Promise<Array<Order & { items: OrderItem[] }>>;
  getMyOrder(userId: string, id: string): Promise<(Order & { items: OrderItem[] }) | undefined>;

  adminListOrders(): Promise<Order[]>;
  adminUpdateOrderStatus(id: string, status: string, trackingNumber?: string): Promise<Order>;
  adminListDiscountCodes(): Promise<DiscountCode[]>;
  adminCreateDiscountCode(input: InsertDiscountCode): Promise<DiscountCode>;
  adminMetrics(): Promise<AdminMetricsResponse>;
}

export class DatabaseStorage implements IStorage {
  async listProducts(params?: {
    q?: string;
    category?: string;
    featured?: boolean;
    active?: boolean;
    limit?: number;
  }): Promise<ProductListItem[]> {
    const limit = params?.limit ?? 24;

    const where = and(
      params?.q ? ilike(products.title, `%${params.q}%`) : undefined,
      params?.category ? eq(products.category, params.category as any) : undefined,
      params?.featured !== undefined ? eq(products.isFeatured, params.featured) : undefined,
      params?.active !== undefined ? eq(products.isActive, params.active) : undefined,
    );

    const rows = await db
      .select({
        product: products,
        heroImageUrl: sql<string | null>`(
          select ${productImages.url}
          from ${productImages}
          where ${productImages.productId} = ${products.id}
          order by ${productImages.sortOrder} asc
          limit 1
        )`,
        minPrice: sql<string>`coalesce((select min(${productVariants.price}) from ${productVariants} where ${productVariants.productId} = ${products.id} and ${productVariants.isActive} = true), '0')`,
        maxPrice: sql<string>`coalesce((select max(${productVariants.price}) from ${productVariants} where ${productVariants.productId} = ${products.id} and ${productVariants.isActive} = true), '0')`,
        hasDiscount: sql<boolean>`exists(
          select 1 from ${productVariants}
          where ${productVariants.productId} = ${products.id}
            and ${productVariants.compareAtPrice} is not null
            and ${productVariants.compareAtPrice} > ${productVariants.price}
        )`,
        isInStock: sql<boolean>`exists(
          select 1 from ${productVariants}
          where ${productVariants.productId} = ${products.id}
            and ${productVariants.stockQty} > 0
            and ${productVariants.isActive} = true
        )`,
      })
      .from(products)
      .where(where)
      .orderBy(desc(products.createdAt))
      .limit(limit);

    return rows.map((r) => ({
      ...r.product,
      heroImageUrl: r.heroImageUrl,
      minPrice: r.minPrice,
      maxPrice: r.maxPrice,
      hasDiscount: r.hasDiscount,
      isInStock: r.isInStock,
    }));
  }

  async getProductDetail(idOrSlug: string): Promise<ProductDetailResponse | undefined> {
    const [product] = await db
      .select()
      .from(products)
      .where(
        idOrSlug.includes("-")
          ? eq(products.slug, idOrSlug)
          : eq(products.id, idOrSlug)
      );

    if (!product) return undefined;

    const [imgs, vars, reviews] = await Promise.all([
      db.select().from(productImages).where(eq(productImages.productId, product.id)).orderBy(asc(productImages.sortOrder)),
      db.select().from(productVariants).where(eq(productVariants.productId, product.id)).orderBy(asc(productVariants.sortOrder)),
      db.select().from(productReviews).where(eq(productReviews.productId, product.id)).orderBy(desc(productReviews.createdAt)).limit(20),
    ]);

    const related = await this.listProducts({ category: product.category as any, active: true, limit: 8 });

    const enrichedReviews = await Promise.all(
      reviews.map(async (r) => {
        const user = await authStorage.getUser(r.userId);
        return {
          ...r,
          user: user
            ? {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                profileImageUrl: user.profileImageUrl,
              }
            : undefined,
        };
      })
    );

    return {
      ...product,
      images: imgs,
      variants: vars,
      related: related.filter((p) => p.id !== product.id).slice(0, 6),
      reviews: enrichedReviews,
    };
  }

  async createProduct(input: CreateProductRequest): Promise<Product> {
    const slug = input.slug?.trim() ? input.slug.trim() : slugify(input.title);

    const [created] = await db
      .insert(products)
      .values({
        ...input,
        slug,
        tags: input.tags ?? [],
      } as any)
      .returning();

    if (input.images?.length) {
      await db.insert(productImages).values(
        input.images.map((img, idx) => ({
          productId: created.id,
          url: img.url,
          alt: img.alt,
          sortOrder: img.sortOrder ?? idx,
        }))
      );
    }

    if (input.variants?.length) {
      await db.insert(productVariants).values(
        input.variants.map((v, idx) => ({
          productId: created.id,
          size: v.size ?? null,
          color: v.color ?? null,
          stockQty: v.stockQty ?? 0,
          price: String(v.price) as any,
          compareAtPrice: v.compareAtPrice != null ? (String(v.compareAtPrice) as any) : null,
          isActive: v.isActive ?? true,
          sortOrder: v.sortOrder ?? idx,
        }))
      );
    }

    return created;
  }

  async updateProduct(id: string, input: UpdateProductRequest): Promise<Product> {
    const updates: any = { ...input };
    if (typeof input.title === "string" && (!input.slug || !input.slug.trim())) {
      updates.slug = slugify(input.title);
    }
    if (Array.isArray(input.tags)) {
      updates.tags = input.tags;
    }

    const [updated] = await db
      .update(products)
      .set(updates)
      .where(eq(products.id, id))
      .returning();

    if (!updated) {
      throw new Error("NotFound");
    }

    if (input.images) {
      await db.delete(productImages).where(eq(productImages.productId, id));
      if (input.images.length) {
        await db.insert(productImages).values(
          input.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            alt: img.alt,
            sortOrder: img.sortOrder ?? idx,
          }))
        );
      }
    }

    if (input.variants) {
      await db.delete(productVariants).where(eq(productVariants.productId, id));
      if (input.variants.length) {
        await db.insert(productVariants).values(
          input.variants.map((v, idx) => ({
            productId: id,
            size: v.size ?? null,
            color: v.color ?? null,
            stockQty: v.stockQty ?? 0,
            price: String(v.price) as any,
            compareAtPrice: v.compareAtPrice != null ? (String(v.compareAtPrice) as any) : null,
            isActive: v.isActive ?? true,
            sortOrder: v.sortOrder ?? idx,
          }))
        );
      }
    }

    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    const result = await db.delete(products).where(eq(products.id, id));
    if (result.rowCount === 0) {
      throw new Error("NotFound");
    }
  }

  async listReviews(productId: string): Promise<ProductReview[]> {
    return await db
      .select()
      .from(productReviews)
      .where(eq(productReviews.productId, productId))
      .orderBy(desc(productReviews.createdAt));
  }

  async createReview(
    productId: string,
    userId: string,
    input: Omit<ProductReview, "id" | "productId" | "userId" | "createdAt">
  ): Promise<ProductReview> {
    const [created] = await db
      .insert(productReviews)
      .values({
        productId,
        userId,
        rating: (input as any).rating,
        title: (input as any).title,
        body: (input as any).body,
      })
      .returning();
    return created;
  }

  async listWishlist(userId: string): Promise<ProductListItem[]> {
    const wishlistRows = await db
      .select({ productId: wishlists.productId })
      .from(wishlists)
      .where(eq(wishlists.userId, userId));

    const ids = wishlistRows.map((r) => r.productId);
    if (!ids.length) return [];

    const productsList = await this.listProducts({ active: true, limit: 60 });
    const set = new Set(ids);
    return productsList.filter((p) => set.has(p.id));
  }

  async addWishlist(userId: string, productId: string): Promise<void> {
    await db
      .insert(wishlists)
      .values({ userId, productId } as any)
      .onConflictDoNothing();
  }

  async removeWishlist(userId: string, productId: string): Promise<void> {
    const result = await db
      .delete(wishlists)
      .where(and(eq(wishlists.userId, userId), eq(wishlists.productId, productId)));

    if (result.rowCount === 0) {
      throw new Error("NotFound");
    }
  }

  async listAddresses(userId: string): Promise<Address[]> {
    return await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, userId));
  }

  async createAddress(userId: string, input: InsertAddress): Promise<Address> {
    if (input.isDefault) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }

    const [created] = await db
      .insert(addresses)
      .values({ ...input, userId } as any)
      .returning();
    return created;
  }

  async updateAddress(
    userId: string,
    id: string,
    input: Partial<InsertAddress>
  ): Promise<Address> {
    if (input.isDefault) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }

    const [updated] = await db
      .update(addresses)
      .set(input as any)
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
      .returning();

    if (!updated) {
      throw new Error("NotFound");
    }

    return updated;
  }

  async deleteAddress(userId: string, id: string): Promise<void> {
    const result = await db
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)));
    if (result.rowCount === 0) {
      throw new Error("NotFound");
    }
  }

  async quoteCart(input: { items: { productId: string; variantId?: string; quantity: number }[]; discountCode?: string }): Promise<import("@shared/schema").CartResponse> {
    const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
    const variantIds = Array.from(
      new Set(input.items.map((i) => i.variantId).filter(Boolean) as string[])
    );

    const [productRows, variantRows] = await Promise.all([
      productIds.length
        ? db
            .select({
              product: products,
              heroImageUrl: sql<string | null>`(
                select ${productImages.url}
                from ${productImages}
                where ${productImages.productId} = ${products.id}
                order by ${productImages.sortOrder} asc
                limit 1
              )`,
              minPrice: sql<string>`coalesce((select min(${productVariants.price}) from ${productVariants} where ${productVariants.productId} = ${products.id} and ${productVariants.isActive} = true), '0')`,
              maxPrice: sql<string>`coalesce((select max(${productVariants.price}) from ${productVariants} where ${productVariants.productId} = ${products.id} and ${productVariants.isActive} = true), '0')`,
              hasDiscount: sql<boolean>`exists(
                select 1 from ${productVariants}
                where ${productVariants.productId} = ${products.id}
                  and ${productVariants.compareAtPrice} is not null
                  and ${productVariants.compareAtPrice} > ${productVariants.price}
              )`,
              isInStock: sql<boolean>`exists(
                select 1 from ${productVariants}
                where ${productVariants.productId} = ${products.id}
                  and ${productVariants.stockQty} > 0
                  and ${productVariants.isActive} = true
              )`,
            })
            .from(products)
            .where(inArray(products.id, productIds))
        : Promise.resolve([]),
      variantIds.length
        ? db.select().from(productVariants).where(inArray(productVariants.id, variantIds))
        : Promise.resolve([]),
    ]);

    const productMap = new Map<string, ProductListItem>();
    for (const r of productRows as any[]) {
      productMap.set(r.product.id, {
        ...r.product,
        heroImageUrl: r.heroImageUrl,
        minPrice: r.minPrice,
        maxPrice: r.maxPrice,
        hasDiscount: r.hasDiscount,
        isInStock: r.isInStock,
      });
    }

    const variantMap = new Map<string, ProductVariant>();
    for (const v of variantRows as ProductVariant[]) {
      variantMap.set(v.id, v);
    }

    let itemsSubtotal = 0;

    const items = input.items
      .map((i) => {
        const product = productMap.get(i.productId);
        if (!product) return null;

        const variant = i.variantId ? variantMap.get(i.variantId) : undefined;
        const unitPrice = variant ? moneyToNumber(variant.price as any) : moneyToNumber(product.minPrice);
        const quantity = i.quantity;
        const lineTotal = unitPrice * quantity;
        itemsSubtotal += lineTotal;

        return {
          product,
          variant,
          quantity,
          lineTotal: lineTotal.toFixed(2),
        };
      })
      .filter(Boolean) as Array<{ product: ProductListItem; variant?: ProductVariant; quantity: number; lineTotal: string }>;

    let discountTotal = 0;
    if (input.discountCode) {
      const [code] = await db
        .select()
        .from(discountCodes)
        .where(and(eq(discountCodes.code, input.discountCode), eq(discountCodes.isActive, true)));

      if (code) {
        const minSubtotal = code.minSubtotal ? moneyToNumber(code.minSubtotal as any) : 0;
        if (itemsSubtotal >= minSubtotal) {
          if (code.percentOff != null) {
            discountTotal = (itemsSubtotal * code.percentOff) / 100;
          } else if (code.amountOff != null) {
            discountTotal = Math.min(itemsSubtotal, moneyToNumber(code.amountOff as any));
          }
        }
      }
    }

    const shippingTotal = itemsSubtotal > 4999 ? 0 : 199;
    const taxTotal = 0;
    const grandTotal = Math.max(0, itemsSubtotal - discountTotal + shippingTotal + taxTotal);

    return {
      items,
      quote: {
        itemsSubtotal: itemsSubtotal.toFixed(2),
        discountTotal: discountTotal.toFixed(2),
        shippingTotal: shippingTotal.toFixed(2),
        taxTotal: taxTotal.toFixed(2),
        grandTotal: grandTotal.toFixed(2),
        currency: "INR",
      },
    };
  }

  async checkout(userId: string, input: CheckoutRequest): Promise<CheckoutResponse> {
    const quote = await this.quoteCart({ items: input.items, discountCode: input.discountCode });

    const shippingAddress = {
      fullName: input.address.fullName,
      phone: input.address.phone,
      line1: input.address.line1,
      line2: input.address.line2,
      city: input.address.city,
      state: input.address.state,
      postalCode: input.address.postalCode,
      country: input.address.country ?? "India",
    };

    const [createdOrder] = await db
      .insert(orders)
      .values({
        userId,
        orderNumber: orderNumber(),
        status: "pending" as any,
        fulfillmentMethod: input.fulfillmentMethod as any,
        subtotal: quote.quote.itemsSubtotal as any,
        discountTotal: quote.quote.discountTotal as any,
        shippingTotal: quote.quote.shippingTotal as any,
        taxTotal: quote.quote.taxTotal as any,
        grandTotal: quote.quote.grandTotal as any,
        currency: quote.quote.currency,
        shippingAddress: shippingAddress as any,
        discountCode: input.discountCode ?? null,
        paymentProvider: input.fulfillmentMethod === "cod" ? "cod" : "prepaid",
        paymentRef: null,
        trackingNumber: null,
      } as any)
      .returning();

    const createdItems: OrderItem[] = [];

    for (const item of quote.items) {
      const variant = item.variant;
      const skuSnapshot = variant
        ? `${item.product.sku}-${variant.size ?? ""}-${variant.color ?? ""}`
        : item.product.sku;

      const [created] = await db
        .insert(orderItems)
        .values({
          orderId: createdOrder.id,
          productId: item.product.id,
          variantId: variant?.id ?? null,
          titleSnapshot: item.product.title,
          skuSnapshot,
          sizeSnapshot: variant?.size ?? null,
          colorSnapshot: variant?.color ?? null,
          unitPrice: (variant ? variant.price : item.product.minPrice) as any,
          quantity: item.quantity,
          lineTotal: item.lineTotal as any,
        } as any)
        .returning();

      createdItems.push(created);

      if (variant?.id) {
        await db
          .update(productVariants)
          .set({ stockQty: sql`${productVariants.stockQty} - ${item.quantity}` })
          .where(eq(productVariants.id, variant.id));
      }
    }

    return { order: createdOrder, orderItems: createdItems };
  }

  async listMyOrders(userId: string): Promise<Array<Order & { items: OrderItem[] }>> {
    const myOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    if (!myOrders.length) return [];

    const orderIds = myOrders.map((o) => o.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const map = new Map<string, OrderItem[]>();
    for (const it of items) {
      const arr = map.get(it.orderId) ?? [];
      arr.push(it);
      map.set(it.orderId, arr);
    }

    return myOrders.map((o) => ({ ...o, items: map.get(o.id) ?? [] }));
  }

  async getMyOrder(userId: string, id: string): Promise<(Order & { items: OrderItem[] }) | undefined> {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, id), eq(orders.userId, userId)));

    if (!order) return undefined;

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    return { ...order, items };
  }

  async adminListOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(200);
  }

  async adminUpdateOrderStatus(id: string, status: string, trackingNumber?: string): Promise<Order> {
    const [updated] = await db
      .update(orders)
      .set({ status: status as any, trackingNumber: trackingNumber ?? null } as any)
      .where(eq(orders.id, id))
      .returning();

    if (!updated) throw new Error("NotFound");
    return updated;
  }

  async adminListDiscountCodes(): Promise<DiscountCode[]> {
    return await db.select().from(discountCodes).orderBy(desc(discountCodes.isActive));
  }

  async adminCreateDiscountCode(input: InsertDiscountCode): Promise<DiscountCode> {
    const [created] = await db
      .insert(discountCodes)
      .values({
        ...input,
        code: input.code.toUpperCase(),
      } as any)
      .returning();
    return created;
  }

  async adminMetrics(): Promise<AdminMetricsResponse> {
    const [rev] = await db
      .select({ totalRevenue: sql<string>`coalesce(${sum(orders.grandTotal)}, '0')` })
      .from(orders)
      .where(eq(orders.status, "delivered" as any));

    const [tot] = await db.select({ totalOrders: count() }).from(orders);

    const [pending] = await db
      .select({ pendingOrders: count() })
      .from(orders)
      .where(eq(orders.status, "pending" as any));

    const lowStock = await db
      .select({
        variantId: productVariants.id,
        productId: products.id,
        title: products.title,
        sku: products.sku,
        size: productVariants.size,
        color: productVariants.color,
        stockQty: productVariants.stockQty,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(and(eq(productVariants.isActive, true), sql`${productVariants.stockQty} <= 3`))
      .orderBy(asc(productVariants.stockQty))
      .limit(20);

    return {
      totalRevenue: rev?.totalRevenue ?? "0",
      totalOrders: tot?.totalOrders ?? 0,
      pendingOrders: pending?.pendingOrders ?? 0,
      lowStockVariants: lowStock,
    };
  }
}

export const storage = new DatabaseStorage();
