#!/usr/bin/env python3
"""Compile IdealDiscovery.lean with Lean 4.34.1 and audit all 46 theorem axioms."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'IdealDiscovery.lean'
RECEIPT = HERE / 'formal-receipt.json'
AXIOMS_TXT = HERE / 'formal-axioms.txt'
ALLOWED_AXIOMS = {'propext', 'Classical.choice', 'Quot.sound'}

THEOREMS = [
    'CHS02.dotProd_allZero_left',
    'CHS02.dotProd_scale_left',
    'CHS02.dotProd_add_left',
    'CHS02.kernel_sound_on_witnesses',
    'CHS02.kernel_proper_of_ambient_witness',
    'CHS02.kernel_monotone_witness_add',
    'CHS02.false_locus_eliminated_by_counterexample',
    'CHS02.kernel_scale_closed',
    'CHS02.kernel_add_closed',
    'CHS02.discovered_product_join_proper',
    'CHS02.mod_full_rank_implies_int_kernel_zero',
    'CHS02.int_sq_nonneg',
    'CHS02.binCubicDisc_scale',
    'CHS02.binary_cubic_waring1_disc_zero',
    'CHS02.binary_cubic_tangent_disc_zero',
    'CHS02.binary_cubic_waring2_disc',
    'CHS02.binary_cubic_waring2_disc_nonpos',
    'CHS02.binary_cubic_catalecticant_zero_of_deg',
    'CHS02.binary_cubic_x2y_not_waring2_scaled',
    'CHS02.binary_cubic_pos_disc_not_waring2_scaled',
    'CHS02.binary_cubic_border_waring2_family',
    'CHS02.symmetric_hyperdet_eq_binary_cubic_disc',
    'CHS02.mat3_sub_self',
    'CHS02.mat3_mul_assoc',
    'CHS02.mat3_mul_id',
    'CHS02.mat3_id_mul',
    'CHS02.mat3_mul_scale',
    'CHS02.mat3_scale_mul',
    'CHS02.mat3_scale_sub',
    'CHS02.mat3_scale_mul_scale',
    'CHS02.mat3_mul_adj',
    'CHS02.mat3_adj_mul_self',
    'CHS02.mat3_adj_mul',
    'CHS02.mat3_adj_diag',
    'CHS02.mat3_diag_comm',
    'CHS02.mat3_adj_scale',
    'CHS02.strassen_rank3_commutator_zero',
    'CHS02.strassen_comm_homog4',
    'CHS02.strassen_rank4_witness_is_rank4',
    'CHS02.strassen_rank4_witness_comm_nonzero',
    'CHS02.strassen_rank4_witness_not_rank3_scaled',
    'CHS02.strassen_rank4_witness_full_flattening_ranks',
    'CHS02.linear_dep_forces_wronskian3_zero',
    'CHS02.pair_subsum_forces_wronskian3_zero',
    'CHS02.aronhold_hesse_pencil_formula',
    'CHS02.aronhold_fermat_zero_and_hesse_proper',
]


def resolve_lean():
    explicit = os.environ.get('CHS02_LEAN_BIN')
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

    with tempfile.TemporaryDirectory(prefix='chs02-lean-') as td:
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
        'status': 'CHS02_FORMAL_CORE_PASS',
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
            'macaulayKernelSoundnessAndActiveCEGISRefinement': True,
            'modularFullRankCertificatePadicDescent': True,
            'binaryCubicDiscriminantWaringObstructionAndCayleyBridge': True,
            'strassen3x3x3Rank3CommutatorZeroAndRank4FullFlatteningWitness': True,
            'vojtaLinearDependenceToWronskianAndAronholdHessePencil': True,
            'javascriptDiscovererFormallyVerified': False,
            'generalZariskiNullstellensatzFormalized': False,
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
