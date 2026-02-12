import { Link } from "wouter";
import { Heart, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Price } from "@/components/Price";
import type { ProductListItem } from "@shared/schema";

export function ProductCard({
  product,
  isWished,
  onToggleWishlist,
  wishlistBusy,
}: {
  product: ProductListItem;
  isWished: boolean;
  onToggleWishlist: () => void;
  wishlistBusy?: boolean;
}) {
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <div className="absolute -top-10 left-1/2 h-44 w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,hsl(var(--primary)/.22),transparent_60%)] blur-2xl" />
      </div>

      <div className="relative">
        <Link
          href={`/products/${product.id}`}
          className="block"
          data-testid={`product-open-${product.id}`}
        >
          <div className="aspect-[4/5] w-full overflow-hidden bg-[linear-gradient(180deg,hsl(var(--muted)),hsl(var(--card)))]">
            {product.heroImageUrl ? (
              <img
                src={product.heroImageUrl}
                alt={product.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <div className="rounded-2xl border border-border bg-background/60 px-4 py-2 text-xs text-muted-foreground shadow-sm">
                  No image
                </div>
              </div>
            )}
          </div>
        </Link>

        <button
          onClick={onToggleWishlist}
          disabled={wishlistBusy}
          className={cn(
            "absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-background/70 shadow-sm backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 aurelle-focus",
            wishlistBusy && "opacity-60 cursor-not-allowed"
          )}
          data-testid={`wishlist-toggle-${product.id}`}
          aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-all duration-200",
              isWished ? "fill-primary text-primary" : "text-foreground/80 group-hover:text-foreground"
            )}
          />
        </button>

        {product.isFeatured && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-border bg-card/80 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Featured
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              {product.category}
            </div>
            <div className="mt-1 line-clamp-2 text-base font-semibold leading-snug">
              {product.title}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <Price value={product.minPrice} className="justify-end" />
            {product.hasDiscount && (
              <div className="mt-1 text-xs text-muted-foreground">
                Limited offer
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              product.isInStock
                ? "border-border bg-background/60 text-foreground/80"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            )}
          >
            {product.isInStock ? "In stock" : "Sold out"}
          </span>
          <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
            SKU {product.sku}
          </span>
        </div>
      </div>
    </div>
  );
}
