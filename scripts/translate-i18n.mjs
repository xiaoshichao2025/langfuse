import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(new URL("..", import.meta.url).pathname);
const enPath = resolve(repoRoot, "web/src/locales/en/common.json");
const zhPath = resolve(repoRoot, "web/src/locales/zh/common.json");

const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.I18N_TRANSLATE_MODEL || "gpt-4o-mini";
const dryRun = !process.argv.includes("--write");

if (!apiKey) {
  console.error("Missing OPENAI_API_KEY. Export it before running translation.");
  process.exit(1);
}

const isPlainObject = (value) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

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

const getByPath = (obj, path) =>
  path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);

const setByPath = (obj, path, value) => {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!isPlainObject(cur[p])) cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
};

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const preservePlaceholders = (sourceEn, translatedZh) => {
  const placeholderRegex = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
  const enPlaceholders = [...sourceEn.matchAll(placeholderRegex)].map((m) => m[0]);
  if (enPlaceholders.length === 0) return translatedZh;

  let result = translatedZh;
  for (const ph of enPlaceholders) {
    if (!result.includes(ph)) {
      // Attempt to recover placeholder variants like { {name} } etc.
      const loose = new RegExp(`\\{\\s*\\{\\s*${escapeRegExp(ph.replace(/[{}]/g, "").trim())}\\s*\\}\\s*\\}`, "g");
      if (loose.test(result)) {
        result = result.replace(loose, ph);
      } else {
        // Append placeholder to avoid data-loss
        result = `${result} ${ph}`;
      }
    }
  }
  return result;
};

const translateText = async (text) => {
  const systemPrompt =
    "You are a localization assistant. Translate user-provided UI text from English to Simplified Chinese. Keep placeholders like {{name}} unchanged. Return only translated text.";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI translation failed: ${res.status} ${err}`);
  }

  const json = await res.json();
  const content = json?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Empty translation response.");
  return content;
};

const enJson = JSON.parse(readFileSync(enPath, "utf8"));
const zhJson = JSON.parse(readFileSync(zhPath, "utf8"));
const paths = flattenLeafPaths(enJson);

// Only translate keys where zh is missing or zh equals en (placeholder from sync)
const candidates = paths.filter((path) => {
  const enVal = getByPath(enJson, path);
  const zhVal = getByPath(zhJson, path);
  if (typeof enVal !== "string") return false;
  if (typeof zhVal !== "string") return false;
  return zhVal.trim() === "" || zhVal === enVal;
});

if (candidates.length === 0) {
  console.log("No translation candidates found.");
  process.exit(0);
}

console.log(`Found ${candidates.length} translation candidates.`);

let translated = 0;
for (const path of candidates) {
  const enVal = getByPath(enJson, path);
  try {
    const zhRaw = await translateText(enVal);
    const zhSafe = preservePlaceholders(enVal, zhRaw);
    setByPath(zhJson, path, zhSafe);
    translated += 1;
    console.log(`✓ ${path}`);
  } catch (error) {
    console.error(`✗ ${path}: ${error.message}`);
  }
}

if (!dryRun) {
  writeFileSync(zhPath, `${JSON.stringify(zhJson, null, 2)}\n`, "utf8");
  console.log(`\nWritten zh locale. Translated ${translated}/${candidates.length}.`);
} else {
  console.log(
    `\nDry run complete. Would translate ${translated}/${candidates.length}. Re-run with --write to persist.`,
  );
}
