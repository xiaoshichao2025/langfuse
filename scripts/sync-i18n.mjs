import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(new URL("..", import.meta.url).pathname);
const localesRoot = resolve(repoRoot, "web/src/locales");
const baseLocale = "en";
const fileName = "common.json";
const prune = process.argv.includes("--prune");

const isPlainObject = (value) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

const syncLocaleObject = ({
  baseObject,
  targetObject,
  keyPath = "",
  pruneMissing = false,
  addedKeys,
  removedKeys,
}) => {
  const result = isPlainObject(targetObject) ? { ...targetObject } : {};

  for (const [key, baseValue] of Object.entries(baseObject)) {
    const nextPath = keyPath ? `${keyPath}.${key}` : key;
    const targetValue = result[key];

    if (isPlainObject(baseValue)) {
      result[key] = syncLocaleObject({
        baseObject: baseValue,
        targetObject: targetValue,
        keyPath: nextPath,
        pruneMissing,
        addedKeys,
        removedKeys,
      });
      continue;
    }

    if (targetValue === undefined) {
      result[key] = baseValue;
      addedKeys.push(nextPath);
    }
  }

  if (pruneMissing) {
    for (const key of Object.keys(result)) {
      if (!(key in baseObject)) {
        const removedPath = keyPath ? `${keyPath}.${key}` : key;
        delete result[key];
        removedKeys.push(removedPath);
      }
    }
  }

  return result;
};

const localeDirs = readdirSync(localesRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

if (!localeDirs.includes(baseLocale)) {
  throw new Error(`Base locale '${baseLocale}' not found under ${localesRoot}`);
}

const baseFilePath = resolve(localesRoot, baseLocale, fileName);
const baseJson = readJson(baseFilePath);

for (const locale of localeDirs) {
  if (locale === baseLocale) continue;

  const targetFilePath = resolve(localesRoot, locale, fileName);
  const targetJson = readJson(targetFilePath);
  const addedKeys = [];
  const removedKeys = [];

  const synced = syncLocaleObject({
    baseObject: baseJson,
    targetObject: targetJson,
    pruneMissing: prune,
    addedKeys,
    removedKeys,
  });

  writeFileSync(targetFilePath, `${JSON.stringify(synced, null, 2)}\n`, "utf8");

  if (addedKeys.length > 0) {
    console.log(`\n[${locale}] Added ${addedKeys.length} missing keys`);
  }
  if (removedKeys.length > 0) {
    console.log(`\n[${locale}] Removed ${removedKeys.length} stale keys`);
  }
  if (addedKeys.length === 0 && removedKeys.length === 0) {
    console.log(`\n[${locale}] No changes`);
  }
}

console.log(
  `\nDone. Synced locales from '${baseLocale}/${fileName}'${prune ? " with prune" : ""}.`,
);
