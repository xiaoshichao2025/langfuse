#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: ./scripts/switch-env.sh <local-dev|docker>"
  exit 1
fi

MODE="$1"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BASE_ENV="${ROOT_DIR}/.env.dev.example"
TARGET_ENV="${ROOT_DIR}/.env"
OVERLAY_ENV="${ROOT_DIR}/.env.${MODE}"

if [[ ! -f "${BASE_ENV}" ]]; then
  echo "Missing base env file: ${BASE_ENV}"
  exit 1
fi

if [[ ! -f "${OVERLAY_ENV}" ]]; then
  echo "Unknown mode '${MODE}'. Expected one of: local-dev, docker"
  exit 1
fi

cp "${BASE_ENV}" "${TARGET_ENV}"
cat "${OVERLAY_ENV}" >> "${TARGET_ENV}"

echo "Switched .env to '${MODE}' mode."
echo "Generated ${TARGET_ENV} from ${BASE_ENV} + ${OVERLAY_ENV}"
