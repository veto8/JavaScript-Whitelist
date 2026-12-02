#!/bin/sh
# id: 4
# group: DEV
# desc: Run web-ext (auto-reload)

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT" || exit 1

if ! command -v web-ext >/dev/null 2>&1; then
  printf "FAIL web-ext not found; run: npm install --global web-ext\n"
  exit 1
fi

printf "Starting web-ext run --source-dir . (Ctrl+C to stop)\n"
exec web-ext run --source-dir . --start-url https://javascript-whitelist.myridia.com/test.html
