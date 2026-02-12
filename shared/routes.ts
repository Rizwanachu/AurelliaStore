import { z } from "zod";
import {
  insertAddressSchema,
  insertDiscountCodeSchema,
  insertOrderSchema,
  insertProductSchema,
  insertProductVariantSchema,
  insertReviewSchema,
  orderStatusEnum,
  productCategoryEnum,
  type Address,
  type AdminMetricsResponse,
  type CheckoutResponse,
  type DiscountCode,
  type Order,
  type OrderItem,
  type Product,
  type ProductDetailResponse,
  type ProductListItem,
  type ProductReview,
  type ProductVariant,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

const idParam = z.object({ id: z.string().min(1) });

const listProductsInput = z
  .object({
    q: z.string().optional(),
    category: z.enum(productCategoryEnum.enumValues).optional(),
    featured: z.coerce.boolean().optional(),
    active: z.coerce.boolean().optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().min(1).max(60).optional(),
  })
  .optional();

const createProductInput = insertProductSchema
  .extend({
    images: z
      .array(
        z.object({
          url: z.string().url(),
          alt: z.string().optional(),
          sortOrder: z.number().int().min(0).optional(),
        })
      )
      .optional(),
    variants: z
      .array(
        insertProductVariantSchema
          .omit({ productId: true })
          .extend({
            price: z.coerce.number().min(0),
            compareAtPrice: z.coerce.number().min(0).optional(),
            stockQty: z.coerce.number().int().min(0).optional(),
            sortOrder: z.coerce.number().int().min(0).optional(),
          })
      )
      .optional(),
  })
  .extend({
    tags: z.array(z.string()).optional(),
  });

const updateProductInput = createProductInput.partial();

const createReviewInput = insertReviewSchema
  .omit({ userId: true })
  .extend({ rating: z.coerce.number().int().min(1).max(5) });

const addressInput = insertAddressSchema
  .omit({ userId: true })
  .extend({ country: z.string().optional().default("India") });

const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  quantity: z.coerce.number().int().min(1).max(20),
});

const checkoutInput = z.object({
  items: z.array(cartItemSchema).min(1),
  fulfillmentMethod: z.enum(["prepaid", "cod"]),
  address: addressInput,
  discountCode: z.string().optional(),
});

const updateOrderStatusInput = z.object({
  status: z.enum(orderStatusEnum.enumValues),
  trackingNumber: z.string().optional(),
});

const createDiscountCodeInput = insertDiscountCodeSchema.extend({
  percentOff: z.coerce.number().int().min(1).max(95).optional(),
  amountOff: z.coerce.number().min(0).optional(),
  minSubtotal: z.coerce.number().min(0).optional(),
  usageLimit: z.coerce.number().int().min(1).optional(),
  usedCount: z.coerce.number().int().min(0).optional(),
});

export const api = {
  products: {
    list: {
      method: "GET" as const,
      path: "/api/products" as const,
      input: listProductsInput,
      responses: {
        200: z.array(z.custom<ProductListItem>()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/products/:id" as const,
      responses: {
        200: z.custom<ProductDetailResponse>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/products" as const,
      input: createProductInput,
      responses: {
        201: z.custom<Product>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: "PUT" as const,
      path: "/api/products/:id" as const,
      input: updateProductInput,
      responses: {
        200: z.custom<Product>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/products/:id" as const,
      responses: {
        204: z.void(),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    reviews: {
      list: {
        method: "GET" as const,
        path: "/api/products/:id/reviews" as const,
        responses: {
          200: z.array(z.custom<ProductReview>()),
          404: errorSchemas.notFound,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/products/:id/reviews" as const,
        input: createReviewInput,
        responses: {
          201: z.custom<ProductReview>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },
  },
  wishlist: {
    list: {
      method: "GET" as const,
      path: "/api/wishlist" as const,
      responses: {
        200: z.array(z.custom<ProductListItem>()),
        401: errorSchemas.unauthorized,
      },
    },
    add: {
      method: "POST" as const,
      path: "/api/wishlist" as const,
      input: z.object({ productId: z.string().min(1) }),
      responses: {
        201: z.object({ ok: z.literal(true) }),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    remove: {
      method: "DELETE" as const,
      path: "/api/wishlist/:id" as const,
      responses: {
        204: z.void(),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
  },
  cart: {
    quote: {
      method: "POST" as const,
      path: "/api/cart/quote" as const,
      input: z.object({ items: z.array(cartItemSchema).min(1), discountCode: z.string().optional() }),
      responses: {
        200: z.custom<import("./schema").CartResponse>(),
        400: errorSchemas.validation,
      },
    },
  },
  checkout: {
    create: {
      method: "POST" as const,
      path: "/api/checkout" as const,
      input: checkoutInput,
      responses: {
        201: z.custom<CheckoutResponse>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
  },
  orders: {
    my: {
      method: "GET" as const,
      path: "/api/orders/my" as const,
      responses: {
        200: z.array(z.custom<Order & { items: OrderItem[] }>()),
        401: errorSchemas.unauthorized,
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/orders/:id" as const,
      responses: {
        200: z.custom<Order & { items: OrderItem[] }>(),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
  },
  admin: {
    metrics: {
      method: "GET" as const,
      path: "/api/admin/metrics" as const,
      responses: {
        200: z.custom<AdminMetricsResponse>(),
        401: errorSchemas.unauthorized,
      },
    },
    orders: {
      list: {
        method: "GET" as const,
        path: "/api/admin/orders" as const,
        responses: {
          200: z.array(z.custom<Order>()),
          401: errorSchemas.unauthorized,
        },
      },
      updateStatus: {
        method: "PATCH" as const,
        path: "/api/admin/orders/:id/status" as const,
        input: updateOrderStatusInput,
        responses: {
          200: z.custom<Order>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },
    discountCodes: {
      list: {
        method: "GET" as const,
        path: "/api/admin/discount-codes" as const,
        responses: {
          200: z.array(z.custom<DiscountCode>()),
          401: errorSchemas.unauthorized,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/admin/discount-codes" as const,
        input: createDiscountCodeInput,
        responses: {
          201: z.custom<DiscountCode>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
        },
      },
    },
  },
  addresses: {
    list: {
      method: "GET" as const,
      path: "/api/addresses" as const,
      responses: {
        200: z.array(z.custom<Address>()),
        401: errorSchemas.unauthorized,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/addresses" as const,
      input: addressInput,
      responses: {
        201: z.custom<Address>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: "PUT" as const,
      path: "/api/addresses/:id" as const,
      input: addressInput.partial(),
      responses: {
        200: z.custom<Address>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/addresses/:id" as const,
      responses: {
        204: z.void(),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
  },
} as const;

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url = url.replace(`:${key}`, String(value));
    }
  }
  return url;
}

export type ProductsListResponse = z.infer<typeof api.products.list.responses[200]>;
export type ProductDetail = z.infer<typeof api.products.get.responses[200]>;
export type CreateProductInput = z.infer<typeof api.products.create.input>;
export type UpdateProductInput = z.infer<typeof api.products.update.input>;
export type CreateReviewInput = z.infer<typeof api.products.reviews.create.input>;
export type WishlistListResponse = z.infer<typeof api.wishlist.list.responses[200]>;
export type CartQuoteInput = z.infer<typeof api.cart.quote.input>;
export type CartQuoteResponse = z.infer<typeof api.cart.quote.responses[200]>;
export type CheckoutInput = z.infer<typeof api.checkout.create.input>;
export type OrdersMyResponse = z.infer<typeof api.orders.my.responses[200]>;
export type AdminMetrics = z.infer<typeof api.admin.metrics.responses[200]>;
