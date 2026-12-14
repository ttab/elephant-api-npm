#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# buf drives protoc-gen-es from this package's node_modules, both pinned in package.json, so
# the output depends on proto/ alone. Nothing is installed globally or fetched.

# Generated aside and swapped in only on success, so a failed run leaves src/ as it was.
tmp="$(mktemp -d "$PWD/.codegen.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT
PATH="$PWD/node_modules/.bin:$PATH" buf generate -o "$tmp"

# An interrupt between the rm and the mv would run the trap over the staged copy.
trap '' INT TERM HUP
rm -rf src
mv "$tmp/src" src
rm -rf "$tmp"
