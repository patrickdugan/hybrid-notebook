#!/usr/bin/env python3
"""Deterministic end-to-end verification suite for CHS-04 (`chs04_bridge.py`)."""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
RECEIPT = HERE / 'receipt.json'

sys.path.insert(0, str(HERE))
import chs04_bridge as bridge  # noqa: E402


def main():
    suite = bridge.run_chs04_suite()
    checks = 0

    def check(cond: bool, msg: str) -> None:
        nonlocal checks
        checks += 1
        if not cond:
            raise AssertionError(f'CHS-04 assertion failed ({checks}): {msg}')

    # 1. Canonical 4-qubit invariants, syzygy, and tight mass bounds
    can = suite['canonicalInvariantsAndTightMassBounds']
    check(can['GHZ4']['H4'] == 1 and can['GHZ4']['L4'] == 0 and can['GHZ4']['M4'] == 0 and can['GHZ4']['N4'] == 0,
          'GHZ4 fingerprint (1,0,0,0)')
    check(can['GHZ4']['totalMass'] == 2 and can['GHZ4']['h4TightnessRatio'] == 1.0,
          'GHZ4 mass=2 saturates 4*|H4| <= B^2 exactly')
    check(can['Bell12_34']['H4'] == 2 and can['Bell12_34']['L4'] == 0 and can['Bell12_34']['M4'] == 1 and can['Bell12_34']['N4'] == 1,
          'Bell12_34 fingerprint (2,0,1,1)')
    check(can['Bell12_34']['totalMass'] == 4 and can['Bell12_34']['m4TightnessRatio'] == 1.0 and can['Bell12_34']['n4TightnessRatio'] == 1.0,
          'Bell12_34 mass=4 saturates 256*|M4|, 256*|N4| <= B^4 exactly')
    check(can['Bell13_24']['L4'] == 1 and can['Bell13_24']['l4TightnessRatio'] == 1.0,
          'Bell13_24 saturates 256*|L4| <= B^4 exactly')
    check(can['Bell14_23']['L4'] == -1 and can['Bell14_23']['M4'] == -1 and can['Bell14_23']['N4'] == 0,
          'Bell14_23 fingerprint (2,-1,-1,0)')
    check(can['W4']['H4'] == 0 and can['W4']['L4'] == 0 and can['W4']['M4'] == 0 and can['W4']['N4'] == 0 and can['W4']['totalMass'] == 4,
          'W4 fingerprint (0,0,0,0) and mass=4')
    check(can['T4']['H4'] == -1 and can['T4']['L4'] == -1 and can['T4']['M4'] == 1 and can['T4']['N4'] == 2 and can['T4']['totalMass'] == 8,
          'T4 fingerprint (-1,-1,1,2) and mass=8')
    check(all(v['syzygyLMinusMPlusNZero'] and v['h4Bound4AbsLeB2'] for v in can.values()),
          'All canonical states satisfy L4 - M4 + N4 = 0 and tight mass bounds')

    # 2. Routing, GHZ synthesis, relocation, and mutual equivalences
    rt = suite['routingAndSimulationWitnesses']
    for key in ('wireTriangleInequality', 'wireTwoHopChain', 'ghz4FromBellTree', 'ghz4FromBellStar'):
        check(rt[key]['witness']['certified'] is True, f'{key} injective witness certified')
        check(rt[key]['boxLift']['allExact'] is True and rt[key]['boxLift']['boxesChecked'] == 24,
              f'{key} box-hull lift matched 24/24 exact 16-amplitude vectors')
    check(len(rt['allSixSingleWiresLeGHZ4']) == 6 and all(w['certified'] for w in rt['allSixSingleWiresLeGHZ4'].values()),
          'All 6 single Bell wires certified <= GHZ4')
    check(rt['partyRelocationOneEbit']['W4_move_p4_to_p5']['certified'] is True,
          'W4 single-qubit relocation via 1 ebit certified')
    check(rt['partyRelocationOneEbit']['GHZ4_move_p4_to_p5']['certified'] is True,
          'GHZ4 single-qubit relocation via 1 ebit certified')
    for st in ('GHZ4', 'Bell12_34', 'W4'):
        check(rt['mutualSampleTensorEquivalences'][st]['forward']['certified'] is True,
              f'{st} sample -> tensorSample certified')
        check(rt['mutualSampleTensorEquivalences'][st]['backward']['certified'] is True,
              f'{st} tensorSample -> sample certified')

    # 3. Exhaustive factorized box-image obstruction audit (200,704 boxes)
    ex = suite['exhaustiveBoxImageObstructions']
    check(ex['totalFactorizedBoxesAudited'] == 200704, 'Exactly 200,704 factorized boxes audited')
    check(ex['edgeWire12']['allH4Zero'] is True and ex['edgeWire12']['maxAbsH4'] == 0,
          'All 4,096 edgeWire12 boxes satisfy H4 = 0')
    check(ex['GHZ4']['allQuarticsZero'] is True and ex['GHZ4']['achievedH4Spectrum'] == [-1, 0, 1] and ex['GHZ4']['containsCanonicalGHZ4'] is True,
          'All 65,536 GHZ4 boxes satisfy L4 = M4 = N4 = 0 with H4 in {-1, 0, 1}')
    check(ex['W4']['allH4Zero'] is True and ex['W4']['allQuarticsZero'] is True and ex['W4']['containsCanonicalW4'] is True,
          'All 65,536 W4 boxes satisfy H4 = L4 = M4 = N4 = 0')
    check(ex['Bell12_34']['allL4Zero'] is True and ex['Bell12_34']['allH4Even'] is True and ex['Bell12_34']['allCornerMinorZero'] is True,
          'All 65,536 Bell12_34 boxes satisfy L4 = 0, H4 even, corner minor = 0')
    check(ex['Bell12_34']['achievedH4Spectrum'] == [-2, 0, 2] and ex['Bell12_34']['achievedM4Spectrum'] == [0, 1] and ex['Bell12_34']['containsCanonicalBell12_34'] is True,
          'Bell12_34 box spectrum H4 in {-2,0,2}, M4 in {0,1}')

    # 4. Kronecker powers n=1..4, LogMassLE, dot-product bound, & Farey snapping
    kf = suite['kroneckerPowerLogMassAndFareyBridge']
    expected_base = {'GHZ4': 2, 'Bell12_34': 4, 'W4': 4, 'T4': 8}
    total_dot_trials = 0
    total_farey_safe_trials = 0
    total_farey_safe_recoveries = 0
    total_farey_beyond_breakdowns = 0
    for st, B in expected_base.items():
        rows = kf[st]
        check(len(rows) == 4, f'{st} has Kronecker powers n=1..4')
        for idx, row in enumerate(rows, start=1):
            check(row['n'] == idx, f'{st} row index matches n={idx}')
            check(row['exactMass'] == B ** idx and row['massExactMatch'] is True,
                  f'{st}^(x{idx}) exact mass == {B}^{idx} == {B**idx}')
            check(row['dotProductAllWithinBound'] is True,
                  f'{st}^(x{idx}) height_dotProduct_le satisfied on 100% of trials')
            check(row['fareySafeRecoveries'] == row['fareySafeTrials'] and row['fareySafeTrials'] >= 1,
                  f'{st}^(x{idx}) 100% exact Farey recovery strictly inside certified half-gap')
            check(row['fareyBeyondMediantBreakdowns'] == row['fareySafeTrials'],
                  f'{st}^(x{idx}) 100% sharpness breakdown past closest Farey mediant')
            total_dot_trials += row['dotProductTrials']
            total_farey_safe_trials += row['fareySafeTrials']
            total_farey_safe_recoveries += row['fareySafeRecoveries']
            total_farey_beyond_breakdowns += row['fareyBeyondMediantBreakdowns']

    receipt = {
        'status': 'CHS04_AUDIT_PASS',
        'version': 1,
        'assertionsPassed': checks,
        'suite': suite,
        'summary': {
            'canonicalStatesAudited': len(can),
            'routingWitnessesCertified': 4 + 6 + 2,
            'mutualEquivalencesCertified': 3,
            'boxLiftChecksExact': 96,
            'exhaustiveFactorizedBoxesAudited': ex['totalFactorizedBoxesAudited'],
            'kroneckerPowerOrders': [1, 2, 3, 4],
            'maxExactKroneckerMassVerified': kf['T4'][3]['exactMass'],
            'dotProductStressTrialsPassed': total_dot_trials,
            'fareySafeRecoveries': f'{total_farey_safe_recoveries}/{total_farey_safe_trials}',
            'fareyBeyondMediantBreakdowns': f'{total_farey_beyond_breakdowns}/{total_farey_safe_trials}',
        },
    }

    payload = json.dumps(receipt, indent=2) + '\n'
    if sys.argv[1:] == ['--write']:
        RECEIPT.write_text(payload, encoding='utf-8', newline='\n')
    elif sys.argv[1:]:
        raise SystemExit('usage: python3 audit.py [--write]')
    sys.stdout.write(payload)


if __name__ == '__main__':
    main()
