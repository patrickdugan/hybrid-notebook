#!/usr/bin/env python3
"""Compile CompactnessHeight.lean with Lean 4.34.1 and audit all theorem axioms."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'CompactnessHeight.lean'
RECEIPT = HERE / 'formal-receipt.json'
AXIOMS_TXT = HERE / 'formal-axioms.txt'
ALLOWED_AXIOMS = {'propext', 'Classical.choice', 'Quot.sound'}

THEOREMS = [
    'CHS01.join_common_witness',
    'CHS01.join_list_common_witness',
    'CHS01.domain_proper_join',
    'CHS01.reducible_variety_join_fails',
    'CHS01.compactness_search_terminates',
    'CHS01.dovetailed_enumeration_halts',
    'CHS01.standard_truth_insufficient',
    'CHS01.mult_split',
    'CHS01.truncated_le_mul_radical',
    'CHS01.nsum_nil',
    'CHS01.nsum_cons',
    'CHS01.nsum_add',
    'CHS01.nsum_le',
    'CHS01.nsum_mul_left',
    'CHS01.nsum_swap',
    'CHS01.nsum_split_at',
    'CHS01.coprime_excess_drop',
    'CHS01.brownawell_masser_truncated_vojta',
    'CHS01.mason_stothers_abc',
    'CHS01.brownawell_masser_radical_bound',
    'CHS01.wronskian_sum_zero_invariant',
    'CHS01.subsum_escape_unbounded',
    'CHS01.char_p_frobenius_deriv_zero',
    'CHS01.hyperdet_swapUV',
    'CHS01.hyperdet_swapUW',
    'CHS01.hyperdet_gl2_u',
    'CHS01.hyperdet_gl2_v',
    'CHS01.hyperdet_gl2_w',
    'CHS01.ghz_hyperdet',
    'CHS01.w_hyperdet',
    'CHS01.rank2_eq_orbit_ghz',
    'CHS01.rank1_hyperdet_zero',
    'CHS01.rank2_hyperdet_formula',
    'CHS01.int_sq_nonneg',
    'CHS01.rank2_hyperdet_nonneg',
    'CHS01.rank2_flat_u_minor',
    'CHS01.rank2_flat_v_minor',
    'CHS01.rank2_flat_w_minor',
    'CHS01.w_tensor_not_rank2_scaled',
    'CHS01.border_rank2_tangent_family',
    'CHS01.neg_det_value',
    'CHS01.neg_det_not_rank2_scaled',
]


def resolve_lean():
    explicit = os.environ.get('CHS01_LEAN_BIN')
    if explicit:
        return [explicit]
    # Prefer elan pinned to v4.34.1 when available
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

    with tempfile.TemporaryDirectory(prefix='chs01-lean-') as td:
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
        'status': 'CHS01_FORMAL_CORE_PASS',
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
            'directedJoinLatticeAndProperness': True,
            'abstractCompactnessToTerminationMetatheorem': True,
            'brownawellMasserTruncatedVojtaMultiplicityCore': True,
            'cayleyHyperdeterminantGL2InvarianceAndWStateObstruction': True,
            'javascriptSynthesizerFormallyVerified': False,
            'firstOrderModelTheoryCompactnessBuiltFromScratch': False,
            'splittingFieldAlgebraicClosureMechanized': False,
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
