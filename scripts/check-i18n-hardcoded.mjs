import { execSync } from "node:child_process";
import { resolve } from "node:path";

const repoRoot = resolve(new URL("..", import.meta.url).pathname);

// Best-effort scan for JSX text / attribute literals likely needing i18n.
// This intentionally favors low-noise findings over full coverage.
const patterns = [
  {
    name: "jsx_text",
    cmd: `rg -n --pcre2 ">\\s*[A-Za-z][^<{]*<" web/src --glob "*.tsx"`,
  },
  {
    name: "placeholder_literal",
    cmd: `rg -n --pcre2 "placeholder=\\\"[A-Za-z][^\\\"]*\\\"" web/src --glob "*.tsx"`,
  },
  {
    name: "title_literal",
    cmd: `rg -n --pcre2 "title=\\\"[A-Za-z][^\\\"]*\\\"" web/src --glob "*.tsx"`,
  },
];

const ignoreSubstrings = [
  "http://",
  "https://",
  "aria-",
  "className=",
  "data-testid",
  "type=\"",
  "rel=\"",
  "target=\"",
];

const findings = [];

for (const pattern of patterns) {
  try {
    const output = execSync(pattern.cmd, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    if (!output) continue;
    for (const line of output.split("\n")) {
      if (ignoreSubstrings.some((token) => line.includes(token))) continue;
      findings.push(line);
    }
  } catch {
    // rg returns non-zero when no matches; ignore.
  }
}

if (findings.length === 0) {
  console.log("i18n hardcoded check passed: no obvious hardcoded English findings.");
  process.exit(0);
}

console.log(
  `Potential hardcoded English findings (${findings.length}). Review and replace with t(...):`,
);
for (const finding of findings.slice(0, 300)) {
  console.log(`- ${finding}`);
}

if (findings.length > 300) {
  console.log(`...and ${findings.length - 300} more`);
}

process.exit(1);
