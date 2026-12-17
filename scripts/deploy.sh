#!/usr/bin/env bash
# Build the site and publish dist/ to the root of the gh-pages branch.
# GitHub Pages serves gh-pages / (root), so the built files must sit at the
# top of that branch, not inside a dist/ folder.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Warning: you have uncommitted changes; they will be included in this build." >&2
fi

SHA="$(git rev-parse --short HEAD)"

npm run build

WORKTREE="$(mktemp -d)"
cleanup() {
  git worktree remove --force "$WORKTREE" >/dev/null 2>&1 || rm -rf "$WORKTREE"
  git worktree prune
}
trap cleanup EXIT

git fetch origin gh-pages >/dev/null 2>&1 || true
if git show-ref --verify --quiet refs/remotes/origin/gh-pages; then
  git worktree add --force -B gh-pages "$WORKTREE" origin/gh-pages >/dev/null
else
  git worktree add --force --detach "$WORKTREE" >/dev/null
  git -C "$WORKTREE" checkout --orphan gh-pages
fi

# Replace everything on the branch with the fresh build.
git -C "$WORKTREE" rm -rf --quiet . >/dev/null 2>&1 || true
find "$WORKTREE" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$WORKTREE"/
touch "$WORKTREE/.nojekyll"

git -C "$WORKTREE" add -A
if git -C "$WORKTREE" diff --cached --quiet; then
  echo "Nothing changed since the last deploy."
  exit 0
fi
git -C "$WORKTREE" commit --quiet -m "Deploy $SHA"
git -C "$WORKTREE" push --force origin gh-pages

echo "Deployed $SHA. Live in a minute or two at https://vinayakj009.github.io/habit-tracker/"
