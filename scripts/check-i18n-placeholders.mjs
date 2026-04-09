import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(new URL("..", import.meta.url).pathname);
const enPath = resolve(repoRoot, "web/src/locales/en/common.json");
const zhPath = resolve(repoRoot, "web/src/locales/zh/common.json");

const PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

const isPlainObject = (value) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const getByPath = (obj, path) =>
  path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);

const flattenLeafPaths = (obj, prefix = "") => {
  const paths = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) {
      paths.push(...flattenLeafPaths(value, path));
    } else {
      paths.push(path);
    }
  }
  return paths;
};

const extractPlaceholders = (text) => {
  if (typeof text !== "string") return [];
  const placeholders = new Set();
  for (const match of text.matchAll(PLACEHOLDER_REGEX)) {
    placeholders.add(match[1]);
  }
  return [...placeholders].sort();
};

const enJson = JSON.parse(readFileSync(enPath, "utf8"));
const zhJson = JSON.parse(readFileSync(zhPath, "utf8"));
const leafPaths = flattenLeafPaths(enJson);

const mismatches = [];

for (const path of leafPaths) {
  const enValue = getByPath(enJson, path);
  const zhValue = getByPath(zhJson, path);
  const enPlaceholders = extractPlaceholders(enValue);
  const zhPlaceholders = extractPlaceholders(zhValue);

  if (enPlaceholders.join(",") !== zhPlaceholders.join(",")) {
    mismatches.push({
      path,
      enPlaceholders,
      zhPlaceholders,
    });
  }
}

if (mismatches.length === 0) {
  console.log("i18n placeholder check passed: en and zh placeholders are aligned.");
  process.exit(0);
}

console.log(`Placeholder mismatches (${mismatches.length}):`);
for (const mismatch of mismatches) {
  console.log(`\n- ${mismatch.path}`);
  console.log(`  en: [${mismatch.enPlaceholders.join(", ")}]`);
  console.log(`  zh: [${mismatch.zhPlaceholders.join(", ")}]`);
}
process.exit(1);
