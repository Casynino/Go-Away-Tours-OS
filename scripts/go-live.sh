#!/usr/bin/env bash
# Sets up the online database for Go Away. You type the secrets yourself; nothing is written to a file.
# Safe to run again: it only adds what is missing and never deletes anything.
#   bash scripts/go-live.sh
set -euo pipefail
cd "$(dirname "$0")/.."

stop() { echo; echo "$1 Nothing more was changed."; exit 1; }

echo "Go Away: set up the online database"
echo
read -rsp "1) Paste the database address from Neon, then press Enter (it stays hidden): " URL; echo
# Neon's copy button can add "psql" and quotes around the address.
URL="${URL#psql }"; URL="${URL//\'/}"; URL="${URL//\"/}"; URL="${URL//[[:space:]]/}"
[[ "$URL" =~ ^postgres(ql)?://[^@]+@[^/]+/.+ ]] || stop "That is not a database address."
HOST="${URL#*@}"; HOST="${HOST%%/*}"
if [[ "$HOST" == localhost* || "$HOST" == 127.* ]] && [[ "${ALLOW_LOCAL:-}" != 1 ]]; then stop "That is the database on this computer, not the online one."; fi

# Tables are changed over a direct connection; the website uses Neon's pooled one.
DIRECT="${URL/-pooler./.}"
POOLED="$URL"
if [[ "$HOST" == *.neon.tech* && "$HOST" != *-pooler.* ]]; then
  FIRST="${HOST%%.*}"
  POOLED="${URL/@$FIRST./@$FIRST-pooler.}"
fi
echo "   Database server: ${HOST/-pooler./.}"
# A wrong answer asks again instead of ending the setup.
while true; do
  read -rp "   Set up this database? Type yes (or no to stop): " OK
  [[ "$OK" == yes || "$OK" == y ]] && break
  [[ "$OK" == no || "$OK" == n ]] && stop "Stopped."
  echo "   Type only the word yes."
done

echo
echo "Your first staff account (Super Admin):"
while true; do
  read -rp "2) Email you will log in with: " ADMIN_EMAIL
  [[ "$ADMIN_EMAIL" == *@*.* ]] && break
  echo "   That email does not look right. Try again."
done
read -rp "3) Your name: " ADMIN_NAME
while true; do
  read -rsp "4) Choose a password, 10 characters or more (it stays hidden): " PASS; echo
  if [[ ${#PASS} -lt 10 ]]; then echo "   Too short. Use 10 characters or more."; continue; fi
  read -rsp "   Type the same password again: " AGAIN; echo
  [[ "$PASS" == "$AGAIN" ]] && break
  echo "   The two did not match. Try again."
done
echo
read -rp "5) Show the starter trips and pages on the website now? Type yes, or no to keep them as drafts: " PUBLISH
[[ "$PUBLISH" == yes ]] && PUBLISH=1 || PUBLISH=0

echo; echo "Creating the tables..."
DATABASE_URL="$DIRECT" npx prisma migrate deploy
echo; echo "Creating your account and the company contacts..."
DATABASE_URL="$DIRECT" SEED_ADMIN_EMAIL="$ADMIN_EMAIL" SEED_ADMIN_NAME="$ADMIN_NAME" SEED_ADMIN_PASSWORD="$PASS" npx prisma db seed
# Only into an empty database, so a second run can never write over what staff have edited since.
TRIPS="$(DATABASE_URL="$DIRECT" node -e "const { PrismaClient } = require('@prisma/client'); const db = new PrismaClient(); db.tourPackage.count().then((n) => { process.stdout.write(String(n)); return db.\$disconnect(); })")"
if [[ "$TRIPS" == 0 ]]; then
  echo; echo "Adding the starter trips and pages..."
  DATABASE_URL="$DIRECT" SEED_PUBLISH_CATALOG="$PUBLISH" SEED_CHECK_ONLY=0 npx tsx prisma/seed-catalog.ts
else
  echo; echo "The database already has trips, so they were left as they are."
fi

echo
echo "Practice records (made-up customers, bookings and payments, all marked Demo) help your team learn."
read -rp "6) Add them now? You can remove them later. Type yes or no: " SAMPLE
if [[ "$SAMPLE" == yes ]]; then
  DATABASE_URL="$DIRECT" node scripts/sample-data.mjs add
  echo "Remove them before real customers arrive:  bash scripts/sample-data.sh remove"
fi

SECRET="$(openssl rand -base64 48 | tr -d '\n')"
echo
echo "The database is ready."
if [[ "${NO_CLIPBOARD:-}" != 1 ]] && command -v pbcopy >/dev/null; then
  printf 'DATABASE_URL=%s\nSESSION_SECRET=%s\n' "$POOLED" "$SECRET" | pbcopy
  echo "The two settings for Vercel are now copied. Paste them into 'Environment Variables' in Vercel."
else
  echo "Add DATABASE_URL (the pooled address) and SESSION_SECRET (a long random text) in Vercel."
fi
unset URL DIRECT POOLED PASS AGAIN SECRET
