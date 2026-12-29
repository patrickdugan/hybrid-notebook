#!/usr/bin/env python3
"""Compile AsymptoticTensorBridge.lean with Lean 4.34.1 and audit all 81 theorem axioms."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'AsymptoticTensorBridge.lean'
RECEIPT = HERE / 'formal-receipt.json'
AXIOMS_TXT = HERE / 'formal-axioms.txt'
ALLOWED_AXIOMS = {'propext', 'Classical.choice', 'Quot.sound'}

THEOREMS = [
    # Group 1: Partition systems, box closure, push, prod, images, IsSimulatedBy (20)
    'CHS04.Partitions.push_apply',
    'CHS04.Partitions.prod_apply',
    'CHS04.Partitions.ext',
    'CHS04.Partitions.push_id',
    'CHS04.Partitions.push_push',
    'CHS04.Partitions.isBox_preimage',
    'CHS04.Partitions.isBox_hull',
    'CHS04.images_push',
    'CHS04.images_prod',
    'CHS04.isSimulatedBy_refl',
    'CHS04.isSimulatedBy_trans',
    'CHS04.isSimulatedBy_of_sum_fiber',
    'CHS04.isSimulatedBy_of_injective',
    'CHS04.isSimulatedBy_of_eq',
    'CHS04.isSimulatedBy_of_equiv',
    'CHS04.isSimulatedBy_graph',
    'CHS04.isSimulatedBy_push',
    'CHS04.isSimulatedBy_prod_left',
    'CHS04.isSimulatedBy_kron_comm',
    'CHS04.isSimulatedBy_kron_mono',
    # Group 2: WeightedSamples, GHZ, Bell-wire routing & entanglement swapping (15)
    'CHS04.sim_refl',
    'CHS04.sim_trans',
    'CHS04.sim_kron_mono',
    'CHS04.sim_push_mono',
    'CHS04.push_edgeWire_eq',
    'CHS04.ghz_kron_sim',
    'CHS04.ghz_sim_kron',
    'CHS04.push_ghz_le_of_inj',
    'CHS04.wire_le_wire_add_wire',
    'CHS04.wire_symm',
    'CHS04.wire_chain_3',
    'CHS04.edgeWire_le_ghz4',
    'CHS04.ghz4_le_bell_tree',
    'CHS04.ghz4_le_bell_star',
    'CHS04.push_relocate_one_bit',
    # Group 3: Exact-integer multiplicative height / LogMassLE (`MassBound`) (9)
    'CHS04.totalMass_kron',
    'CHS04.massBound_one',
    'CHS04.massBound_scale',
    'CHS04.massBound_kron',
    'CHS04.massBound_push',
    'CHS04.massBound_kron_sample',
    'CHS04.massBound_kronPow',
    'CHS04.massBound_height_dotProduct_le',
    'CHS04.massBound_image_entry_le',
    # Group 4: CHS-03 4-qubit invariants, box factorization, mutual equivalences,
    #          and strict non-simulation obstruction certificates (29)
    'CHS04.box_bit4_factorization',
    'CHS04.h4_gl2_local4',
    'CHS04.h4_w4_orbit_zero',
    'CHS04.h4_bisep_mode3_zero',
    'CHS04.h4_bisep12_34_formula',
    'CHS04.l4_bisep12_34_zero',
    'CHS04.l4_m4_n4_syzygy',
    'CHS04.l4_rank3_zero',
    'CHS04.m4_rank3_zero',
    'CHS04.n4_rank3_zero',
    'CHS04.tensor_in_own_images',
    'CHS04.ghzSample_equiv_tensorSample_GHZ4',
    'CHS04.bell12_34_wires_equiv_tensorSample',
    'CHS04.w4Sample_equiv_tensorSample_W4',
    'CHS04.image_edgeWire12_h4_zero',
    'CHS04.image_w4Sample_h4_zero',
    'CHS04.image_ghz4_fin3_quartics_zero',
    'CHS04.image_ghz4_quartics_zero',
    'CHS04.image_bell12_34_bisep_obstructions',
    'CHS04.not_ghz4_sim_edgeWire12',
    'CHS04.not_ghz4_sim_w4Sample',
    'CHS04.not_bell12_34_sim_w4Sample',
    'CHS04.not_bell12_34_sim_ghz4_fin3',
    'CHS04.not_bell12_34_sim_ghz4',
    'CHS04.not_ghz4_sim_bell12_34',
    'CHS04.not_bell13_24_sim_bell12_34',
    'CHS04.not_witnessT4_sim_ghz4_fin3',
    'CHS04.not_witnessT4_sim_bell12_34',
    'CHS04.not_witnessT4_sim_w4Sample',
    # Group 5: Tight mass-to-invariant height bounds & Kronecker-power Farey bridge (8)
    'CHS04.canonical_states_totalMass',
    'CHS04.h4_height_le_mass_sq',
    'CHS04.l4_height_le_mass_pow4',
    'CHS04.m4_height_le_mass_pow4',
    'CHS04.n4_height_le_mass_pow4',
    'CHS04.farey_distinct_gap',
    'CHS04.farey_unique_snap_within_half_gap',
    'CHS04.mass_kronPow_farey_snap_sound',
]


def resolve_lean():
    explicit = os.environ.get('CHS04_LEAN_BIN')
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

    with tempfile.TemporaryDirectory(prefix='chs04-lean-') as td:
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
        'status': 'CHS04_FORMAL_CORE_PASS',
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
            'partitionSystemsBoxClosurePushProdAndIsSimulatedBy': True,
            'weightedSamplesGhzEdgeWireAndWireTriangleInequality': True,
            'bellTreeAndStarSynthesisOfGHZ4AndOneBitRelocation': True,
            'exactIntegerLogMassLEKronPushPowAndDotProductHeightBound': True,
            'universalBit4BoxFactorizationAndMutualSampleTensorEquivalences': True,
            'strictNonSimulationObstructionsViaCHS03InvariantsH4L4M4N4': True,
            'tightMassToInvariantBoundsAndKroneckerPowerFareySoundness': True,
            'continuousRealExponentialLogMassAndNonArchimedeanValuedPoints': False,
            'pythonBridgeScriptFormallyVerifiedInLean': False,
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
