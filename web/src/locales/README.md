# i18n Maintenance Guide

This repository uses semantic i18n keys (for example `organizationSetup.step1`)
instead of English-as-key.

## Daily workflow after pulling upstream

1. Sync locale files:
   - `pnpm run i18n:sync`
2. Validate locale integrity:
   - `pnpm run i18n:check:all`
3. If needed, detect newly introduced hardcoded English:
   - `pnpm run i18n:check:hardcoded`
4. Optional semi-automatic source migration for common patterns:
   - Preview only: `pnpm run i18n:auto`
   - Apply changes: `pnpm run i18n:auto:write`
   - Then run: `pnpm run i18n:sync && pnpm run i18n:check:all`
5. Optional machine translation for newly synced placeholder entries:
   - Dry-run: `pnpm run i18n:translate`
   - Apply: `pnpm run i18n:translate:write`
   - Requires: `OPENAI_API_KEY` in environment

## Key rules

- Do not add user-facing English literals directly in JSX where avoidable.
- Add new keys in `web/src/locales/en/common.json` first.
- Keep `web/src/locales/zh/common.json` aligned via `i18n:sync`.
- Keep interpolation placeholders identical across locales, e.g. `{{name}}`.

## Terminology baseline (zh)

- Organization: `组织`
- Project: `项目`
- Prompt: `提示词`
- Trace: `追踪`
- Session: `会话`
- Settings: `设置`
- API Key: `API 密钥`

## Navigation key strategy

Current navigation labels support centralized translation mapping. For long-term
maintainability, prefer adding structured keys (`titleKey`) in route metadata
for new navigation entries instead of introducing new raw English titles.
