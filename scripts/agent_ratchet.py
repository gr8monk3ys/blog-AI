#!/usr/bin/env python3
"""Ratchet on the shortcuts agents copy: check suppressions and uncited TODOs.

Counts, in tracked source files, each kind of shortcut a later agent would
copy (an eslint-disable, a ts-ignore, a `type: ignore`, a noqa, a focused or
skipped test, a TODO/HACK/FIXME/XXX with no issue number or URL on its line)
and compares the counts with `.agent-ratchet.json`. A count above its baseline
fails: fix the cause instead. Counts may only fall; `--update` writes the
lower counts back and refuses to raise one. A root CLAUDE.md or AGENTS.md
over 200 lines also fails.

Vendored from gr8monk3ys/orchestrator scripts/agent_ratchet.py (the canonical copy);
change it there first, then copy it here.

    python3 scripts/agent_ratchet.py            # check, exit 1 on a rise
    python3 scripts/agent_ratchet.py --update   # record lower counts
"""
import argparse
import json
import os
import re
import subprocess
import sys

BASELINE = ".agent-ratchet.json"
MAX_GUIDE_LINES = 200
GUIDES = ("CLAUDE.md", "AGENTS.md")
SOURCE = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".go", ".rs", ".lua",
          ".luau", ".gd", ".cs", ".svelte", ".astro", ".vue", ".sh", ".java", ".kt")
SKIP_DIRS = {"node_modules", "vendor", "dist", "build", ".venv", ".next", "coverage"}
SELF = {"agent_ratchet.py", "test_agent_ratchet.py"}
CITED = re.compile(r"#\d+|https?://|\b[A-Z][A-Z0-9]+-\d+\b")
KINDS = {
    "eslint-disable": re.compile(r"eslint-disable"),
    "ts-ignore": re.compile(r"@ts-(?:ignore|expect-error|nocheck)\b"),
    "type-ignore": re.compile(r"#\s*type:\s*ignore"),
    "noqa": re.compile(r"#\s*noqa\b"),
    "only-skip": re.compile(r"\b(?:it|test|describe|context)\.(?:only|skip)\b|@pytest\.mark\.skip(?:if)?\b"),
    "uncited-todo": re.compile(r"\b(?:TODO|HACK|FIXME|XXX)\b"),
}
FIX = {
    "eslint-disable": "fix the lint error instead of disabling the rule",
    "ts-ignore": "fix the type instead of ignoring it",
    "type-ignore": "fix the type instead of ignoring it",
    "noqa": "fix the lint error instead of silencing it",
    "only-skip": "make the test pass, or delete it if it is wrong; never skip or focus it",
    "uncited-todo": "fix it now, or open an issue and cite it on the line (#123 or a URL)",
}


def tracked(root):
    out = subprocess.run(["git", "ls-files", "-z"], cwd=root, check=True,
                         capture_output=True, text=True).stdout
    for path in filter(None, out.split("\0")):
        parts = path.split("/")
        if parts[-1] in SELF or SKIP_DIRS.intersection(parts[:-1]):
            continue
        if path.endswith(SOURCE) and not path.endswith(".min.js"):
            yield path


def count(root):
    counts = dict.fromkeys(KINDS, 0)
    for path in tracked(root):
        try:
            with open(os.path.join(root, path), encoding="utf-8", errors="replace") as f:
                lines = f.readlines()
        except OSError:
            continue  # listed by git but gone from the work tree
        for line in lines:
            for kind, rx in KINDS.items():
                if rx.search(line) and not (kind == "uncited-todo" and CITED.search(line)):
                    counts[kind] += 1
    return counts


def long_guides(root):
    out = []
    for name in GUIDES:
        path = os.path.join(root, name)
        if os.path.isfile(path):
            with open(path, encoding="utf-8", errors="replace") as f:
                n = sum(1 for _ in f)
            if n > MAX_GUIDE_LINES:
                out.append((name, n))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--update", action="store_true", help="write counts that fell")
    ap.add_argument("--root", default=".")
    args = ap.parse_args(argv)
    root = args.root
    base_path = os.path.join(root, BASELINE)
    now = count(root)
    if not os.path.exists(base_path):
        with open(base_path, "w") as f:
            json.dump(now, f, indent=2, sort_keys=True)
            f.write("\n")
        print(f"agent-ratchet: wrote the first baseline to {BASELINE}: {now}")
        return 0
    with open(base_path) as f:
        base = json.load(f)

    failed = False
    for kind, n in now.items():
        allowed = base.get(kind, 0)
        if n > allowed:
            failed = True
            print(f"agent-ratchet: {kind} rose from {allowed} to {n}: {FIX[kind]}.", file=sys.stderr)
    for name, n in long_guides(root):
        failed = True
        print(f"agent-ratchet: {name} is {n} lines (max {MAX_GUIDE_LINES}): replace prose with "
              "a check, or move detail to docs/ and link it.", file=sys.stderr)
    if failed:
        return 1

    lower = {k: v for k, v in now.items() if v < base.get(k, 0)}
    if lower and args.update:
        base.update(lower)
        with open(base_path, "w") as f:
            json.dump(base, f, indent=2, sort_keys=True)
            f.write("\n")
        print(f"agent-ratchet: lowered {lower}")
    elif lower:
        print(f"agent-ratchet: ok; counts fell {lower}, run with --update to lock them in")
    else:
        print(f"agent-ratchet: ok {now}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
