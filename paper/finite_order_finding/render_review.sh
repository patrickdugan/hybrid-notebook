#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
out="${1:-review-output}"
mkdir -p "$out"
pandoc MANUSCRIPT.md --from=markdown --to=html5 --standalone --metadata pagetitle="Hybrid Notebook: review draft v0.5" --css=review.css --resource-path=. --embed-resources -o "$out/manuscript.html"
weasyprint "$out/manuscript.html" "$out/hybrid-notebook-review-v05.pdf"
sha256sum "$out/manuscript.html" "$out/hybrid-notebook-review-v05.pdf"
