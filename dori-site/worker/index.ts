import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url = new URL(request.url);
    const path = url.pathname;
    if ((request.method === "POST" && path === "/api/checkout" && env.CHECKOUT_ENABLED === "true") ||
        (request.method === "POST" && path === "/api/contact" && env.CONTACT_ENABLED === "true") ||
        (request.method === "POST" && path === "/api/newsletter" && env.NEWSLETTER_ENABLED === "true") ||
        (request.method === "GET" && path === "/api/paystack/callback")) {
      const limiter = path === "/api/checkout" ? env.CHECKOUT_RATE_LIMIT :
        path === "/api/paystack/callback" ? env.CALLBACK_RATE_LIMIT : env.FORM_RATE_LIMIT;
      if (!limiter) return secureResponse(Response.json({ message: "Service unavailable." }, { status: 503 }), url);
      try {
        const client = request.headers.get("cf-connecting-ip") ?? "unknown";
        const { success } = await limiter.limit({ key: `${path}:${client}` });
        if (!success) return secureResponse(Response.json({ message: "Too many requests. Please try later." }, { status: 429, headers: { "Retry-After": "60" } }), url);
      } catch {
        return secureResponse(Response.json({ message: "Service unavailable." }, { status: 503 }), url);
      }
    }
    // Public Workers do not have the trusted Sites identity proxy. A visitor
    // can send these headers directly, so discard them before route handling.
    if (!import.meta.env.DEV) {
      const headers = new Headers(request.headers);
      for (const name of headers.keys()) {
        if (name.startsWith("oai-authenticated-user-")) headers.delete(name);
      }
      request = new Request(request, { headers });
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    return secureResponse(response, url);
  },
};

function secureResponse(response: Response, url: URL): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (url.protocol === "https:") headers.set("Strict-Transport-Security", "max-age=31536000");
  if (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/images/")) {
    headers.set("Cache-Control", "no-store");
  }
  if (headers.get("Content-Type")?.includes("text/html")) {
    headers.set("X-Frame-Options", "DENY");
    headers.set("Content-Security-Policy-Report-Only", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data:; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default worker;
