#!/usr/bin/env python3
"""Compile FourQubitInvariants.lean with Lean 4.34.1 and audit all 55 theorem axioms."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'FourQubitInvariants.lean'
RECEIPT = HERE / 'formal-receipt.json'
AXIOMS_TXT = HERE / 'formal-axioms.txt'
ALLOWED_AXIOMS = {'propext', 'Classical.choice', 'Quot.sound'}

THEOREMS = [
    'CHS03.h4_scale',
    'CHS03.h4_gl2_mode1',
    'CHS03.h4_gl2_mode2',
    'CHS03.h4_gl2_mode3',
    'CHS03.h4_gl2_mode4',
    'CHS03.h4_gl2_local4',
    'CHS03.h4_sl2_mode1',
    'CHS03.h4_sl2_mode2',
    'CHS03.h4_sl2_mode3',
    'CHS03.h4_sl2_mode4',
    'CHS03.h4_sl2_local4',
    'CHS03.h4_rank1_zero',
    'CHS03.h4_bisep_mode1_zero',
    'CHS03.h4_bisep_mode2_zero',
    'CHS03.h4_bisep_mode3_zero',
    'CHS03.h4_bisep_mode4_zero',
    'CHS03.h4_w4_zero',
    'CHS03.h4_gl2_orbit_w4_zero',
    'CHS03.h4_ghz4_one',
    'CHS03.ghz4_not_rank1_scaled',
    'CHS03.ghz4_not_bisep_mode1_scaled',
    'CHS03.ghz4_not_in_w4_gl2_orbit',
    'CHS03.h4_rank2_det_product',
    'CHS03.h4_bisep12_34_formula',
    'CHS03.det4_row0_add',
    'CHS03.det4_row1_add',
    'CHS03.det4_row2_add',
    'CHS03.det4_row3_add',
    'CHS03.det4_row0_scale',
    'CHS03.det4_row1_scale',
    'CHS03.det4_row2_scale',
    'CHS03.det4_row3_scale',
    'CHS03.det4_same_rows_01',
    'CHS03.det4_same_rows_02',
    'CHS03.det4_same_rows_03',
    'CHS03.det4_same_rows_12',
    'CHS03.det4_same_rows_13',
    'CHS03.det4_same_rows_23',
    'CHS03.det4_pick3_zero',
    'CHS03.det4_span3_zero',
    'CHS03.l4_scale',
    'CHS03.m4_scale',
    'CHS03.n4_scale',
    'CHS03.l4_m4_n4_syzygy',
    'CHS03.l4_rank3_zero',
    'CHS03.m4_rank3_zero',
    'CHS03.n4_rank3_zero',
    'CHS03.witnessT4_is_rank4',
    'CHS03.witnessT4_invariants',
    'CHS03.w4_and_ghz4_quartics_zero',
    'CHS03.bell_products_invariants',
    'CHS03.witnessT4_not_rank3_scaled',
    'CHS03.bell12_34_not_rank3_scaled',
    'CHS03.farey_distinct_gap',
    'CHS03.farey_unique_snap_within_half_gap',
]


def resolve_lean():
    explicit = os.environ.get('CHS03_LEAN_BIN')
    if explicit:
        return [explicit]
    for candidate in (Path.home() / '.elan/bin/elan.exe', Path.home() / '.elan/bin/elan'):
        if candidate.exists():
            return [str(candidate), 'run', 'leanprover/lean4:v4.34.1', 'lean']
    return ['lean']


def audit():
    lean_cmd = resolve_lean()
    ver = subprocess.run(lean_cmd + ['--version'], capture_output=True, text=True, check=True).stdout.strip()
    m_ver = re.search(r'version\s+([0-9.]+)', ver)
    m_com = re.search(r'commit\s+([0-9a-f]+)', ver)
    if not m_ver or m_ver.group(1) != '4.34.1':
        raise SystemExit(f'Expected Lean 4.34.1, got: {ver}')

    raw = SOURCE.read_bytes()
    if b'\r\n' in raw:
        raw = raw.replace(b'\r\n', b'\n')
        SOURCE.write_bytes(raw)
    src_text = raw.decode('utf-8')
    for bad in ('sorry', 'admit', 'axiom '):
        if re.search(rf'\b{bad.strip()}\b', src_text):
            raise SystemExit(f'Forbidden token {bad!r} found in {SOURCE.name}')

    with tempfile.TemporaryDirectory(prefix='chs03-lean-') as td:
        tmp = Path(td) / 'Audit.lean'
        trailer = '\n'.join(f'#print axioms {t}' for t in THEOREMS) + '\n'
        tmp.write_bytes(raw + b'\n' + trailer.encode('utf-8'))
        res = subprocess.run(lean_cmd + [str(tmp)], capture_output=True, text=True)
        if res.returncode != 0:
            raise SystemExit(f'Lean compilation failed:\n{res.stdout}\n{res.stderr}')
        if res.stderr.strip():
            raise SystemExit(f'Unexpected Lean stderr:\n{res.stderr}')
        lines = [ln.strip() for ln in res.stdout.replace('\r\n', '\n').splitlines() if ln.strip()]

    parsed = []
    used = set()
    if len(lines) != len(THEOREMS):
        raise SystemExit(f'Expected {len(THEOREMS)} axiom lines, got {len(lines)}:\n' + '\n'.join(lines))

    for expected_name, line in zip(THEOREMS, lines):
        m_none = re.fullmatch(r"'([^']+)' does not depend on any axioms", line)
        m_some = re.fullmatch(r"'([^']+)' depends on axioms: \[([^\]]*)\]", line)
        if m_none:
            name, axs = m_none.group(1), []
        elif m_some:
            name = m_some.group(1)
            axs = sorted(a.strip() for a in m_some.group(2).split(',') if a.strip())
        else:
            raise SystemExit(f'Unexpected axiom output line: {line}')
        if name != expected_name:
            raise SystemExit(f'Theorem mismatch: expected {expected_name}, got {name}')
        bad_ax = set(axs) - ALLOWED_AXIOMS
        if bad_ax:
            raise SystemExit(f'Disallowed axiom(s) {sorted(bad_ax)} in {name}')
        used.update(axs)
        parsed.append({'name': name, 'axioms': axs})

    receipt = {
        'status': 'CHS03_FORMAL_CORE_PASS',
        'compiler': {
            'version': m_ver.group(1),
            'commit': m_com.group(1) if m_com else '',
        },
        'source': SOURCE.name,
        'sourceSha256': hashlib.sha256(raw).hexdigest(),
        'theoremCount': len(parsed),
        'axiomsUsed': sorted(used),
        'theorems': parsed,
        'scope': {
            'luqueThibonH4GL2AndSL2InvarianceAll4Modes': True,
            'luqueThibonH4Rank1BiseparableW4ZeroAndGHZ4Properness': True,
            'luqueThibonH4Rank2DetProductAndBisep2x2Formula': True,
            'flatteningDeterminantsL4M4N4UniversalRank3VanishingAndSyzygy': True,
            'explicitRank4WitnessT4AndBellProductRank4LowerBounds': True,
            'fareyDenominatorSeparationAndUniqueSnapHalfGap': True,
            'javascriptDiscovererAndFloatingPointSVDFormallyVerified': False,
            'wedinSinThetaFloatingPointErrorAnalysisFormalized': False,
        },
    }
    return receipt, '\n'.join(lines) + '\n'


def main():
    receipt, axioms_text = audit()
    if sys.argv[1:] == ['--write']:
        RECEIPT.write_text(json.dumps(receipt, indent=2) + '\n', encoding='utf-8', newline='\n')
        AXIOMS_TXT.write_text(axioms_text, encoding='utf-8', newline='\n')
    elif sys.argv[1:]:
        raise SystemExit('usage: python3 formal-audit.py [--write]')
    print(json.dumps(receipt, indent=2))


if __name__ == '__main__':
    main()
