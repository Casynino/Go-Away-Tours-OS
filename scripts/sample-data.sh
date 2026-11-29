#!/usr/bin/env bash
# Adds or removes the practice records.   bash scripts/sample-data.sh add     bash scripts/sample-data.sh remove
set -euo pipefail
cd "$(dirname "$0")/.."
ACTION="${1:-}"
[[ "$ACTION" == add || "$ACTION" == remove ]] || { echo "Use: bash scripts/sample-data.sh add   (or remove)"; exit 1; }
read -rsp "Paste the online database address (hidden), or just press Enter for the database on this computer: " URL; echo
URL="${URL#psql }"; URL="${URL//\'/}"; URL="${URL//\"/}"; URL="${URL//[[:space:]]/}"
if [[ -z "$URL" ]]; then
  node --env-file=.env scripts/sample-data.mjs "$ACTION"
else
  [[ "$URL" =~ ^postgres(ql)?://[^@]+@[^/]+/.+ ]] || { echo "That is not a database address."; exit 1; }
  DATABASE_URL="${URL/-pooler./.}" node scripts/sample-data.mjs "$ACTION"
fi
