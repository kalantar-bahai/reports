#!/usr/bin/env python3
"""Fail on personal data in what is about to be committed or merged: email
addresses, phone numbers, uuids (srp-client ids among them) and real place
names, in added lines and commit messages. Matched values are never printed.

    check_pii.py --staged              added lines in the index (pre-commit)
    check_pii.py --message FILE        a commit message (commit-msg)
    check_pii.py --range BASE HEAD     every commit in BASE..HEAD (CI)
    check_pii.py --files FILE...       whole files (issue or PR text saved to a file)
    check_pii.py --all                 every tracked file, whole (a cleanup)

Real place names (clusters, localities, nuclei, regions) are never committed:
the list comes from $PLACE_NAMES (the CI secret) or else from
~/.config/kalantar-bahai/place-names.txt, one name per line, `#` comments and
blank lines ignored, matched as whole words in any case. With no list the
place check is skipped with a warning; `--require-places` makes that an error
(CI on this repository).

It cannot recognise people's names, postal addresses or SRP native ids: review
the diff for those. Obvious placeholders pass (example.com, 555 numbers, uuids
made of at most three different digits); a line holding `pii-allow` is
skipped. Exit 0 clean, 1 found, 2 could not check.
"""

import os

import re
import subprocess
import sys
from pathlib import Path

ALLOW_MARK = "pii-allow"

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})")
ALLOWED_EMAILS = {"noreply@anthropic.com", "git@github.com"}
ALLOWED_DOMAINS = re.compile(r"(^|\.)(example\.(com|org|net)|example|test|invalid|localhost|users\.noreply\.github\.com)$")

PHONES = (
    # North American, written with separators
    re.compile(r"(?<![\w.-])(?:\+?1[ .-]?)?(?:\((\d{3})\) ?|(\d{3})[ .-])(\d{3})[ .-]\d{4}(?![\w-]|\.\d)"),
    # other international, and unseparated +numbers
    re.compile(r"(?<![\w+])\+(?:\d{10,15}|[2-9]\d{0,2}(?:[ .-]\d{2,8}){2,4})(?![\w-])"),
)

UUID = re.compile(r"(?<![0-9A-Fa-f])[0-9A-Fa-f]{8}-(?:[0-9A-Fa-f]{4}-){3}[0-9A-Fa-f]{12}(?![0-9A-Fa-f])")

SCISSORS = "------------------------ >8 ------------------------"

PLACE_NAMES_ENV = "PLACE_NAMES"
PLACE_NAMES_FILE = Path("~/.config/kalantar-bahai/place-names.txt")


def place_names() -> list[str]:
    """The real place names, from the environment or else the local file;
    empty when neither is set."""
    text = os.environ.get(PLACE_NAMES_ENV, "")
    if not text.strip():
        path = PLACE_NAMES_FILE.expanduser()
        text = path.read_text(errors="replace") if path.is_file() else ""
    names = (line.split("#", 1)[0].strip() for line in text.splitlines())
    return sorted({name for name in names if name}, key=len, reverse=True)


def place_pattern(names: list[str]) -> re.Pattern | None:
    """One pattern for every name: whole words, any case, any run of spaces
    between a name's words."""
    if not names:
        return None
    alternatives = (r"\s+".join(map(re.escape, name.split())) for name in names)
    return re.compile(r"(?<!\w)(?:" + "|".join(alternatives) + r")(?!\w)", re.IGNORECASE)


PLACES: re.Pattern | None = None


def _email_allowed(match: re.Match) -> bool:
    return match.group(0).lower() in ALLOWED_EMAILS or bool(ALLOWED_DOMAINS.search(match.group(1).lower()))


def findings(text: str) -> list[tuple[str, str]]:
    """(kind, masked value) for everything personal in one line."""
    if ALLOW_MARK in text:
        return []
    found = [("email", m.group(0)) for m in EMAIL.finditer(text) if not _email_allowed(m)]
    found += [("uuid", m.group(0)) for m in UUID.finditer(text)
              if len(set(m.group(0).lower().replace("-", ""))) > 3]
    for pattern in PHONES:
        found += [("phone number", m.group(0)) for m in pattern.finditer(text) if "555" not in m.groups()]
    masked = [(kind, value[0] + "***") for kind, value in found]
    if PLACES is not None:
        masked += [("place name", "***") for _ in PLACES.finditer(text)]
    return masked


def _git(*args: str) -> str:
    return subprocess.run(
        ["git", "-c", "core.quotepath=false", *args], check=True, capture_output=True, text=True, errors="replace"
    ).stdout


def _added_lines(patch: str):
    """(where, line) for each added line of `git ... -p -U0` output. A line
    starting with NUL names the commit the following patch belongs to."""
    commit, path, number, in_hunk = "", "?", 0, False
    for line in patch.split("\n"):
        if line.startswith("\0"):
            commit, in_hunk = line[1:] + " ", False
        elif line.startswith("diff "):
            in_hunk = False
        elif not in_hunk and line.startswith("+++ "):
            path = line[4:].removeprefix("b/")
        elif line.startswith("@@"):
            number = int(re.search(r"\+(\d+)", line).group(1))
            in_hunk = True
        elif in_hunk and line.startswith("+"):
            yield f"{commit}{path}:{number}", line[1:]
            number += 1


def _message_lines(label: str, message: str):
    for number, line in enumerate(message.split("\n"), 1):
        yield f"{label}:{number}", line


def _sources(argv: list[str]):
    diff = ("-p", "-U0", "--no-color", "--no-ext-diff", "--no-textconv")
    if argv == ["--staged"]:
        yield from _added_lines(_git("diff", "--cached", *diff))
    elif len(argv) == 2 and argv[0] == "--message":
        kept = []
        for line in Path(argv[1]).read_text(errors="replace").split("\n"):
            if SCISSORS in line:
                break
            if not line.startswith("#"):
                kept.append(line)
        yield from _message_lines("commit message", "\n".join(kept))
    elif len(argv) == 3 and argv[0] == "--range":
        base, head = argv[1], argv[2]
        span = f"{base}..{head}"
        # Each commit (a value added then removed is still pushed), then the
        # net change (which holds what merge commits brought in by hand).
        yield from _added_lines(_git("log", "--no-merges", "--format=%x00%h", *diff, span, "--"))
        yield from _added_lines(_git("diff", *diff, f"{base}...{head}", "--"))
        for entry in _git("log", "--format=%h%x00%B%x01", span, "--").split("\x01"):
            if "\0" in entry:
                commit, message = entry.strip("\n").split("\0", 1)
                yield from _message_lines(f"{commit} commit message", message)
    elif len(argv) >= 2 and argv[0] == "--files":
        for name in argv[1:]:
            yield from _message_lines(name, Path(name).read_text(errors="replace"))
    elif argv == ["--all"]:
        for name in _git("ls-files", "-z").split("\0"):
            path = Path(name)
            if name and path.is_file():
                data = path.read_bytes()
                if b"\0" not in data[:8192]:
                    yield from _message_lines(name, data.decode(errors="replace"))
    else:
        print(__doc__, file=sys.stderr)
        raise SystemExit(2)


def main(argv: list[str]) -> int:
    global PLACES
    require = "--require-places" in argv
    argv = [a for a in argv if a != "--require-places"]
    try:
        PLACES = place_pattern(place_names())
    except OSError as e:
        print(f"check_pii: {e}", file=sys.stderr)
        return 2
    if PLACES is None:
        if require:
            print(f"check_pii: no place names to check: set ${PLACE_NAMES_ENV}.", file=sys.stderr)
            return 2
        print(f"check_pii: warning: place names not checked (no ${PLACE_NAMES_ENV}, "
              f"no {PLACE_NAMES_FILE}).", file=sys.stderr)
    try:
        found = [(where, kind, masked) for where, line in _sources(argv) for kind, masked in findings(line)]
    except subprocess.CalledProcessError as e:
        print(f"check_pii: git failed: {e.stderr.strip()}", file=sys.stderr)
        return 2
    except OSError as e:
        print(f"check_pii: {e}", file=sys.stderr)
        return 2
    for where, kind, masked in dict.fromkeys(found):
        print(f"{where}: {kind} {masked}", file=sys.stderr)
    if found:
        print(f"Personal data found. Remove it, or use a placeholder; for a false positive, "
              f"mark the line `{ALLOW_MARK}`.", file=sys.stderr)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
