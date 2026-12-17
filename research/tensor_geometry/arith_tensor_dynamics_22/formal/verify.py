"""Check ATD.lean and audit the axioms used by every named theorem."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile


def run(cmd, *, env=None):
    p = subprocess.run(cmd, text=True, encoding="utf-8", errors="replace",
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env)
    if p.stdout:
        print(p.stdout, end="")
    p.check_returncode()
    return p.stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--packages", type=Path,
                        help="offline path to a prebuilt and pinned Lake packages directory")
    parser.add_argument("--lean", default="lean", help="Lean executable in offline mode")
    parser.add_argument("--receipt", type=Path, help="write a portable verification receipt")
    args = parser.parse_args()
    receipt = args.receipt.resolve() if args.receipt else None
    packages = args.packages.resolve() if args.packages else None
    os.chdir(Path(__file__).resolve().parent)
    names = re.findall(r"^theorem (\w+)", Path("ATD.lean").read_text(encoding="utf-8"), re.M)
    if not names:
        raise RuntimeError("No named theorems found")
    env = os.environ.copy()
    with tempfile.TemporaryDirectory() as temp:
        if packages:
            paths = [temp]
            for dep in json.loads(Path("lake-manifest.json").read_text(encoding="utf-8"))["packages"]:
                folder = packages / dep["name"]
                actual = subprocess.check_output(["git", "-C", str(folder), "rev-parse", "HEAD"],
                                                 text=True).strip()
                if actual != dep["rev"]:
                    raise RuntimeError(f"Revision mismatch for {dep['name']}")
                paths.append(str(folder / ".lake" / "build" / "lib" / "lean"))
            env["LEAN_PATH"] = os.pathsep.join(paths)
            lean = [args.lean]
        else:
            run(["lake", "exe", "cache", "get"])
            run(["lake", "build", "ATD"])
            lean = ["lake", "env", "lean"]
        version = run(lean + ["--version"], env=env)
        pinned = Path("lean-toolchain").read_text().strip().split(":v")[-1]
        if f"version {pinned}," not in version:
            raise RuntimeError("Lean version differs from lean-toolchain")
        if packages:
            run(lean + ["-DwarningAsError=true", "-o", str(Path(temp) / "ATD.olean"),
                        "ATD.lean"], env=env)
        audit = Path(temp) / "Audit.lean"
        audit.write_text("import ATD\n" + "".join(f"#print axioms ATD.{n}\n" for n in names),
                         encoding="utf-8")
        report = run(lean + ["-DwarningAsError=true", str(audit)], env=env)
    accepted = {"propext", "Classical.choice", "Quot.sound"}
    proved = {}
    for name in names:
        match = re.search(r"'ATD\." + re.escape(name) +
                          r"' depends on axioms:\s*\[([^\]]*)\]", report)
        if not match or not {x.strip() for x in match.group(1).split(",")} <= accepted:
            raise RuntimeError("Unexpected axiom report for " + name)
        proved["ATD." + name] = sorted(x.strip() for x in match.group(1).split(","))
    if receipt:
        files = ["ATD.lean", "verify.py", "lean-toolchain", "lake-manifest.json", "lakefile.toml"]
        hashes = {f: hashlib.sha256(Path(f).read_text(encoding="utf-8").encode("utf-8")).hexdigest()
                  for f in files}
        record = {"lean": pinned, "sha256_LF": hashes, "axioms": proved}
        receipt.write_text(json.dumps(record, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Checked {len(names)} theorems and their axiom reports.")


if __name__ == "__main__":
    main()
