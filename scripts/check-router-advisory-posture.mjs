import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
// https://github.com/remix-run/react-router/security/advisories/GHSA-2rq8-3rm6-2w8f
const MIN_PATCHED_RELEASE = "7.18.5";
const RSC_API_PATTERN = /\b(?:unstable_RSCStaticRouter|unstable_matchRSCServerRequest|unstable_getRSCStream|RSCRouteConfigEntry|createCallServer|decodeReply|decodeAction)\b/;

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(target);
    return /\.(?:js|jsx|ts|tsx)$/.test(entry.name) ? [target] : [];
  }));
  return nested.flat();
}

const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
const lock = JSON.parse(await readFile(path.join(ROOT, "package-lock.json"), "utf8"));
const main = await readFile(path.join(ROOT, "src", "main.jsx"), "utf8");
const failures = [];
const pin = pkg.dependencies?.["react-router-dom"];
const version = /^7\.(\d+)\.(\d+)$/.exec(pin ?? "");
const [, minMinor, minPatch] = MIN_PATCHED_RELEASE.split(".").map(Number);

if (!version || Number(version[1]) < minMinor || (Number(version[1]) === minMinor && Number(version[2]) < minPatch)) {
  failures.push("package.json must exactly pin a React Router 7 release at or above " + MIN_PATCHED_RELEASE);
}
for (const name of ["react-router-dom", "react-router"]) {
  if (lock.packages?.[`node_modules/${name}`]?.version !== pin) {
    failures.push(`package-lock.json must resolve ${name} to the pinned React Router release ${pin}`);
  }
}
if (!main.includes('import { BrowserRouter } from "react-router-dom"') || !main.includes("<BrowserRouter")) {
  failures.push("src/main.jsx must retain the client-only BrowserRouter entrypoint");
}

for (const file of await sourceFiles(path.join(ROOT, "src"))) {
  const source = await readFile(file, "utf8");
  const match = source.match(RSC_API_PATTERN);
  if (match) failures.push(path.relative(ROOT, file) + " imports or calls RSC API " + match[0]);
}

if (failures.length) {
  console.error("React Router advisory posture failed:");
  failures.forEach((failure) => console.error("- " + failure));
  process.exit(1);
}

console.log("React Router advisory posture: PASS");
console.log(`- react-router-dom and react-router pinned to ${pin}`);
console.log("- static BrowserRouter entrypoint confirmed");
console.log("- no React Server Components router APIs found in src/");
