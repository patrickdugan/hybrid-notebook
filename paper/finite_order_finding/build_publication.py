#!/usr/bin/env python3
"""Build a review-only LaTeX/PDF from the audited Markdown; no network or QPU."""
import argparse
import json
import posixpath
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
REPO = 'https://github.com/patrickdugan/hybrid-notebook/blob/'


def prepare(source, ref):
    if not re.fullmatch(r'[0-9a-f]{40}', ref):
        raise ValueError('source ref must be a full Git commit SHA')
    match = re.fullmatch(r'# ([^\n]+)\n\n(.*?)\n\n## Abstract\n\n(.*?)\n\n(## 1\. Introduction\n.*)', source, re.S)
    if not match:
        raise ValueError('unexpected manuscript front matter')
    title, note, abstract, body = match.groups()
    # Keep the source's manual citation numbers and the audited table cells.
    body = re.sub(r'^## \d+\. ', '## ', body, flags=re.M)
    body = re.sub(r'^## (.+)$', r'# \1', body, flags=re.M)
    body = re.sub(r'^### (.+)$', r'## \1', body, flags=re.M)
    body = re.sub(r'^# (Data and code availability|References)$', r'# \1 {.unnumbered}', body, flags=re.M)
    body = re.sub(r'^<!-- (?:BEGIN|END) EVIDENCE TABLES -->\n?', '', body, flags=re.M)
    pattern = r'^## Table (\d+)\. ([^\n]+)\n\n((?:\|[^\n]+\n)+)'
    widths = {1: [20, 8, 12, 15, 45], 2: [18, 10, 10, 9, 13, 12, 28],
              3: [16, 10, 10, 13, 12, 27, 12], 4: [12, 33, 13, 28, 14],
              5: [10, 19, 18, 17, 18, 18]}

    def table(m):
        rows = m[3].splitlines()
        old = rows[1].strip('|').split('|')
        spec = widths[int(m[1])]
        if len(old) != len(spec):
            raise ValueError('table column count changed')
        rows[1] = '|' + '|'.join(
            (':' if cell.startswith(':') else '') + '-' * (w - cell.count(':')) +
            (':' if cell.endswith(':') else '') for cell, w in zip(old, spec)) + '|'
        return '\n'.join(rows) + '\n\n: ' + m[2] + '\n'

    body, tables = re.subn(pattern, table, body, flags=re.M)
    if tables != 5:
        raise ValueError(f'expected five audited tables, found {tables}')

    def link(m):
        target = m[1]
        if target.startswith(('https://', 'http://', '#', 'mailto:')):
            return m[0]
        path = posixpath.normpath(posixpath.join('paper/finite_order_finding', target))
        if path.startswith('../') or path.startswith('/'):
            raise ValueError('link escapes repository: ' + target)
        return '](' + REPO + ref + '/' + path + ')'

    body = re.sub(r'\]\(([^)\s]+)\)', link, body)
    front = {'title': title, 'subtitle': 'Review draft (author and release declarations pending)',
             'date': 'December 8, 2026', 'abstract': abstract, 'lang': 'en'}
    # The working-version note stays in the review draft; no authors are inferred.
    return '\n'.join(['---', *(f'{k}: {json.dumps(v, ensure_ascii=False)}' for k, v in front.items()),
                      '---', '', note, '', 'Source commit for this rendering: `' + ref + '`.', '', body])


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--tex-only', action='store_true')
    args = parser.parse_args()
    dirty = subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=no'], cwd=ROOT, text=True).strip()
    if dirty:
        raise SystemExit('tracked working tree is dirty; commit source before rendering')
    ref = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    source = prepare((HERE / 'MANUSCRIPT.md').read_text(encoding='utf-8'), ref)
    md = out / 'publication.md'
    md.write_text(source, encoding='utf-8')
    subprocess.run(['pandoc', str(md), '--from=markdown+pipe_tables+tex_math_dollars', '--to=latex',
                    '--standalone', '--number-sections', '-V', 'documentclass=article',
                    '-V', 'papersize=a4', '-V', 'geometry:margin=22mm', '-V', 'fontsize=10pt',
                    '-V', 'colorlinks=true', '-V', 'linkcolor=blue', '-V', 'urlcolor=blue',
                    '-o', str(out / 'manuscript.tex')], check=True)
    if args.tex_only:
        return
    for _ in range(2):
        subprocess.run(['pdflatex', '-halt-on-error', '-interaction=nonstopmode', '-file-line-error', 'manuscript.tex'], cwd=out, check=True)
    log = (out / 'manuscript.log').read_text(encoding='utf-8', errors='replace')
    if 'Missing character:' in log:
        raise SystemExit('missing PDF character: inspect manuscript.log')
    widths = [float(s) for s in re.findall(r'Overfull \\hbox \(([\d.]+)pt too wide\)', log)]
    if any(x > 2 for x in widths):
        raise SystemExit('overfull LaTeX line >2 pt: inspect manuscript.log')
    print(json.dumps({'source_ref': ref, 'tables': 5, 'pdf': str(out / 'manuscript.pdf'),
                      'maximum_overfull_hbox_pt': max(widths, default=0)}))


if __name__ == '__main__':
    run()
