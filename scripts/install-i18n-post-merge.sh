#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
hook_path="$repo_root/.git/hooks/post-merge"

cat > "$hook_path" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

if command -v pnpm >/dev/null 2>&1; then
  pnpm run -s i18n:sync || true
fi
EOF

chmod +x "$hook_path"
echo "Installed post-merge hook at: $hook_path"
