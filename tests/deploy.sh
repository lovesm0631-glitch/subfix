#!/bin/bash
# Deploy SubFix to Vercel (project subfix-kr, team kneb3) with the Gumroad license product wired in.
#
#   VERCEL_TOKEN=... bash tests/deploy.sh
#
# The token needs the kneb3 scope. Create it at vercel.com/account/settings/tokens
# (1 day is enough) and delete it afterwards. PRO_TEST_KEY is never set here.
#
# Secrets are preserved across deploys:
#   - GUMROAD_PRODUCT_ID comes from the flag/env when given, otherwise from production.
#   - PRO_COOKIE_SECRET is generated only when production has none. It signs the sf_pro cookie,
#     so overwriting it would silently log every activated buyer out.
#
#   DRY_RUN=1     print the env plan and stop before push/deploy (no build)
#   SKIP_BUILD=1  deploy the existing dist/ without rebuilding
set -euo pipefail
export PATH="$PATH:/workspace/work/node/node-v22.14.0-linux-x64/bin"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DRY_RUN="${DRY_RUN:-0}"
SKIP_BUILD="${SKIP_BUILD:-0}"
PROJECT="${PROJECT:-subfix-kr}"
SCOPE="${SCOPE:-kneb3}"

log() { printf '%s\n' "$*" >&2; }

: "${VERCEL_TOKEN:?VERCEL_TOKEN is required}"

new_secret() {
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex 32
  else
    node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"
  fi
}

if [ "$DRY_RUN" != "1" ] && [ "$SKIP_BUILD" != "1" ]; then
  npm run build
fi

cd dist
rm -rf .vercel
rm -f .env.local .env.production.local
vercel link --yes --project "$PROJECT" --scope "$SCOPE" --token "$VERCEL_TOKEN" >/dev/null

ENV_FILE="$(mktemp)"
trap 'rm -f "$ENV_FILE"' EXIT
if ! vercel env pull "$ENV_FILE" --environment=production --yes --token "$VERCEL_TOKEN" >/dev/null 2>&1; then
  : > "$ENV_FILE"
fi

existing_env() { # $1 = variable name
  grep -m1 "^$1=" "$ENV_FILE" 2>/dev/null | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' || true
}

EXISTING_PRODUCT_ID="$(existing_env GUMROAD_PRODUCT_ID)"
EXISTING_SECRET="$(existing_env PRO_COOKIE_SECRET)"

# --- product id: explicit value wins, else keep what production has, else the live product ---
REQUESTED_PRODUCT_ID="${GUMROAD_PRODUCT_ID:-}"
PRODUCT_ACTION="kept"
if [ -n "$REQUESTED_PRODUCT_ID" ]; then
  GUMROAD_PRODUCT_ID="$REQUESTED_PRODUCT_ID"
  if [ "$GUMROAD_PRODUCT_ID" != "$EXISTING_PRODUCT_ID" ]; then PRODUCT_ACTION="set"; fi
else
  GUMROAD_PRODUCT_ID="$EXISTING_PRODUCT_ID"
fi
if [ -z "$GUMROAD_PRODUCT_ID" ]; then
  # Gumroad: SubFix Pro — Lifetime, https://hongsam0.gumroad.com/l/subfix-pro
  GUMROAD_PRODUCT_ID="0u_uQB91sZnytU4GAu2gOA=="
  PRODUCT_ACTION="set"
fi

# --- cookie signing secret: never regenerate over an existing one ---
SECRET_ACTION="kept"
PRO_COOKIE_SECRET="${PRO_COOKIE_SECRET:-}"
if [ -z "$PRO_COOKIE_SECRET" ]; then
  PRO_COOKIE_SECRET="$EXISTING_SECRET"
fi
if [ -z "$PRO_COOKIE_SECRET" ]; then
  PRO_COOKIE_SECRET="$(new_secret)"
  SECRET_ACTION="created"
fi

push_env() { # $1 = name, $2 = value
  printf '%s' "$2" | vercel env add "$1" production --token "$VERCEL_TOKEN" --force >/dev/null
  log "  pushed $1"
}

log "env plan for $PROJECT ($SCOPE):"
log "  GUMROAD_PRODUCT_ID  $PRODUCT_ACTION"
log "  PRO_COOKIE_SECRET   $SECRET_ACTION"

if [ "$DRY_RUN" = "1" ]; then
  log "DRY_RUN: stopping before push and deploy."
  exit 0
fi

if [ "$PRODUCT_ACTION" = "set" ]; then push_env GUMROAD_PRODUCT_ID "$GUMROAD_PRODUCT_ID"; fi
if [ "$SECRET_ACTION" = "created" ]; then push_env PRO_COOKIE_SECRET "$PRO_COOKIE_SECRET"; fi

vercel deploy --prod --yes --token "$VERCEL_TOKEN"
