## Packages
react-helmet-async | Per-page meta titles/descriptions for marketing + SEO polish

## Notes
Auth is Replit OIDC; use /api/login and /api/logout (no custom login UI).
Handle 401 by redirecting to /api/login (use isUnauthorizedError + redirectToLogin).
Cart state is client-side, but totals must always come from POST /api/cart/quote.
Prepaid checkout is UI-only ("coming soon"); COD places order via POST /api/checkout.
All API URLs must come from @shared/routes `api` object; use buildUrl for params.
