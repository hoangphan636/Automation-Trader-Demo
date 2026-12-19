export const ROUTES = {
  login: '/web/login',
  trade: '/web/trade',
  assets: '/web/assets',
} as const;

// A route followed by "/", a query, a hash or the end of the URL.
export function routeRegex(route: string): RegExp {
  return new RegExp(`${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/|\\?|#|$)`);
}
