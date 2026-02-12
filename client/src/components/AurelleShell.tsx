import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  BadgePercent,
  BookHeart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  ReceiptIndianRupee,
  ShoppingBag,
  ShoppingCart,
  TicketPercent,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

function BrandMark() {
  return (
    <div className="relative">
      <div className="h-10 w-10 rounded-2xl bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/.55),transparent_55%),radial-gradient(circle_at_70%_80%,hsl(var(--foreground)/.12),transparent_45%),linear-gradient(180deg,hsl(var(--card)),hsl(var(--muted)))] shadow-lg shadow-black/10 ring-1 ring-black/5" />
      <div className="pointer-events-none absolute inset-0 rounded-2xl grain-overlay" />
    </div>
  );
}

export function AurelleShell({
  children,
  mode,
}: {
  children: ReactNode;
  mode: "store" | "admin" | "marketing";
}) {
  const [location] = useLocation();
  const { user, isLoading, isAuthenticated, logout, isLoggingOut } = useAuth();

  const nav = mode === "admin"
    ? [
        { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
        { href: "/admin/products", label: "Products", icon: Package },
        { href: "/admin/orders", label: "Orders", icon: ReceiptIndianRupee },
        { href: "/admin/discounts", label: "Discounts", icon: TicketPercent },
      ]
    : [
        { href: "/shop", label: "Shop", icon: ShoppingBag },
        { href: "/wishlist", label: "Wishlist", icon: BookHeart },
        { href: "/orders", label: "Orders", icon: ReceiptIndianRupee },
        { href: "/account", label: "Account", icon: UserRound },
      ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-28 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,hsl(var(--primary)/.16),transparent_62%)] blur-2xl" />
        <div className="absolute bottom-[-220px] right-[-200px] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_center,hsl(var(--accent)/.20),transparent_60%)] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.55] grain-overlay" />
      </div>

      <header className="sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mt-4 rounded-3xl glass-surface grain-overlay">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <Link
                  href={mode === "admin" ? "/admin" : "/"}
                  className="group flex items-center gap-3"
                  data-testid="nav-brand"
                >
                  <BrandMark />
                  <div className="leading-tight">
                    <div className="text-lg font-semibold tracking-tight">
                      Aurelle
                    </div>
                    <div className="text-xs text-muted-foreground">
                      boutique atelier
                    </div>
                  </div>
                </Link>

                <div className="hidden md:flex items-center gap-2 pl-3">
                  {mode === "marketing" ? (
                    <>
                      <div className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
                        Luxury minimal
                      </div>
                      <div className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
                        India • Worldwide
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <BadgePercent className="h-4 w-4 text-primary" />
                      <span className="text-xs text-muted-foreground">
                        Small-batch pieces • Limited drops
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {mode !== "marketing" && (
                  <Link
                    href="/cart"
                    className="group relative inline-flex items-center gap-2 rounded-2xl border border-border bg-card/70 px-3 py-2 text-sm shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md aurelle-focus"
                    data-testid="nav-cart"
                  >
                    <ShoppingCart className="h-4 w-4 text-foreground/80 transition-transform duration-200 group-hover:scale-110" />
                    <span className="hidden sm:inline">Cart</span>
                  </Link>
                )}

                {!isLoading && !isAuthenticated && (
                  <button
                    onClick={() => (window.location.href = "/api/login")}
                    className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(var(--primary)/.82))] px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/10 ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 aurelle-focus"
                    data-testid="nav-login"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Sign in</span>
                  </button>
                )}

                {!isLoading && isAuthenticated && (
                  <div className="flex items-center gap-2">
                    <div className="hidden sm:block text-right">
                      <div className="text-xs text-muted-foreground">Signed in</div>
                      <div className="max-w-[160px] truncate text-sm font-medium">
                        {user?.firstName || user?.email || "Aurelle Member"}
                      </div>
                    </div>

                    <button
                      onClick={() => logout()}
                      disabled={isLoggingOut}
                      className={cn(
                        "group inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card/70 px-3 py-2 text-sm shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 aurelle-focus",
                        isLoggingOut && "opacity-60 cursor-not-allowed"
                      )}
                      data-testid="nav-logout"
                    >
                      <LogOut className="h-4 w-4 text-foreground/80 transition-transform duration-200 group-hover:-rotate-6" />
                      <span className="hidden sm:inline">Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {mode !== "marketing" && (
              <div className="px-4 pb-3 sm:px-5">
                <div className="lux-divider mb-3" />
                <nav className="flex flex-wrap items-center gap-2">
                  {nav.map((item) => {
                    const active =
                      location === item.href ||
                      (item.href !== "/" && location.startsWith(item.href));
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "group inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-sm transition-all duration-200 aurelle-focus",
                          active
                            ? "bg-foreground text-background shadow-md shadow-black/10"
                            : "bg-card/60 text-foreground/85 hover:bg-card hover:-translate-y-0.5 hover:shadow-sm"
                        )}
                        data-testid={`nav-${item.label.toLowerCase()}`}
                      >
                        <Icon className={cn("h-4 w-4", active ? "text-background" : "text-primary")} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}

                  <div className="ml-auto hidden lg:flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1">
                      <ShoppingCart className="h-3.5 w-3.5 text-primary" />
                      Secure checkout (COD)
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1">
                      <BadgePercent className="h-3.5 w-3.5 text-primary" />
                      Limited inventory
                    </span>
                  </div>
                </nav>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="float-in">{children}</div>
      </main>

      <footer className="border-t border-border/70 bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3 md:items-start">
            <div>
              <div className="flex items-center gap-3">
                <BrandMark />
                <div>
                  <div className="text-base font-semibold">Aurelle</div>
                  <div className="text-xs text-muted-foreground">
                    Luxury boutique • curated drops
                  </div>
                </div>
              </div>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
                Designed with restraint and intention. Crafted silhouettes, rich
                fabrics, and the quiet confidence of timeless detail.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 text-sm">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-foreground/80">
                  Explore
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <Link href="/shop" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-shop">
                    Shop
                  </Link>
                  <Link href="/wishlist" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-wishlist">
                    Wishlist
                  </Link>
                  <Link href="/orders" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-orders">
                    Orders
                  </Link>
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-foreground/80">
                  Studio
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <Link href="/admin" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-admin">
                    Admin
                  </Link>
                  <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-home">
                    Home
                  </Link>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card/60 p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingBag className="h-4 w-4 text-primary" />
                Boutique experience
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Seamless browsing, modern checkout, and a refined admin suite
                for inventory, orders, and discounts.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-border bg-background/50 px-3 py-1 text-xs text-muted-foreground">
                  COD enabled
                </span>
                <span className="rounded-full border border-border bg-background/50 px-3 py-1 text-xs text-muted-foreground">
                  Prepaid coming soon
                </span>
                <span className="rounded-full border border-border bg-background/50 px-3 py-1 text-xs text-muted-foreground">
                  Small-batch drops
                </span>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <div>© {new Date().getFullYear()} Aurelle. All rights reserved.</div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2">
                <ShoppingCart className="h-3.5 w-3.5 text-primary" />
                Crafted on modern stack
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-2">
                <BookHeart className="h-3.5 w-3.5 text-primary" />
                Boutique aesthetic
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
