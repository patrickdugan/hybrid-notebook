#!/usr/bin/env bash
set -euo pipefail

checkout_source=$1
archive_dir=$2
expected=0177c8a4b8ecb4732bec5f3c0072473ebd928463
p=research/dyadic_observables/ix44_cumulative_admission
base=$(mktemp -d /tmp/ix44b-execution.XXXXXX)
mkdir "$archive_dir"

export CUDA_VISIBLE_DEVICES="" HIP_VISIBLE_DEVICES="" ROCR_VISIBLE_DEVICES=""
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
git -c safe.directory="$checkout_source" clone --no-local "$checkout_source" "$base/source"
cd "$base/source"
test "$(git rev-parse HEAD)" = "$expected"
test -z "$(git status --porcelain)"

cpu=$(python -c 'import os; print(min(os.sched_getaffinity(0)))')
{
  printf 'wsl_distribution=%s\n' "${WSL_DISTRO_NAME:-unknown}"
  printf 'pinned_cpu=%s\n' "$cpu"
  printf 'address_space_limit_kib=%s\n' 6291456
  printf 'source_commit=%s\n' "$expected"
  printf 'compiler='; g++ -dumpfullversion
  python --version
  uname -sr
  cat /etc/os-release
  /usr/bin/time --version | sed -n '1p'
  /usr/bin/timeout --version | sed -n '1p'
  dpkg-query -W libboost-dev
} > "$base/launcher-environment.txt"

run_phase() {
  local name=$1
  shift
  local status=0
  (
    ulimit -v 6291456
    exec taskset -c "$cpu" /usr/bin/time -v -o "$base/$name.time" python "$p/local_agent.py" "$@"
  ) >"$base/$name.stdout" 2>"$base/$name.stderr" || status=$?
  printf '%s %s\n' "$name" "$status" | tee -a "$base/phase-status.txt"
  return "$status"
}

overall=0
if run_phase self-check --self-check; then
  run_phase historical --mode historical --out "$base/historical" || overall=$?
  run_phase fresh --mode fresh --out "$base/fresh" || overall=$?
else
  overall=$?
fi
git status --porcelain > "$base/worktree-after.txt"
for mode in historical fresh; do
  if [[ -d "$base/$mode" ]]; then
    tar -C "$base" -czf "$archive_dir/$mode-raw.tar.gz" "$mode"
    for file in environment.json source_hashes.json controls.txt policy.json policy.sha256 local_verdict.json lscpu.txt confirm/summary.json; do
      if [[ -f "$base/$mode/$file" ]]; then
        mkdir -p "$archive_dir/$mode/$(dirname "$file")"
        cp "$base/$mode/$file" "$archive_dir/$mode/$file"
      fi
    done
  fi
done
cp "$base/launcher-environment.txt" "$base/phase-status.txt" "$base/worktree-after.txt" "$archive_dir/"
cp "$base"/*.stdout "$base"/*.stderr "$base"/*.time "$archive_dir/"
(
  cd "$archive_dir"
  sha256sum ./*-raw.tar.gz > raw-archives.sha256
) || true
printf 'Linux output preserved at %s\n' "$base"
exit "$overall"
