"""bin/check_pii.py: the commit vetting for personal data. Sample values are
assembled at run time so this file passes the check itself."""

import os
import subprocess
import sys
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parent.parent / "bin" / "check_pii.py"

EMAIL = "jane.roe" + "@" + "gmail.com"
PHONES = ["919" + "-867-5309", "(919) " + "867-5309", "+1 919" + " 867 5309", "+44 " + "20 7946 0958"]
UUID = "3f9c2b7a" + "-1d4e-4c8a-9b6f-2e5d7a1c9f04"


# Made-up place names only.
PLACES = "Placeville\nNorth  Hamletton  # a comment\n\n"


def run(*args, cwd, stdin=None, places=None, home=None):
    """The check with no place list unless one is given, in $PLACE_NAMES or
    in a made-up home's list file."""
    env = {k: v for k, v in os.environ.items() if k != "PLACE_NAMES"}
    env["HOME"] = str(home or cwd)
    if places is not None:
        env["PLACE_NAMES"] = places
    return subprocess.run([sys.executable, str(SCRIPT), *args], cwd=cwd, input=stdin, capture_output=True,
                          text=True, env=env)


def git(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


@pytest.fixture
def repo(tmp_path):
    git(tmp_path, "init", "-q", "-b", "main")
    git(tmp_path, "config", "user.name", "T")
    git(tmp_path, "config", "user.email", "t@example.com")
    git(tmp_path, "config", "core.hooksPath", "/dev/null")
    (tmp_path / "a.txt").write_text("one\n")
    git(tmp_path, "add", "a.txt")
    git(tmp_path, "commit", "-q", "-m", "start")
    return tmp_path


def stage(repo, text, name="a.txt"):
    (repo / name).write_text("one\n" + text + "\n")
    git(repo, "add", name)


@pytest.mark.parametrize("value", [EMAIL, *PHONES, UUID, "#srp-client:id=" + UUID])
def test_staged_personal_data_fails_and_is_masked(repo, value):
    stage(repo, f"x = '{value}'")
    r = run("--staged", cwd=repo)
    assert r.returncode == 1
    assert "a.txt:2" in r.stderr
    for secret in (EMAIL, *PHONES, UUID):
        assert secret not in r.stdout + r.stderr


@pytest.mark.parametrize("value", [
    "someone@example.com", "a@b.test", "noreply@anthropic.com", "git@github.com",
    "555-1", "(919) " + "555-0100", "555" + "-867-5309",
    "00000000-0000-0000-0000-000000000000", "11111111-1111-1111-1111-111111111111",
    "aaaaaaaa-aaaa-aaaa-aaaa-000000000001",
    "2026-11-28", "1.2.3.4", "@strawberry.field", "actions/checkout@v4",
    EMAIL + "  # pii-allow",
])
def test_placeholders_and_ordinary_text_pass(repo, value):
    stage(repo, value)
    r = run("--staged", cwd=repo)
    assert r.returncode == 0, r.stderr


def test_removed_and_unchanged_lines_are_not_flagged(repo):
    stage(repo, EMAIL)
    git(repo, "commit", "-q", "-m", "old")
    (repo / "a.txt").write_text("two\n" + EMAIL + "\n")
    git(repo, "add", "a.txt")
    assert run("--staged", cwd=repo).returncode == 0
    git(repo, "commit", "-q", "-m", "edit")
    (repo / "a.txt").write_text("two\n")
    git(repo, "add", "a.txt")
    assert run("--staged", cwd=repo).returncode == 0


def test_commit_message_is_checked_without_its_comments(repo):
    msg = repo / "MSG"
    msg.write_text(f"subject\n\nask {EMAIL}\n")
    r = run("--message", str(msg), cwd=repo)
    assert r.returncode == 1 and EMAIL not in r.stderr
    msg.write_text(f"subject\n# {EMAIL}\n# ------------------------ >8 ------------------------\n{EMAIL}\n")
    assert run("--message", str(msg), cwd=repo).returncode == 0


def test_range_catches_a_value_added_and_later_removed(repo):
    base = git(repo, "rev-parse", "HEAD")
    stage(repo, PHONES[0])
    git(repo, "commit", "-q", "-m", "add")
    (repo / "a.txt").write_text("one\n")
    git(repo, "commit", "-q", "-am", "remove")
    r = run("--range", base, "HEAD", cwd=repo)
    assert r.returncode == 1 and PHONES[0] not in r.stderr


def test_range_checks_commit_messages(repo):
    base = git(repo, "rev-parse", "HEAD")
    stage(repo, "fine")
    git(repo, "commit", "-q", "-m", f"tell {EMAIL}")
    r = run("--range", base, "HEAD", cwd=repo)
    assert r.returncode == 1 and "message" in r.stderr and EMAIL not in r.stderr


def test_clean_range_passes(repo):
    base = git(repo, "rev-parse", "HEAD")
    stage(repo, "fine")
    git(repo, "commit", "-q", "-m", "fine")
    assert run("--range", base, "HEAD", cwd=repo).returncode == 0


def test_a_bad_range_is_an_error_not_a_pass(repo):
    assert run("--range", "nosuchref", "HEAD", cwd=repo).returncode not in (0, 1)


@pytest.mark.parametrize("value", ["in Placeville today", "PLACEVILLE", "north hamletton", "North\tHamletton"])
def test_place_names_fail_and_are_not_printed(repo, value):
    stage(repo, value)
    r = run("--staged", cwd=repo, places=PLACES)
    assert r.returncode == 1 and "place name" in r.stderr
    assert "laceville" not in r.stderr.lower() and "hamletton" not in r.stderr.lower()


@pytest.mark.parametrize("value", ["Placevilles", "Placeville2", "Locality A", "North", "a comment",
                                   "Placeville  # pii-allow"])
def test_place_names_match_whole_words_only(repo, value):
    stage(repo, value)
    assert run("--staged", cwd=repo, places=PLACES).returncode == 0


def test_place_names_come_from_the_local_file(repo, tmp_path_factory):
    home = tmp_path_factory.mktemp("home")
    (home / ".config" / "kalantar-bahai").mkdir(parents=True)
    (home / ".config" / "kalantar-bahai" / "place-names.txt").write_text(PLACES)
    stage(repo, "Placeville")
    assert run("--staged", cwd=repo, home=home).returncode == 1


def test_no_place_list_warns_and_skips(repo):
    stage(repo, "Placeville")
    r = run("--staged", cwd=repo)
    assert r.returncode == 0 and "place names not checked" in r.stderr


def test_no_place_list_fails_when_required(repo):
    stage(repo, "fine")
    assert run("--staged", "--require-places", cwd=repo).returncode == 2
    assert run("--staged", "--require-places", cwd=repo, places="  \n").returncode == 2
    assert run("--staged", "--require-places", cwd=repo, places=PLACES).returncode == 0


def test_place_names_in_commit_messages(repo):
    base = git(repo, "rev-parse", "HEAD")
    stage(repo, "fine")
    git(repo, "commit", "-q", "-m", "a visit to Placeville")
    r = run("--range", base, "HEAD", cwd=repo, places=PLACES)
    assert r.returncode == 1 and "message" in r.stderr


def test_files_and_all_check_whole_files(repo):
    (repo / "issue.md").write_text("# Heading\nnear Placeville\n")
    r = run("--files", "issue.md", cwd=repo, places=PLACES)
    assert r.returncode == 1 and "issue.md:2" in r.stderr
    assert run("--all", cwd=repo, places=PLACES).returncode == 0  # issue.md is not tracked
    git(repo, "add", "issue.md")
    git(repo, "commit", "-q", "-m", "issue")
    r = run("--all", cwd=repo, places=PLACES)
    assert r.returncode == 1 and "issue.md:2" in r.stderr
