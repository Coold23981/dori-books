import vinext from "vinext";
import { defineConfig } from "vite";
import hostingConfig from "./.openai/hosting.json";
import { readExecutionProfile } from "./scripts/execution-profile.mjs";
import { configureToolEnvironment } from "./scripts/tool-environment.mjs";
import { sites } from "./scripts/vite/sites-vite-plugin";
import { connectorPreview } from "./scripts/vite/connector-preview-plugin.mjs";

const SITE_CREATOR_PLACEHOLDER_DATABASE_ID =
  "00000000-0000-4000-8000-000000000000";

const { d1, r2 } = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
const managedLinux = readExecutionProfile() === "managed-linux";

const bindingConfig = (command: string) => ({
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  ratelimits: [
    { name: "FORM_RATE_LIMIT", namespace_id: "7261041", simple: { limit: 10, period: 60 as const } },
    { name: "CHECKOUT_RATE_LIMIT", namespace_id: "7261042", simple: { limit: 20, period: 60 as const } },
    { name: "CALLBACK_RATE_LIMIT", namespace_id: "7261043", simple: { limit: 60, period: 60 as const } },
  ],
  d1_databases: (command === "serve" ? d1 : process.env.DORI_D1_DATABASE_ID ? "DB" : null)
    ? [
        {
          binding: "DB",
          database_name: process.env.DORI_D1_DATABASE_NAME || "dori-books",
          database_id: command === "serve" ? SITE_CREATOR_PLACEHOLDER_DATABASE_ID : process.env.DORI_D1_DATABASE_ID!,
        },
      ]
    : [],
  r2_buckets: (command === "serve" ? r2 : process.env.DORI_R2_BUCKET_NAME ? "BUCKET" : null)
    ? [
        {
          binding: "BUCKET",
          bucket_name: command === "serve" ? "site-creator-r2" : process.env.DORI_R2_BUCKET_NAME!,
        },
      ]
    : [],
});

export default defineConfig(async ({ command }) => {
  configureToolEnvironment(process.cwd());

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    server: {
      ...(managedLinux
        ? { host: "0.0.0.0", allowedHosts: ["terminal.local"] }
        : {}),
      ...(isCodexSeatbeltSandbox
        ? { watch: { useFsEvents: false, usePolling: true } }
        : {}),
    },
    plugins: [
      vinext(),
      sites({ mockAuth: !managedLinux }),
      connectorPreview(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
        config: {
          ...bindingConfig(command),
          ...(command === "serve"
            ? {
                services: [
                  {
                    binding: "CONNECTORS",
                    service: "sites-connector-preview",
                    entrypoint: "ConnectorPreview",
                  },
                ],
              }
            : {}),
        },
        ...(command === "serve"
          ? {
              auxiliaryWorkers: [
                {
                  config: {
                    name: "sites-connector-preview",
                    main: "./scripts/connector-preview/worker.mjs",
                    compatibility_date: "2026-05-15",
                  },
                },
              ],
            }
          : {}),
      }),
    ],
  };
});
