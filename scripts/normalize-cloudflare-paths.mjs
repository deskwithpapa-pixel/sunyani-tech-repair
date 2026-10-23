import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const targets = [
  {
    file: path.join(".output", "server", "wrangler.json"),
    paths: [
      ["main"],
      ["assets", "directory"],
      ["pages_build_output_dir"],
    ],
  },
  {
    file: path.join(".wrangler", "deploy", "config.json"),
    paths: [["configPath"]],
  },
];

const toPosix = (value) =>
  typeof value === "string" ? value.replaceAll("\\", "/") : value;

for (const { file, paths } of targets) {
  if (!existsSync(file)) continue;

  const raw = await readFile(file, "utf8");
  let config;
  try {
    config = JSON.parse(raw);
  } catch {
    console.warn(`[cloudflare] Skipped ${file}: not valid JSON`);
    continue;
  }

  let changed = false;
  for (const keys of paths) {
    const parent = keys.slice(0, -1).reduce((value, key) => value?.[key], config);
    const key = keys.at(-1);
    if (parent && key in parent) {
      const normalized = toPosix(parent[key]);
      if (normalized !== parent[key]) {
        parent[key] = normalized;
        changed = true;
      }
    }
  }

  if (changed) {
    await writeFile(file, `${JSON.stringify(config, null, 2)}\n`);
    console.log(`[cloudflare] Normalized paths in ${file}`);
  }
}

const sourceHeaders = path.join("public", "_headers");
const outputHeaders = path.join(".output", "public", "_headers");
if (existsSync(sourceHeaders) && existsSync(path.dirname(outputHeaders))) {
  const source = await readFile(sourceHeaders, "utf8");
  const generated = existsSync(outputHeaders) ? await readFile(outputHeaders, "utf8") : "";
  if (generated !== source) {
    await writeFile(outputHeaders, source);
    console.log(`[cloudflare] Applied ${sourceHeaders} to ${outputHeaders}`);
  }
}
