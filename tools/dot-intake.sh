#!/usr/bin/env bash
# Dot publish intake: decides whether a submitted PR may be published, and prepares the commit.
#
# Usage:  tools/dot-intake.sh <files.tsv> <head-sha>
#   files.tsv  one line per file the PR changes: "<status>\t<path>" (from the GitHub API)
#   head-sha   the PR head commit (already fetched into this repo)
#
# Must run from a fresh checkout of main. Nothing from the PR is executed: the post is read
# with `git show` as plain data, and only main's tools/board.py runs.
#
# Success: the worktree has exactly two changes, the new docs/posts/YYYY-MM-DD.md and the
#          regenerated docs/posts/index.json. Writes date=YYYY-MM-DD to $GITHUB_OUTPUT if set.
# Failure: exits 1 after appending a human-readable reason to $REASON_FILE.
set -euo pipefail

FILES=$1
HEAD_SHA=$2
REASON_FILE=${REASON_FILE:-/dev/stderr}
TODAY=${TODAY:-$(TZ=America/Los_Angeles date +%F)}

fail() { printf '%s\n' "$@" >> "$REASON_FILE"; echo "REJECTED: $1" >&2; exit 1; }

# 1. Exactly one changed file
n=$(grep -c . "$FILES" || true)
if [ "$n" -ne 1 ]; then
  fail "A publish PR must contain exactly one file: a new \`docs/posts/YYYY-MM-DD.md\`. This PR changes $n file(s):" \
       "$(sed -e 's/^/- /' -e 's/\t/ /' "$FILES")"
fi
IFS=$'\t' read -r status file < "$FILES"

# 2. It must be docs/posts/YYYY-MM-DD.md
if [[ ! "$file" =~ ^docs/posts/([0-9]{4}-[0-9]{2}-[0-9]{2})\.md$ ]]; then
  fail "Only a file named \`docs/posts/YYYY-MM-DD.md\` is accepted. Got \`$file\`."
fi
date=${BASH_REMATCH[1]}

# 3. New file, today's Pacific date, never overwrite, one edition per day
[ "$status" = "added" ] || fail "\`$file\` must be a NEW file (GitHub status: $status). Published posts are never overwritten."
[ "$date" = "$TODAY" ] || fail "The post is dated $date, but today's Pacific date is $TODAY. Only today's edition is accepted."
[ ! -e "$file" ] || fail "\`$file\` already exists on main. Posts are never overwritten."
if python3 tools/board.py has-post "$date" >/dev/null; then
  fail "A report for $date is already published. Only one edition per Pacific day is allowed."
fi

# 4. Read the post from the PR as data
git cat-file -e "$HEAD_SHA:$file" 2>/dev/null || fail "Couldn't read \`$file\` from the PR head commit $HEAD_SHA."
size=$(git cat-file -s "$HEAD_SHA:$file")
[ "$size" -le 100000 ] || fail "The post is $size bytes. The limit is 100 KB."
git show "$HEAD_SHA:$file" > "$file"

# 5. Validate the post and regenerate the index (main's checker)
if ! out=$(python3 tools/board.py add "$file" 2>&1); then
  echo "$out"
  fail "The post failed \`tools/board.py add\`. Fix every ERROR and push a new commit to this PR:" '```' "$out" '```'
fi
echo "$out"

# 6. Only the two expected files may have changed
changed=$(git status --porcelain --untracked-files=all | sed 's/^...//' | sort | tr '\n' ' ')
expected=$(printf '%s\n' "$file" docs/posts/index.json | sort | tr '\n' ' ')
[ "$changed" = "$expected" ] || fail "Unexpected changes after validation: $changed (expected: $expected)"

if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "date=$date" >> "$GITHUB_OUTPUT"; fi
echo "ACCEPTED: $file"
