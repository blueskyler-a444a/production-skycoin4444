export const DEVELOPER_API_RATE_LIMIT_PER_MINUTE = 60;

export const DEVELOPER_OPENAPI = {
  openapi: "3.0.3",
  info: {
    title: "SKYCOIN4444 Developer API",
    version: "1.0.0",
    description: "Read-only public endpoints. Authenticate with a developer API key. TRUMP and DOGE tickers, when present, are independent external assets.",
  },
  servers: [{ url: "/api/v1" }],
  paths: {
    "/products": { get: { summary: "List public shop products", security: [{ ApiKeyAuth: [] }] } },
    "/tickers": { get: { summary: "Public market-data tickers. Failed fetches return n/a, never invented prices.", security: [{ ApiKeyAuth: [] }] } },
    "/charity": { get: { summary: "Charity campaign totals from stored records", security: [{ ApiKeyAuth: [] }] } },
    "/posts": { get: { summary: "Public feed posts", security: [{ ApiKeyAuth: [] }] } },
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: { type: "apiKey", in: "header", name: "X-Api-Key" },
    },
  },
} as const;
