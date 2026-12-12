#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const urlIndex = args.indexOf("--url");
const configuredUrl = urlIndex >= 0 ? args[urlIndex + 1] : JSON.parse(fs.readFileSync(path.join(root, "context", "PROJECT_STATUS.json"), "utf8")).liveUrl;
if (!configuredUrl) {
  console.error("usage: node scripts/check-live-web-contract.mjs --url https://example.com");
  process.exit(2);
}
const origin = new URL(configuredUrl).origin;
const requiredHeaders = [
  ["content-security-policy", "CSP"],
  ["strict-transport-security", "HSTS"],
  ["x-content-type-options", "X-Content-Type-Options"],
  ["referrer-policy", "Referrer-Policy"],
  ["x-frame-options", "X-Frame-Options"],
  ["permissions-policy", "Permissions-Policy"],
];
const requiredFiles = ["/_health", "/.well-known/security.txt", "/favicon.ico", "/robots.txt", "/sitemap.xml", "/agents.json", "/.well-known/llms.txt"];
const requiredRoutes = ["/dashboard", "/arb-scanner", "/pricing", "/tools", "/tools/profit-boost", "/tools/bonus-bet", "/workspace", "/account", "/learn", "/help", "/methodology"];
const rootResponse = await fetch(origin, { redirect: "follow" });
const headers = requiredHeaders.map(([name, label]) => ({ name: label, present: Boolean(rootResponse.headers.get(name)) }));
const files = [];
for (const pathname of requiredFiles) {
  try {
    const response = await fetch(new URL(pathname, origin), { redirect: "follow" });
    files.push({ path: pathname, ok: response.ok, status: response.status });
  } catch (error) {
    files.push({ path: pathname, ok: false, status: null, error: error.message });
  }
}
const routes = [];
for (const pathname of requiredRoutes) {
  try {
    const response = await fetch(new URL(pathname, origin), { redirect: "manual" });
    const appShellRequired = pathname.startsWith("/tools") || ["/workspace", "/account", "/learn", "/help", "/methodology"].includes(pathname);
    const hasAppShell = !appShellRequired || (await response.text()).includes('id="root"');
    routes.push({ path: pathname, ok: response.status === 200 && hasAppShell, status: response.status, hasAppShell });
  } catch (error) {
    routes.push({ path: pathname, ok: false, status: null, error: error.message });
  }
}
const widgetPath = "/widgets/?tool=profit-boost";
try {
  const response = await fetch(new URL(widgetPath, origin), { redirect: "manual" });
  const policy = response.headers.get("content-security-policy") ?? "";
  const isolated = !response.headers.has("x-frame-options")
    && /\bframe-ancestors https:/.test(policy)
    && !/\bframe-ancestors\s+'none'/.test(policy)
    && /\bdefault-src\s+'none'/.test(policy)
    && response.headers.get("referrer-policy") === "no-referrer"
    && (await response.text()).includes("PromoGrind calculator widget");
  routes.push({ path: widgetPath, ok: response.status === 200 && isolated, status: response.status, isolated });
} catch (error) {
  routes.push({ path: widgetPath, ok: false, status: null, error: error.message });
}
for (const pathname of ['/account', '/widgets/unknown']) {
  try {
    const response = await fetch(new URL(pathname, origin), { redirect: 'manual' });
    const policy = response.headers.get('content-security-policy') ?? '';
    const protectedFromFraming = /\bframe-ancestors\s+'none'/.test(policy)
      && response.headers.get('x-frame-options') === 'DENY';
    routes.push({ path: pathname, ok: protectedFromFraming, status: response.status, protectedFromFraming });
  } catch (error) {
    routes.push({ path: pathname, ok: false, status: null, error: error.message });
  }
}
const missingHeaders = headers.filter((item) => !item.present).map((item) => item.name);
const missingFiles = files.filter((item) => !item.ok).map((item) => item.path);
const failingRoutes = routes.filter((item) => !item.ok).map((item) => item.path);
const result = {
  ok: rootResponse.ok && missingHeaders.length === 0 && missingFiles.length === 0 && failingRoutes.length === 0,
  origin,
  rootStatus: rootResponse.status,
  headers,
  files,
  routes,
  externalBlockers: [
    ...(missingHeaders.length ? [{ type: "edge-header-delivery", missing: missingHeaders, owner: "hosting-edge" }] : []),
    ...(missingFiles.length ? [{ type: "deployed-standard-files", missing: missingFiles, owner: "site-deploy" }] : []),
    ...(failingRoutes.length ? [{ type: "spa-route-status", failing: failingRoutes, owner: "site-deploy" }] : []),
  ],
};
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
