import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const productCategoryEnum = pgEnum("product_category", [
  "New Arrivals",
  "Best Sellers",
  "Limited Collection",
  "Sarees",
  "Lehengas",
  "Gowns",
  "Kurtas",
  "Co-ords",
  "Accessories",
]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
]);

export const fulfillmentMethodEnum = pgEnum("fulfillment_method", [
  "prepaid",
  "cod",
]);

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sku: text("sku").notNull().unique(),
  category: productCategoryEnum("category").notNull(),
  fabric: text("fabric"),
  tags: text("tags").array().notNull().default(sql`ARRAY[]::text[]`),
  isFeatured: boolean("is_featured").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const productImages = pgTable("product_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const productVariants = pgTable("product_variants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  size: text("size"),
  color: text("color"),
  stockQty: integer("stock_qty").notNull().default(0),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  compareAtPrice: numeric("compare_at_price", { precision: 12, scale: 2 }),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const productReviews = pgTable("product_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  rating: integer("rating").notNull(),
  title: text("title"),
  body: text("body"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const wishlists = pgTable("wishlists", {
  userId: varchar("user_id").notNull(),
  productId: varchar("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const addresses = pgTable("addresses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  line1: text("line1").notNull(),
  line2: text("line2"),
  city: text("city").notNull(),
  state: text("state").notNull(),
  postalCode: text("postal_code").notNull(),
  country: text("country").notNull().default("India"),
  isDefault: boolean("is_default").notNull().default(false),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  orderNumber: text("order_number").notNull().unique(),
  status: orderStatusEnum("status").notNull().default("pending"),
  fulfillmentMethod: fulfillmentMethodEnum("fulfillment_method")
    .notNull()
    .default("prepaid"),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  discountTotal: numeric("discount_total", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  shippingTotal: numeric("shipping_total", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  taxTotal: numeric("tax_total", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  grandTotal: numeric("grand_total", { precision: 12, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("INR"),
  shippingAddress: jsonb("shipping_address").notNull(),
  discountCode: text("discount_code"),
  paymentProvider: text("payment_provider"),
  paymentRef: text("payment_ref"),
  trackingNumber: text("tracking_number"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull(),
  variantId: varchar("variant_id"),
  titleSnapshot: text("title_snapshot").notNull(),
  skuSnapshot: text("sku_snapshot").notNull(),
  sizeSnapshot: text("size_snapshot"),
  colorSnapshot: text("color_snapshot"),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull(),
});

export const discountCodes = pgTable("discount_codes", {
  code: text("code").primaryKey(),
  description: text("description"),
  percentOff: integer("percent_off"),
  amountOff: numeric("amount_off", { precision: 12, scale: 2 }),
  minSubtotal: numeric("min_subtotal", { precision: 12, scale: 2 }),
  startsAt: timestamp("starts_at"),
  endsAt: timestamp("ends_at"),
  isActive: boolean("is_active").notNull().default(true),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export const insertProductImageSchema = createInsertSchema(productImages).omit({
  id: true,
});

export const insertProductVariantSchema = createInsertSchema(productVariants).omit({
  id: true,
});

export const insertReviewSchema = createInsertSchema(productReviews).omit({
  id: true,
  createdAt: true,
});

export const insertAddressSchema = createInsertSchema(addresses).omit({
  id: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
});

export const insertDiscountCodeSchema = createInsertSchema(discountCodes);

export type Product = typeof products.$inferSelect;
export type ProductImage = typeof productImages.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type ProductReview = typeof productReviews.$inferSelect;
export type WishlistItem = typeof wishlists.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type DiscountCode = typeof discountCodes.$inferSelect;

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertProductImage = z.infer<typeof insertProductImageSchema>;
export type InsertProductVariant = z.infer<typeof insertProductVariantSchema>;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type InsertAddress = z.infer<typeof insertAddressSchema>;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type InsertDiscountCode = z.infer<typeof insertDiscountCodeSchema>;

export type CreateProductRequest = InsertProduct & {
  images?: Omit<InsertProductImage, "productId">[];
  variants?: Omit<InsertProductVariant, "productId">[];
};

export type UpdateProductRequest = Partial<CreateProductRequest>;

export type ProductListItem = Product & {
  heroImageUrl?: string | null;
  minPrice: string;
  maxPrice: string;
  hasDiscount: boolean;
  isInStock: boolean;
};

export type ProductDetailResponse = Product & {
  images: ProductImage[];
  variants: ProductVariant[];
  related: ProductListItem[];
  reviews: (ProductReview & { user?: { id: string; firstName?: string | null; lastName?: string | null; profileImageUrl?: string | null } })[];
};

export interface CartItem {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface CartPriceQuote {
  itemsSubtotal: string;
  discountTotal: string;
  shippingTotal: string;
  taxTotal: string;
  grandTotal: string;
  currency: "INR";
}

export interface CartResponse {
  items: Array<{
    product: ProductListItem;
    variant?: ProductVariant;
    quantity: number;
    lineTotal: string;
  }>;
  quote: CartPriceQuote;
}

export interface CheckoutAddressInput {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}

export interface CheckoutRequest {
  items: CartItem[];
  fulfillmentMethod: "prepaid" | "cod";
  address: CheckoutAddressInput;
  discountCode?: string;
}

export interface CheckoutResponse {
  order: Order;
  orderItems: OrderItem[];
}

export interface AdminMetricsResponse {
  totalRevenue: string;
  totalOrders: number;
  pendingOrders: number;
  lowStockVariants: Array<{ variantId: string; productId: string; title: string; sku: string; size?: string | null; color?: string | null; stockQty: number }>;
}
