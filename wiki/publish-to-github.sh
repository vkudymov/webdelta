#!/usr/bin/env bash
# Push wiki/ markdown into github.com/<owner>/webdelta.wiki
# Prerequisite: enable Wiki on the repo and save any page once in the GitHub UI
# (otherwise git clone .../webdelta.wiki.git returns "not found").

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/wiki"
DEST="$ROOT/.wiki-publish"
REMOTE="${WIKI_REMOTE:-}"

if [[ -z "$REMOTE" ]]; then
  origin="$(git -C "$ROOT" remote get-url origin 2>/dev/null || true)"
  if [[ "$origin" =~ github\.com[:/]([^/]+)/([^/.]+) ]]; then
    REMOTE="https://github.com/${BASH_REMATCH[1]}/${BASH_REMATCH[2]}.wiki.git"
  else
    echo "Set WIKI_REMOTE=https://github.com/OWNER/REPO.wiki.git" >&2
    exit 1
  fi
fi

if [[ ! -d "$SRC" ]]; then
  echo "Missing $SRC" >&2
  exit 1
fi

rm -rf "$DEST"
if ! git clone "$REMOTE" "$DEST" 2>/dev/null; then
  cat >&2 <<'EOF'
Could not clone the wiki git repository.

1. GitHub → repo → Wiki → create/save page "Home" (even a placeholder).
2. Run this script again.

Or paste files manually from wiki/*.md (see wiki/README.md).
EOF
  exit 1
fi

shopt -s nullglob
for f in "$SRC"/*.md; do
  base="$(basename "$f")"
  [[ "$base" == "README.md" ]] && continue
  cp "$f" "$DEST/$base"
done

cd "$DEST"
if git diff --quiet && git diff --cached --quiet; then
  echo "Wiki already up to date."
  exit 0
fi

git add -A
git commit -m "Sync wiki from repo wiki/"
git push
echo "Done: $REMOTE"