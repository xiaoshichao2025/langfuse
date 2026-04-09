import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { resolve, relative } from "node:path";

const repoRoot = resolve(new URL("..", import.meta.url).pathname);
const srcRoot = resolve(repoRoot, "web/src");
const enLocalePath = resolve(repoRoot, "web/src/locales/en/common.json");
const writeMode = process.argv.includes("--write");

const isTextWorthReplacing = (text) => {
  if (!text) return false;
  const t = text.trim();
  if (!t) return false;
  if (t.length < 2) return false;
  if (!/[A-Za-z]/.test(t)) return false;
  if (/^(https?:|\/)/.test(t)) return false;
  if (/^\{\{.*\}\}$/.test(t)) return false;
  return true;
};

const sanitizeKeyPart = (input) =>
  input
    .toLowerCase()
    .replace(/&quot;/g, " quote ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "text";

const walkFiles = (dir) => {
  const result = [];
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (["node_modules", ".next", "dist", "generated"].includes(entry))
        continue;
      result.push(...walkFiles(full));
    } else if (full.endsWith(".tsx")) {
      result.push(full);
    }
  }
  return result;
};

const ensureNestedKey = (obj, path, value) => {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (typeof cur[p] !== "object" || cur[p] === null || Array.isArray(cur[p])) {
      cur[p] = {};
    }
    cur = cur[p];
  }
  const leaf = parts[parts.length - 1];
  if (cur[leaf] === undefined) {
    cur[leaf] = value;
  }
};

const englishJson = JSON.parse(readFileSync(enLocalePath, "utf8"));

let totalFilesChanged = 0;
let totalReplacements = 0;
let totalKeysAdded = 0;

const files = walkFiles(srcRoot);

for (const file of files) {
  const original = readFileSync(file, "utf8");
  if (!original.includes('useTranslation("common")')) continue;
  if (!original.includes("const { t } = useTranslation")) continue;

  const rel = relative(srcRoot, file).replace(/\\/g, "/");
  const fileKeyPrefix = `auto.${sanitizeKeyPart(rel.replace(/\.tsx$/, ""))}`;

  let content = original;
  let fileReplacementCount = 0;

  const makeKey = (rawText) => `${fileKeyPrefix}.${sanitizeKeyPart(rawText)}`;

  // 1) <Header title="..." />
  content = content.replace(
    /<Header([^>]*?)\btitle="([^"]+)"([^>]*)\/>/g,
    (m, left, title, right) => {
      if (!isTextWorthReplacing(title)) return m;
      const key = makeKey(title);
      ensureNestedKey(englishJson, key, title);
      totalKeysAdded += 1;
      fileReplacementCount += 1;
      return `<Header${left}title={t("${key}")}${right}/>`;
    },
  );

  // 2) placeholder="..."
  content = content.replace(
    /\bplaceholder="([^"]+)"/g,
    (m, text) => {
      if (!isTextWorthReplacing(text)) return m;
      const key = makeKey(`placeholder_${text}`);
      ensureNestedKey(englishJson, key, text);
      totalKeysAdded += 1;
      fileReplacementCount += 1;
      return `placeholder={t("${key}")}`;
    },
  );

  // 3) <Button ...>Text</Button> (single plain text child)
  content = content.replace(
    /<Button([^>]*)>\s*([A-Za-z][^<{]{1,80})\s*<\/Button>/g,
    (m, attrs, text) => {
      const clean = text.trim();
      if (!isTextWorthReplacing(clean)) return m;
      const key = makeKey(clean);
      ensureNestedKey(englishJson, key, clean);
      totalKeysAdded += 1;
      fileReplacementCount += 1;
      return `<Button${attrs}>{t("${key}")}</Button>`;
    },
  );

  if (fileReplacementCount > 0) {
    totalFilesChanged += 1;
    totalReplacements += fileReplacementCount;
    if (writeMode) {
      writeFileSync(file, content, "utf8");
    }
  }
}

if (writeMode) {
  writeFileSync(enLocalePath, `${JSON.stringify(englishJson, null, 2)}\n`, "utf8");
}

console.log(
  JSON.stringify(
    {
      mode: writeMode ? "write" : "dry-run",
      filesChanged: totalFilesChanged,
      replacements: totalReplacements,
      keysAddedToEn: totalKeysAdded,
      note: writeMode
        ? "Run `pnpm run i18n:sync` after this command."
        : "Re-run with --write to apply changes.",
    },
    null,
    2,
  ),
);
