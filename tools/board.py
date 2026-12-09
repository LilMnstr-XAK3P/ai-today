#!/usr/bin/env python3
"""Node AI Today: post checker and publisher. Python 3.9+, standard library only.

Commands
  python3 tools/board.py add docs/posts/YYYY-MM-DD.md   validate one daily report and register it in posts/index.json
  python3 tools/board.py check                          validate every AI.TODAY post + the index (used by CI before deploy)
  python3 tools/board.py has-post YYYY-MM-DD            exit 0 if a report for that date is registered, else 1
  python3 tools/board.py guard BEFORE_SHA AFTER_SHA      CI: posting commits ("AI Today:" or touching a daily report) may only add/edit docs/posts/

Rules enforced (see brain/editorial-guidelines.md):
  * file name is YYYY-MM-DD.md and matches front-matter `date`; front matter has title + date + summary
  * body has "## TL;DR" and "## Sources"
  * every citation [n] in the body exists in Sources            (no invented sources)
  * every Sources entry is cited in the body                    (no unlisted/unused sources)
  * every link in the body is also listed in Sources            (no stray links)
  * Sources lines look like:  1. [Publisher — Title](https://...) · 2026-12-09
  * body length is within limits (2–3 minute read)
"""
from __future__ import annotations

import datetime as dt
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "docs" / "posts"
INDEX = POSTS / "index.json"
DAILY_AREA = "AI.TODAY"
POST_PREFIX = "docs/posts/"
POST_COMMIT_PREFIX = "AI Today:"

WORDS_MIN, WORDS_MAX = 250, 1100          # hard limits (error)
WORDS_SOFT_MIN, WORDS_SOFT_MAX = 450, 900  # target band (warning)

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SOURCE_LINE_RE = re.compile(r"^\s*(\d+)\.\s+\[(.+?)\]\((https?://[^\s)]+)\)(.*)$")
CITE_RE = re.compile(r"\[(\d+(?:\s*[,–-]\s*\d+)*)\](?!\()")
MD_LINK_RE = re.compile(r"\]\((https?://[^\s)]+)\)")
BARE_URL_RE = re.compile(r"(?<![(\[<])\bhttps?://[^\s)>\]]+")


class Report:
    def __init__(self, label: str):
        self.label = label
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def err(self, msg: str) -> None:
        self.errors.append(msg)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)

    def print(self) -> None:
        status = "FAIL" if self.errors else "OK"
        print(f"[{status}] {self.label}")
        for e in self.errors:
            print(f"   ERROR: {e}")
        for w in self.warnings:
            print(f"   warn:  {w}")


def parse_front_matter(text: str) -> tuple[dict, str]:
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m.group(1).splitlines():
        kv = re.match(r"^(\w[\w-]*):\s*(.*)$", line)
        if kv:
            meta[kv.group(1)] = kv.group(2).strip().strip("\"'")
    return meta, text[m.end():]


def split_sections(body: str) -> tuple[str, str, str]:
    """Return (main text, sources section, all-items section)."""
    src = re.search(r"^##\s+Sources\s*$", body, re.M)
    if not src:
        return body, "", ""
    main = body[: src.start()]
    rest = body[src.end():]
    allm = re.search(r"^##\s+All items.*$", rest, re.M)
    if allm:
        return main, rest[: allm.start()], rest[allm.end():]
    return main, rest, ""


def expand_cites(group: str) -> list[int]:
    nums: list[int] = []
    for part in re.split(r"\s*,\s*", group):
        rng = re.match(r"^(\d+)\s*[–-]\s*(\d+)$", part)
        if rng:
            a, b = int(rng.group(1)), int(rng.group(2))
            nums.extend(range(min(a, b), max(a, b) + 1))
        elif part.strip().isdigit():
            nums.append(int(part))
    return nums


def word_count(md: str) -> int:
    md = re.sub(r"\]\([^)]*\)", "]", md)
    md = re.sub(r"[#>*_`|\[\]]", " ", md)
    return len(re.findall(r"[\w’'-]+", md))


def validate_post(path: Path) -> tuple[Report, dict]:
    rep = Report(str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path))
    if not path.exists():
        rep.err("file not found")
        return rep, {}
    stem = path.stem
    if not DATE_RE.match(stem):
        rep.err(f"file name must be YYYY-MM-DD.md (got {path.name})")
    if path.parent.resolve() != POSTS.resolve():
        rep.err(f"post must live in docs/posts/ (got {path.parent})")

    text = path.read_text(encoding="utf-8")
    meta, body = parse_front_matter(text)
    for key in ("title", "date", "summary"):
        if not meta.get(key):
            rep.err(f"front matter is missing `{key}`")
    date = meta.get("date", "")
    if date and date != stem:
        rep.err(f"front-matter date {date} does not match file name {stem}")
    if date and DATE_RE.match(date):
        try:
            d = dt.date.fromisoformat(date)
            if d > dt.datetime.now(dt.timezone.utc).date() + dt.timedelta(days=1):
                rep.err(f"date {date} is in the future")
        except ValueError:
            rep.err(f"invalid date {date}")

    if not re.search(r"^##\s+TL;?DR\s*$", body, re.M | re.I):
        rep.err('missing "## TL;DR" section')

    main, sources, _all = split_sections(body)
    if not sources:
        rep.err('missing "## Sources" section')
        return rep, meta

    # --- sources list ---
    src_nums: dict[int, str] = {}
    for line in sources.splitlines():
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        m = SOURCE_LINE_RE.match(s)
        if not m:
            rep.err(f'bad Sources line (expected `N. [Publisher — Title](https://url) · YYYY-MM-DD`): "{s[:90]}"')
            continue
        n, url = int(m.group(1)), m.group(3)
        if n in src_nums:
            rep.err(f"source number {n} is used twice in Sources")
        src_nums[n] = url
    if not src_nums:
        rep.err("Sources section has no entries")
    urls = list(src_nums.values())
    dups = {u for u in urls if urls.count(u) > 1}
    for u in sorted(dups):
        rep.warn(f"same URL listed more than once in Sources: {u}")

    # --- citations in the body ---
    cited: set[int] = set()
    for m in CITE_RE.finditer(main):
        cited.update(expand_cites(m.group(1)))
    if not cited:
        rep.err("the report cites no sources: every fact needs a [n] citation")
    missing = sorted(cited - src_nums.keys())
    if missing:
        rep.err(f"cited but NOT in Sources: {', '.join(f'[{n}]' for n in missing)}")
    unused = sorted(src_nums.keys() - cited)
    if unused:
        rep.err(f"in Sources but never cited in the text: {', '.join(f'[{n}]' for n in unused)}")

    # --- stray links in the body ---
    body_urls = set(MD_LINK_RE.findall(main)) | set(BARE_URL_RE.findall(main))
    stray = sorted(u.rstrip(".,;") for u in body_urls if u.rstrip(".,;") not in src_nums.values())
    for u in stray:
        rep.err(f"link in the text is not listed in Sources: {u}")

    # --- length ---
    words = word_count(main)
    if words < WORDS_MIN or words > WORDS_MAX:
        rep.err(f"report body is {words} words; must be {WORDS_MIN}–{WORDS_MAX} (target {WORDS_SOFT_MIN}–{WORDS_SOFT_MAX})")
    elif words < WORDS_SOFT_MIN or words > WORDS_SOFT_MAX:
        rep.warn(f"report body is {words} words; target is {WORDS_SOFT_MIN}–{WORDS_SOFT_MAX}")

    return rep, meta


def load_index() -> dict:
    return json.loads(INDEX.read_text(encoding="utf-8"))


def save_index(data: dict) -> None:
    data["messages"].sort(key=lambda m: (m.get("date", ""), m.get("time", ""), m.get("id", "")))
    INDEX.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def git(*args: str) -> str:
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True, check=True).stdout


def changes_outside_posts() -> list[str]:
    """Files modified/added/deleted in the working tree or index outside docs/posts/."""
    try:
        out = git("status", "--porcelain", "--untracked-files=all")
    except (OSError, subprocess.CalledProcessError):
        return []  # not a git checkout: nothing to guard
    bad = []
    for line in out.splitlines():
        path = line[3:].split(" -> ")[-1].strip('"')
        if not path.startswith(POST_PREFIX):
            bad.append(f"{line[:2].strip() or '?'} {path}")
    return bad


def cmd_add(path_arg: str) -> int:
    path = Path(path_arg).resolve()
    outside = changes_outside_posts()
    if outside:
        print("[FAIL] Changes found OUTSIDE docs/posts/. Posting may only touch docs/posts/.")
        for f in outside:
            print(f"   {f}")
        print("\nUndo them first:  git restore --staged --worktree -- <file>   (or delete new files you created),")
        print("then run this command again. Do NOT commit these changes.")
        return 1
    rep, meta = validate_post(path)
    rep.print()
    if rep.errors:
        print("\nNot published. Fix the errors above and run this command again.")
        return 1
    data = load_index()
    entry = {
        "id": path.stem,
        "area": DAILY_AREA,
        "date": meta["date"],
        "time": meta.get("time", "06:00:00"),
        "from": meta.get("from", "AI Editor"),
        "to": "All",
        "subject": meta["title"],
        "file": path.name,
        "tearline": meta.get("author", "AI Editor"),
    }
    msgs = [m for m in data["messages"] if m.get("id") != entry["id"]]
    replaced = len(msgs) != len(data["messages"])
    msgs.append(entry)
    data["messages"] = msgs
    save_index(data)
    print(f"\n{'Updated' if replaced else 'Registered'} {entry['id']} in docs/posts/index.json.")
    print("Next: git add docs/posts && git commit && git push")
    return 0


def cmd_check() -> int:
    failed = False
    try:
        data = load_index()
    except Exception as e:  # noqa: BLE001
        print(f"[FAIL] docs/posts/index.json: {e}")
        return 1
    idx = Report("docs/posts/index.json")
    ids = [m.get("id") for m in data.get("messages", [])]
    for i in {x for x in ids if ids.count(x) > 1}:
        idx.err(f"duplicate id {i}")
    tags = {a["tag"] for a in data.get("areas", [])}
    for m in data.get("messages", []):
        for key in ("id", "area", "date", "subject", "file"):
            if not m.get(key):
                idx.err(f"entry {m.get('id', '?')} is missing `{key}`")
        if m.get("area") not in tags:
            idx.err(f"entry {m.get('id')} uses unknown area {m.get('area')}")
        if m.get("file") and not (POSTS / m["file"]).exists():
            idx.err(f"entry {m.get('id')} points to missing file {m['file']}")
    registered = {m.get("file") for m in data.get("messages", [])}
    for f in sorted(POSTS.glob("*.md")):
        if DATE_RE.match(f.stem) and f.name not in registered:
            idx.warn(f"{f.name} exists but is not registered: run `python3 tools/board.py add {f.relative_to(ROOT)}`")
    idx.print()
    failed |= bool(idx.errors)

    for m in data.get("messages", []):
        if m.get("area") == DAILY_AREA and m.get("file"):
            rep, _ = validate_post(POSTS / m["file"])
            rep.print()
            failed |= bool(rep.errors)
    print("\nAll checks passed." if not failed else "\nChecks FAILED.")
    return 1 if failed else 0


def cmd_has_post(date: str) -> int:
    data = load_index()
    found = any(m.get("area") == DAILY_AREA and m.get("date") == date for m in data.get("messages", []))
    print(f"{date}: {'report found' if found else 'NO report'}")
    return 0 if found else 1


def cmd_guard(before: str, after: str) -> int:
    """For every commit in before..after whose subject starts with "AI Today:", require that it
    only adds/modifies files under docs/posts/, deletes nothing, and leaves the areas + other
    areas' messages in index.json untouched."""
    if not before or set(before) == {"0"}:
        print("guard: no previous commit to compare (new branch); skipping")
        return 0
    try:
        commits = git("rev-list", "--reverse", f"{before}..{after}").split()
    except subprocess.CalledProcessError as e:
        print(f"guard: cannot list commits: {e.stderr.strip()}")
        return 1
    failed = False
    for c in commits:
        subject = git("log", "-1", "--format=%s", c).strip()
        touched = git("diff-tree", "--no-commit-id", "-r", "--name-only", c).split()
        touches_daily = any(re.match(r"^docs/posts/\d{4}-\d{2}-\d{2}\.md$", f) for f in touched)
        # A posting commit = titled "AI Today:" OR touching a daily report file.
        # (Keep site/code changes in separate commits from posts.)
        if not (subject.startswith(POST_COMMIT_PREFIX) or touches_daily):
            continue
        rep = Report(f"commit {c[:7]} \"{subject}\"")
        for line in git("diff-tree", "--no-commit-id", "-r", "--name-status", "-M", c).splitlines():
            parts = line.split("\t")
            status, paths = parts[0], parts[1:]
            for p in paths:
                if not p.startswith(POST_PREFIX):
                    rep.err(f"changes a file outside docs/posts/: {p}")
            if status.startswith("D"):
                rep.err(f"deletes {paths[0]}: posting must never delete files")
            if status.startswith("R"):
                rep.err(f"renames {paths[0]} -> {paths[-1]}: posting must never rename files")
        try:
            old = json.loads(git("show", f"{c}^:docs/posts/index.json"))
            new = json.loads(git("show", f"{c}:docs/posts/index.json"))
            if old.get("areas") != new.get("areas"):
                rep.err("changes the message areas in index.json")
            keep = lambda d: sorted((json.dumps(m, sort_keys=True) for m in d.get("messages", []) if m.get("area") != DAILY_AREA))
            if keep(old) != keep(new):
                rep.err("changes non-AI.TODAY messages in index.json (e.g. SYSOP.NEWS)")
            old_ids = {m["id"] for m in old.get("messages", []) if m.get("area") == DAILY_AREA}
            new_ids = {m["id"] for m in new.get("messages", []) if m.get("area") == DAILY_AREA}
            if old_ids - new_ids:
                rep.err(f"removes AI.TODAY entries from index.json: {', '.join(sorted(old_ids - new_ids))}")
        except (subprocess.CalledProcessError, json.JSONDecodeError) as e:
            rep.err(f"cannot compare index.json: {e}")
        rep.print()
        failed |= bool(rep.errors)
    print("guard: passed" if not failed else "guard: FAILED. A posting commit touched something it must not.")
    return 1 if failed else 0


def main(argv: list[str]) -> int:
    if len(argv) >= 2 and argv[0] == "add":
        return cmd_add(argv[1])
    if argv[:1] == ["check"]:
        return cmd_check()
    if len(argv) >= 2 and argv[0] == "has-post":
        return cmd_has_post(argv[1])
    if len(argv) >= 3 and argv[0] == "guard":
        return cmd_guard(argv[1], argv[2])
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
