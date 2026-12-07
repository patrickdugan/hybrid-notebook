# BOLT-01: canonical research provenance pilot

Status: prepared; results require execution. No global hooks, no protected data, no production policy change. The public repository's default branch is an initial LICENSE commit. AGENTS.md was requested on main and the target snapshot; both returned HTTP 404. This branch starts from main and independently fetches the exact public IX-44 snapshot.

## Frozen inputs
- Target: https://github.com/patrickdugan/hybrid-notebook/tree/5f7bd2782dc135909290316853ee44cb9f995fe0
- Tool: crates.io git-bolt = 1.2.1, locked Cargo dependencies. Record installed version. The upstream README reviewed at https://github.com/servil-software-factory/git-bolt/blob/6a3b64d48e7f629fcc4c0f35a63ae938ff477f3e/README.md describes this release; that source tree identifies itself as 1.2.1+dev and is not the release build.
- Canonical model: https://github.com/servil-software-factory/git-bolt/blob/6a3b64d48e7f629fcc4c0f35a63ae938ff477f3e/SPEC.md
- Threat boundaries: https://github.com/servil-software-factory/git-bolt/blob/6a3b64d48e7f629fcc4c0f35a63ae938ff477f3e/SECURITY.md

## Execute
On a disposable Linux or WSL2 environment with stable Rust (edition 2024), Python 3, and Git supporting SHA-256 object format:
```sh
cargo install git-bolt --version '=1.2.1' --locked
export PATH="$HOME/.cargo/bin:$PATH"
python3 research/provenance/bolt01/pilot.py --out /tmp/bolt01-receipt
(cd /tmp/bolt01-receipt && sha256sum -c receipt.sha256)
```
Use a new output directory every run. Optional --fixture-only omits remote fetch. The script never enables global or local automatic hooks; it calls the documented manual post-commit entry point only inside a disposable synthetic fixture. Git 2.56+ is required for the native enable command; explicit read commands and direct hook invocation are the legacy path to test. Network access is needed for installation and the full public snapshot. CPU only.

## Advancement gates
1. Independently construct two equivalent two-commit SHA-1/SHA-256 histories, compare native OIDs and canonical IDs.
2. Correct explicit pins succeed, wrong pins and strict verification of a plain commit fail.
3. A manually stamped disposable commit changes the native OID but preserves canonical identity; strict verification succeeds.
4. A synthetic corrupted bolt-tree header fails verification; a deliberately shallow clone fails --no-shallow.
5. File and commit-message mutations change the canonical ID.
6. Fetch the fixed IX-44 OID into an isolated full-history repository, compute candidate digest twice, verify the same digest and reject an incorrect one. Archive coverage, submodule report and full fsck.
7. Archive the command ledger with stdout, stderr, return code and elapsed seconds; checksum the receipt. A completed successful run emits PILOT_PASS; a fixture-only success is FIXTURE_PASS. No success on skipped or failed controls.

## Interpretation
The candidate digest derives from a single fetched copy. It is an integrity commitment, not an independently authenticated provenance claim. A separately trusted offline copy or signed attestation must agree before promotion. Git Bolt binds Git objects, not externally referenced LFS/checkpoint bytes. Submodule assertions require independent checks; inspect reported coverage. A valid unsigned digest is not author authentication or proof of CI execution. A receipt checksum detects damage when its expected value is trusted. The native Git OID is retained for clickable GitHub references; attestations should also bind repository, target OID, canonical profile, artifact hashes, test claim and signer identity. Never use a self-reported success as the trust root.

The first pilot uses no external merge bot, native hook installation, global policy change, signature scheme, or secrets. Git Signet advertises a pre-1.0 BLINCS construction and explicitly warns against production use. Before integration: independently review its security assumptions and wire formats, compare against standardized ML-DSA/SLH-DSA attestations, and inspect the Lean canonical DAG proof assumptions separately from Rust conformance.

## Preparation receipt
Local runtime: Git 2.47.3; SHA-256 repository initialization succeeded; Rust/Cargo/git-bolt absent; DNS for github.com failed (Could not resolve host: github.com). Local BLAKE3 execution blocked. Use hosted read-only CI to obtain actual results; no results fabricated here.
