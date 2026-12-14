#!/usr/bin/env bash
# Usage: update.sh [tag]   (default: elephant-api's latest tag)
set -euo pipefail
cd "$(dirname "$0")/.."

src_repo=${ELEPHANT_API_REPO:-https://github.com/ttab/elephant-api.git}
tag=${1:-}

# ErrorMeta is the Connect error detail elephant services attach to a rejection, and it lives
# in elephantine, which elephant-api's go.mod does not require. This is the version the collab
# service pins; a client decoding a stale ErrorMeta reads no metadata, silently.
elephantine_version=v0.30.3

checkout=$(mktemp -d -t ele-api-XXXXXX)
staged=$(mktemp -d "$PWD/.codegen.XXXXXX")
trap 'rm -rf "$checkout" "$staged"' EXIT

if [ -z "$tag" ]; then
  git clone --quiet "$src_repo" "$checkout"
  tag=$(git -C "$checkout" describe --tags --abbrev=0)
  git -C "$checkout" checkout --quiet "$tag"
else
  git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$tag" "$src_repo" \
    "$checkout"
fi

# protoTag names the tag the committed code was generated from; the version is the release's.
if [ "$(node -p "require('./package.json').protoTag")" = "$tag" ]; then
  echo "Already generated from $tag, no code generation is necessary"
  exit 0
fi

# Every proto in the tag, flat services and the versioned elephant/ layout alike.
(cd "$checkout" && find . -name '*.proto' -not -path './.git/*' -printf '%P\n') |
  LC_ALL=C sort |
  while read -r proto; do
    install -D -m 644 "$checkout/$proto" "$staged/proto/$proto"
  done
if [ ! -d "$staged/proto" ]; then
  echo "no .proto files in elephant-api $tag" >&2
  exit 1
fi

modcache="$(go env GOMODCACHE)"
elephantine="$modcache/github.com/ttab/elephantine@$elephantine_version"
if [ ! -d "$elephantine" ]; then
  (cd "$checkout" && go mod download "github.com/ttab/elephantine@$elephantine_version")
fi
# The module cache is read-only, so a plain copy would arrive read-only too.
install -D -m 644 "$elephantine/rpc/errormeta.proto" \
  "$staged/proto/elephantine/rpc/errormeta.proto"

# An interrupt partway through would leave protos from two versions.
trap '' INT TERM HUP
rm -rf proto
mv "$staged/proto" proto

node scripts/exports.mjs
node -e '
  const fs = require("node:fs")
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"))
  pkg.protoTag = process.argv[1]
  fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n")
' "$tag"
bash scripts/generate.sh

echo "Generated from elephant-api $tag and elephantine $elephantine_version"
echo "Build with 'pnpm build', then record the release with: pnpm change"
