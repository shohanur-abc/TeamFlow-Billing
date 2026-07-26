#!/usr/bin/env bash
set -euo pipefail

SPEC_URL="$1"

pnpm exec tsx scripts/generate-openapi-examples.ts \
  "$SPEC_URL" \
  "./src/modules/examples.ts" \
  "./teamFlowBillingAPI.schemas.js"
# pnpm exec tsx scripts/unwrap-envelope-types.ts

{
  echo "/** Auto-generated module barrel. */"
  for path in ./src/modules/*.ts; do
    file="$(basename "$path")"
    if [ "$file" = "index.ts" ]; then
      continue
    fi
    printf '%s\n' "${file%.ts}"
  done | sort | while read -r module; do
    echo "export * from './${module}.js'"
  done
} > ./src/modules/index.ts

pnpm exec prettier --write "./src/modules/**/*.ts"

pnpm exec tsc --noEmit -p tsconfig.json
