#!/usr/bin/env bash
# Builds the Lambda functions. @napi-rs/canvas is a native module, so the linux/arm64 build is installed
# into the sticker function's artifact after `sam build` (esbuild leaves it external).
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/convert-questions.mjs
node scripts/sync-shared.mjs
(cd functions/api && npm ci)
sam build
VERSION=$(node -p "require('./functions/api/package.json').dependencies['@napi-rs/canvas']")
OUT=.aws-sam/build/StickerFunction
echo '{"name":"sticker-native","private":true}' > "$OUT/package.json"
(cd "$OUT" && npm install --no-save --os=linux --cpu=arm64 --libc=glibc "@napi-rs/canvas@$VERSION")
