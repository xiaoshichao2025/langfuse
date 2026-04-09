import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(new URL("..", import.meta.url).pathname);
const enPath = resolve(repoRoot, "web/src/locales/en/common.json");
const zhPath = resolve(repoRoot, "web/src/locales/zh/common.json");

const isPlainObject = (value) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const flattenKeys = (obj, prefix = "") => {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) {
      keys.push(...flattenKeys(value, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
};

const enJson = JSON.parse(readFileSync(enPath, "utf8"));
const zhJson = JSON.parse(readFileSync(zhPath, "utf8"));

const enKeys = new Set(flattenKeys(enJson));
const zhKeys = new Set(flattenKeys(zhJson));

const missingInZh = [...enKeys].filter((key) => !zhKeys.has(key)).sort();
const extraInZh = [...zhKeys].filter((key) => !enKeys.has(key)).sort();

if (missingInZh.length === 0 && extraInZh.length === 0) {
  console.log("i18n check passed: en and zh keys are aligned.");
  process.exit(0);
}

if (missingInZh.length > 0) {
  console.log(`Missing in zh (${missingInZh.length}):`);
  for (const key of missingInZh) console.log(`  + ${key}`);
}

if (extraInZh.length > 0) {
  console.log(`Extra in zh (${extraInZh.length}):`);
  for (const key of extraInZh) console.log(`  - ${key}`);
}

process.exit(1);
