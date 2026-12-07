#!/usr/bin/env python3
"""BOLT-01: isolated, CPU-only verification; never writes to the source repo."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

TARGET = "5f7bd2782dc135909290316853ee44cb9f995fe0"
REMOTE = "https://github.com/patrickdugan/hybrid-notebook.git"
VERSION = "1.2.1"

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def run_pilot(out, fixture_only):
    out.mkdir(parents=True, exist_ok=False)
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_TERMINAL_PROMPT="0", GIT_AUTHOR_NAME="BOLT Fixture",
               GIT_AUTHOR_EMAIL="fixture@example.invalid",
               GIT_COMMITTER_NAME="BOLT Fixture",
               GIT_COMMITTER_EMAIL="fixture@example.invalid",
               GIT_AUTHOR_DATE="2000-01-01T00:00:00+00:00",
               GIT_COMMITTER_DATE="2000-01-01T00:00:00+00:00",
               GIT_BOLT_NO_CACHE="1", LC_ALL="C")
    ledger = {"schema": "bolt01/v1", "target": TARGET, "target_remote": REMOTE,
              "script_sha256": sha256(Path(__file__)), "fixture_only": fixture_only,
              "authentication": "self-derived expected digest; unsigned candidate only",
              "status": "FAILED", "commands": [], "controls": {}}
    def git(cwd, *args, expected=0, input_text=None):
        t = time.monotonic()
        p = subprocess.run(["git", *args], cwd=cwd, env=env, input=input_text,
                           text=True, capture_output=True, timeout=300)
        entry = {"cwd": cwd.name, "argv": ["git", *args],
                 "rc": p.returncode, "seconds": round(time.monotonic()-t, 6),
                 "stdout": p.stdout, "stderr": p.stderr}
        ledger["commands"].append(entry)
        require(p.returncode == expected, f"{args}: expected {expected}, got {p.returncode}")
        return p.stdout.strip()

    def digest(repo, ref="HEAD"):
        h = git(repo, "bolt", "id", ref)
        require(re.fullmatch("[0-9a-f]{64}", h) is not None, "invalid BLAKE3 ID")
        return h

    def check(repo, ref, pin, expected=0, *options):
        result = git(repo, "bolt", "check", ref, "--expect", pin,
                     "--no-shallow", "--json", *options, expected=expected)
        if expected == 0:
            return json.loads(result)
        return result

    def fixture(root, fmt):
        p = root / fmt
        p.mkdir()
        git(p, "init", "--quiet", "--object-format="+fmt)
        git(p, "config", "core.autocrlf", "false")
        git(p, "config", "commit.gpgsign", "false")
        for i, contents in enumerate(("alpha\n", "beta\n")):
            (p / "data.txt").write_text(contents, encoding="ascii")
            git(p, "add", "-f", "data.txt")
            git(p, "commit", "--quiet", "-m", f"fixture {i}")
        return p

    try:
        with tempfile.TemporaryDirectory(prefix="bolt01-") as tmp:
            root = Path(tmp)
            ledger["git_version"] = git(root, "--version")
            ledger["bolt_version"] = git(root, "bolt", "version")
            require(ledger["bolt_version"] == "git-bolt "+VERSION, "unexpected Bolt version")
            a, b = fixture(root, "sha1"), fixture(root, "sha256")
            a_oid, b_oid = git(a, "rev-parse", "HEAD"), git(b, "rev-parse", "HEAD")
            h = digest(a)
            require(a_oid != b_oid and h == digest(b), "canonical cross-format mismatch")
            ledger["controls"]["cross_format"] = {"sha1": a_oid, "sha256": b_oid, "blake3": h}
            check(a, "HEAD", h)
            check(b, "HEAD", h)
            bad = ("1" if h[0] == "0" else "0") + h[1:]
            check(a, "HEAD", bad, 1)
            check(a, "HEAD", h, 1, "--strict")
            ledger["controls"]["wrong_pin_rejected"] = True
            ledger["controls"]["plain_strict_rejected"] = True
            # Invoke the documented legacy-compatible hook directly in the disposable fixture.
            git(a, "bolt", "__hook-post-commit")
            stamped_oid = git(a, "rev-parse", "HEAD")
            require(stamped_oid != a_oid and digest(a) == h, "stamping changed canonical identity")
            check(a, "HEAD", h, 0, "--strict")
            ledger["controls"]["stamped_strict"] = {"oid": stamped_oid, "blake3": h}
            raw = git(a, "cat-file", "commit", "HEAD")
            tree_oid = git(a, "rev-parse", "HEAD^{tree}")
            match = re.search(r"(?m)^bolt-tree blake3 " + re.escape(tree_oid) + r" ([0-9a-f]{64})$", raw)
            require(match is not None, "missing tree header")
            old = match.group(1)
            changed = ("1" if old[0] == "0" else "0") + old[1:]
            corrupt = raw[:match.start(1)] + changed + raw[match.end(1):] + "\n"
            forged = git(a, "hash-object", "-t", "commit", "-w", "--stdin", input_text=corrupt)
            check(a, forged, h, 1, "--strict")
            ledger["controls"]["corrupt_header_rejected"] = True
            shallow = root / "shallow"
            git(root, "clone", "--quiet", "--depth=1", a.as_uri(), str(shallow))
            require(git(shallow, "rev-parse", "--is-shallow-repository") == "true",
                    "shallow fixture was not shallow")
            git(shallow, "bolt", "check", "HEAD", "--no-shallow", expected=1)
            ledger["controls"]["shallow_rejected"] = True
            # A changed file and a changed commit message must change canonical identity.
            (b / "data.txt").write_text("gamma\n", encoding="ascii")
            git(b, "add", "-f", "data.txt")
            git(b, "commit", "--quiet", "--amend", "--no-edit")
            require(digest(b) != h, "file mutation did not change digest")
            git(b, "reset", "--hard", b_oid)
            git(b, "commit", "--quiet", "--amend", "-m", "changed commit metadata")
            require(digest(b) != h, "commit metadata mutation did not change digest")
            ledger["controls"]["file_and_message_mutation"] = True
            if not fixture_only:
                target = root / "snapshot"
                target.mkdir()
                git(target, "init", "--quiet")
                git(target, "fetch", "--no-tags", REMOTE, TARGET+":refs/heads/snapshot")
                git(target, "symbolic-ref", "HEAD", "refs/heads/snapshot")
                require(git(target, "rev-parse", "HEAD") == TARGET, "wrong snapshot")
                require(git(target, "rev-parse", "--is-shallow-repository") == "false", "incomplete history")
                candidate = digest(target)
                ledger["candidate_blake3"] = candidate
                ledger["snapshot_check"] = check(target, "HEAD", candidate, 0, "--verify-submodules")
                require(digest(target) == candidate, "repeat digest mismatch")
                check(target, "HEAD", ("1" if candidate[0]=="0" else "0")+candidate[1:], 1)
                ledger["snapshot_coverage"] = git(target, "bolt", "coverage")
                ledger["snapshot_fsck"] = git(target, "bolt", "fsck", "--no-shallow")
            ledger["status"] = "FIXTURE_PASS" if fixture_only else "PILOT_PASS"
    except Exception as exc:
        ledger["error"] = str(exc)
        raise
    finally:
        receipt = out / "receipt.json"
        receipt.write_text(json.dumps(ledger, sort_keys=True, indent=2)+"\n")
        (out / "receipt.sha256").write_text(sha256(receipt)+"  receipt.json\n")
        print(json.dumps({k: v for k, v in ledger.items() if k != "commands"}, sort_keys=True))

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--fixture-only", action="store_true")
    args = ap.parse_args()
    run_pilot(args.out.resolve(), args.fixture_only)
