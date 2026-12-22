#!/usr/bin/env bash
# Builds the app for selin-tuerkoglu.com/vocab/ and copies it into the website repo.
# Usage: npm run site   (then commit + push in the website repo)
set -euo pipefail
SITE="${SITE_REPO:-$HOME/PycharmProjects/Sisistern123.github.io}"
cd "$(dirname "$0")/.."
BASE_PATH=/vocab/ npm run build
rm -rf "$SITE/vocab"
cp -R dist "$SITE/vocab"
echo "Copied build to $SITE/vocab — review, commit and push there to publish."
