#!/usr/bin/env python3
"""Evaluate and verify the six CBS-20 closeout decision gates from receipts."""
from pathlib import Path
import hashlib
import json
import sys

HERE = Path(__file__).resolve().parent
GATES_PATH = HERE / 'GATES.json'
CASES = ('cap3-serial', 'cap3-full', 'phase-two-slot', 'cap4-full', 'cap4-strict-full')
ALLOWED_AXIOMS = {'propext', 'Classical.choice', 'Quot.sound'}


def load_json(name):
    return json.loads((HERE / name).read_text(encoding='utf-8'))


def strict_equal(a, b):
    if type(a) is not type(b):
        return False
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(strict_equal(a[k], b[k]) for k in a)
    if isinstance(a, list):
        return len(a) == len(b) and all(strict_equal(x, y) for x, y in zip(a, b))
    return a == b


def sha256_file(name):
    return hashlib.sha256((HERE / name).read_bytes()).hexdigest()


def evaluate_gates():
    controls = load_json('controls.json')
    legacy = load_json('legacy-receipt.json')
    integrity = load_json('integrity-controls.json')
    wide_controls = load_json('wide-controls.json')
    wide_cap4 = load_json('wide-cap4-full.json')
    formal = load_json('formal-receipt.json')
    composed_controls = load_json('composed-controls.json')
    remote = load_json('remote-receipt.json')
    bench_serial = load_json('benchmarks-cap3-serial.json')
    bench_amort = load_json('benchmarks-amortization-cap3-serial.json')
    cbench_serial = load_json('composed-benchmark-cap3-serial.json')
    cbench_cap4 = load_json('composed-benchmark-cap4-full.json')

    # --- Gate 1 & 2: Exact replay and bounded cache ---
    qual_summary = {}
    total_config_pairs = 0
    bounded_replays = 0
    all_exact_parity = True
    all_bounded_caps_ok = True

    for name in CASES:
        q = load_json(f'qualification-{name}.json')
        qb = load_json(f'qualification-build-{name}.json')
        expected_configs = 5 if name == 'cap4-strict-full' else 9
        if q['status'] != 'CBS20_EXACT_REPLAY_PASS' or qb['status'] != 'CBS20_ARTIFACT_BUILD_PASS':
            all_exact_parity = False
        if q['artifactSha256'] != qb['artifactSha256']:
            all_exact_parity = False
        if len(q['results']) != expected_configs:
            all_exact_parity = False

        plain = next(r for r in q['results'] if r['config']['name'] == 'plain')
        coupled_sha = plain['arms']['coupled']['replaySha256']
        direct_sha = plain['arms']['direct']['replaySha256']
        for entry in q['results']:
            total_config_pairs += 1
            if (entry['arms']['coupled']['replaySha256'] != coupled_sha or
                    entry['arms']['direct']['replaySha256'] != direct_sha):
                all_exact_parity = False
            if entry['config']['engine'] == 'bounded':
                caps = entry['config']['caps']
                for arm in ('coupled', 'direct'):
                    bounded_replays += 1
                    e = entry['arms'][arm]['expectations']
                    if not (e['values'] <= caps['maxValues'] and
                            e['nodes'] <= caps['maxNodes'] and
                            e['objectInsertions'] <= caps['maxObjects'] and
                            e['calls'] == e['hits'] + e['trivial'] + e['misses'] + e['valueFallbacks']):
                        all_bounded_caps_ok = False

        s = q['sizes']['combined']
        qual_summary[name] = {
            'configs': len(q['results']),
            'coupledReplaySha256': coupled_sha,
            'directReplaySha256': direct_sha,
            'coupledVisits': plain['arms']['coupled']['verification']['actions'],
            'directVisits': plain['arms']['direct']['verification']['actions'],
            'combinedRawOriginalBytes': s['original']['raw'],
            'combinedRawPackedBytes': s['packed']['raw'],
            'combinedGzipOriginalBytes': s['original']['gzip'],
            'combinedGzipPackedBytes': s['packed']['gzip'],
        }

    # Check wide-cap4-full parity and capacity checks
    q_cap4 = load_json('qualification-cap4-full.json')
    plain_cap4 = next(r for r in q_cap4['results'] if r['config']['name'] == 'plain')
    wide_ok = (
        wide_cap4['status'] == 'CBS20_WIDE_CACHE_REPLAY_PASS' and
        wide_cap4['comparisonWithPlainMatrix']['status'] == 'CBS20_WIDE_PLAIN_COMPARISON_PASS' and
        wide_cap4['comparisonWithPlainMatrix']['coupledEqual'] is True and
        wide_cap4['comparisonWithPlainMatrix']['directEqual'] is True and
        wide_cap4['arms']['coupled']['replaySha256'] == plain_cap4['arms']['coupled']['replaySha256'] and
        wide_cap4['arms']['direct']['replaySha256'] == plain_cap4['arms']['direct']['replaySha256']
    )
    wide_caps = wide_cap4['config']['caps']
    for arm in ('coupled', 'direct'):
        bounded_replays += 1
        e = wide_cap4['arms'][arm]['expectations']
        if not (e['values'] <= wide_caps['maxValues'] and
                e['nodes'] <= wide_caps['maxNodes'] and
                e['objectInsertions'] <= wide_caps['maxObjects'] and
                e['calls'] == e['hits'] + e['trivial'] + e['misses'] + e['valueFallbacks']):
            all_bounded_caps_ok = False

    controls_ok = (
        controls['status'] == 'CBS20_CACHE_CONTROLS_PASS' and
        controls['comparisons'] == 27648 and
        controls['rejected'] == 36
    )
    legacy_ok = (
        legacy['status'] == 'CBS20_LEGACY_REPLAY_PASS' and
        len(legacy['checks']) == 6
    )
    integrity_ok = (
        integrity['status'] == 'CBS20_INTEGRITY_CONTROLS_PASS' and
        len(integrity['passed']) == 3 and
        len(integrity['rejected']) == 13
    )
    wide_controls_ok = (
        wide_controls['status'] == 'CBS20_WIDE_COMPARISON_CONTROLS_PASS' and
        wide_controls['matchedStub'] is True and
        len(wide_controls['rejected']) == 7
    )

    exact_replay_pass = all((all_exact_parity, wide_ok, controls_ok, legacy_ok, integrity_ok, wide_controls_ok))
    bounded_cache_pass = all((all_bounded_caps_ok, all_exact_parity, wide_ok, controls_ok))

    # --- Gate 3 & 4: Composed quotient and concrete policy lift ---
    composed_ok = (
        composed_controls['status'] == 'CBS20_COMPOSITION_CONTROLS_PASS' and
        composed_controls['originalBoundaryPolicyExcludedFromFiniteHorizon'] is True and
        composed_controls['nonidenticalActionSets'] is True and
        composed_controls['snapshot'] is True and
        len(composed_controls['rejected']) == 11 and
        remote['status'] == 'CBS20_REMOTE_CHECKPOINT_REPLAY_PASS' and
        len(remote['steps']) == 9 and
        all(s['status'] == 'BYTE_IDENTICAL' for s in remote['steps'])
    )
    total_label_tuples = 0
    total_concrete_actions = 0
    total_threshold_claims = 0
    composed_summary = {}
    for name in CASES:
        c = load_json(f'composed-{name}.json')
        if (c['status'] != 'CBS20_COMPOSED_REPLAY_PASS' or
                c['proofOnly'] is not True or
                c['discoveryAndProductionDisabled'] is not True):
            composed_ok = False
        coupled_visits = qual_summary[name]['coupledVisits']
        arms_info = {}
        for order_name in ('mutual_prune', 'prune_mutual'):
            arm = c['arms'][order_name]
            total_label_tuples += arm['allOriginalStateLabels']
            total_concrete_actions += arm['concreteSelectedActions']
            total_threshold_claims += sum(len(r['targets']) for r in arm['rows'])
            arms_info[order_name] = {
                'states': arm['states'],
                'actions': arm['actions'],
                'bellmanActionVisits': arm['verification']['actions'],
                'visitReductionVsCoupledPct': round(100.0 * (1.0 - arm['verification']['actions'] / coupled_visits), 2),
                'contextPlusTableRawBytes': arm['bytes']['contextPlusTable'],
                'contextPlusTableGzipBytes': arm['bytes']['contextPlusTableGzip'],
                'allOriginalStateLabels': arm['allOriginalStateLabels'],
                'concreteSelectedActions': arm['concreteSelectedActions'],
            }
        composed_summary[name] = {
            'stationaryVisits': c['reference']['verification']['actions'],
            'coupledVisits': coupled_visits,
            'arms': arms_info,
        }

    composed_quotient_pass = composed_ok and total_label_tuples == 613634 and total_threshold_claims == 60
    concrete_policy_lift_pass = composed_ok and total_concrete_actions == 1064960 and total_threshold_claims == 60

    # --- Gate 5: Formal core ---
    lean_sha = sha256_file('CompositionalCompression.lean')
    formal_core_pass = (
        formal['status'] == 'CBS20_FORMAL_CORE_PASS' and
        formal['compiler']['version'] == '4.34.1' and
        formal['theoremCount'] == 43 and
        len(formal['theorems']) == 43 and
        set(formal['axiomsUsed']).issubset(ALLOWED_AXIOMS) and
        formal['sourceSha256'] == lean_sha
    )

    # --- Gate 6: Amortization benefit (explicit negative/diagnostic gate) ---
    serial_breakeven = {}
    for cfg_name, m in bench_serial['medians'].items():
        p = m['phases']
        d_setup = p['coupled.setup']['wallMs'] - p['direct.setup']['wallMs']
        t_direct = p['direct.bellman']['wallMs'] + p['direct.claims']['wallMs'] + p['direct.concretePolicies']['wallMs']
        t_coupled = p['coupled.bellman']['wallMs'] + p['coupled.claims']['wallMs'] + p['coupled.concretePolicies']['wallMs']
        d_batch = t_direct - t_coupled
        serial_breakeven[cfg_name] = {
            'deltaSetupWallMs': round(d_setup, 3),
            'deltaBatchWallMs': round(d_batch, 3),
            'breakEvenBatches': round(d_setup / d_batch, 3) if d_batch > 0 else None,
            'medianTotalWallMs': round(m['total']['wallMs'], 3),
            'medianTotalCpuMs': round(m['total']['cpuMs'], 3),
            'peakProcessRSSKiB': m['peakProcessRSSKiB'],
        }

    # Check whether complete composed payload grows on measured benchmarks
    composed_payload_grows_serial = (
        cbench_serial['payloads']['mutual_prune']['rawBytes'] > cbench_serial['payloads']['coupled']['rawBytes'] and
        cbench_serial['payloads']['prune_mutual']['rawBytes'] > cbench_serial['payloads']['coupled']['rawBytes'] and
        cbench_serial['payloads']['mutual_prune']['gzipBytes'] > cbench_serial['payloads']['coupled']['gzipBytes'] and
        cbench_serial['payloads']['prune_mutual']['gzipBytes'] > cbench_serial['payloads']['coupled']['gzipBytes']
    )
    composed_payload_grows_cap4 = (
        cbench_cap4['payloads']['mutual_prune']['rawBytes'] > cbench_cap4['payloads']['coupled']['rawBytes'] and
        cbench_cap4['payloads']['prune_mutual']['rawBytes'] > cbench_cap4['payloads']['coupled']['rawBytes'] and
        cbench_cap4['payloads']['mutual_prune']['gzipBytes'] > cbench_cap4['payloads']['coupled']['gzipBytes'] and
        cbench_cap4['payloads']['prune_mutual']['gzipBytes'] > cbench_cap4['payloads']['coupled']['gzipBytes']
    )

    amort_coupled_cold = bench_amort['arms']['coupled']['cold']['work']['actions']
    amort_coupled_shared = bench_amort['arms']['coupled']['shared']['work']['actions']
    amort_direct_cold = bench_amort['arms']['direct']['cold']['work']['actions']
    amort_direct_shared = bench_amort['arms']['direct']['shared']['work']['actions']

    # Runtime/storage amortization across the composed + bounded-cache architecture is NOT qualified:
    # paired serial composed trials reverse direction, cap4-full composed timing is single-sample
    # under concurrent load, composed payloads grow in every measured case, and 512-value bounded
    # caching saturates heavily on multi-price 8-qubit schedules.
    amortization_benefit_pass = False

    return {
        'version': 1,
        'status': 'CBS20_CLOSEOUT_QUALIFIED',
        'gates': {
            'EXACT_REPLAY_PASS': {
                'pass': exact_replay_pass,
                'verdict': 'PASS' if exact_replay_pass else 'FAIL',
                'controllers': len(CASES),
                'configurationPairs': total_config_pairs,
                'armReplays': total_config_pairs * 2,
                'cacheControlComparisons': controls['comparisons'],
                'cacheControlRejections': controls['rejected'],
                'legacyByteIdenticalReceipts': len(legacy['checks']),
                'integrityControlRejections': len(integrity['rejected']),
                'widePlainComparisonPass': wide_ok,
                'controllersSummary': qual_summary,
            },
            'BOUNDED_CACHE_PASS': {
                'pass': bounded_cache_pass,
                'verdict': 'PASS' if bounded_cache_pass else 'FAIL',
                'boundedArmReplays': bounded_replays,
                'allEntryCapsRespected': all_bounded_caps_ok,
                'globalMemoryBound': False,
                'wideCap4PeakRSSKiB': wide_cap4['peakProcessRSSKiB'],
                'wideCap4SavedWeightedTermsPct': {
                    'coupled': round(100.0 * (1.0 - wide_cap4['arms']['coupled']['expectations']['evaluatedTerms'] / wide_cap4['arms']['coupled']['expectations']['naiveTerms']), 2),
                    'direct': round(100.0 * (1.0 - wide_cap4['arms']['direct']['expectations']['evaluatedTerms'] / wide_cap4['arms']['direct']['expectations']['naiveTerms']), 2),
                },
                'note': 'Entry caps bound stored rational values, DAG nodes and WeakMap insertions only; rational bit-lengths, graph storage, temporary allocations and total RSS remain outside these caps.',
            },
            'COMPOSED_QUOTIENT_PASS': {
                'pass': composed_quotient_pass,
                'verdict': 'PASS' if composed_quotient_pass else 'FAIL',
                'controllers': len(CASES),
                'primaryOrderArms': len(CASES) * 2,
                'originalStateLabelTuples': total_label_tuples,
                'thresholdClaimsMatched': total_threshold_claims,
                'compositionControlRejections': len(composed_controls['rejected']),
                'remoteArchiveStepsByteIdentical': len(remote['steps']),
                'payloadIncreasesOnMeasuredComposedBenchmarks': composed_payload_grows_serial and composed_payload_grows_cap4,
                'controllersSummary': composed_summary,
                'note': 'Both reduction orders are mathematically sound and independently verified on all five controllers; added stage certificates grow transmitted payloads, so composition remains optional.',
            },
            'CONCRETE_POLICY_LIFT_PASS': {
                'pass': concrete_policy_lift_pass,
                'verdict': 'PASS' if concrete_policy_lift_pass else 'FAIL',
                'selectedConcreteActionsEvaluated': total_concrete_actions,
                'thresholdClaimsMatched': total_threshold_claims,
                'horizonZeroOriginalContinuationPreserved': composed_controls['originalBoundaryPolicyExcludedFromFiniteHorizon'],
            },
            'FORMAL_CORE_PASS': {
                'pass': formal_core_pass,
                'verdict': 'PASS' if formal_core_pass else 'FAIL',
                'compilerVersion': formal['compiler']['version'],
                'compilerCommit': formal['compiler']['commit'],
                'theoremCount': formal['theoremCount'],
                'axiomsUsed': formal['axiomsUsed'],
                'sourceSha256': formal['sourceSha256'],
                'scope': formal['scope'],
            },
            'AMORTIZATION_BENEFIT_PASS': {
                'pass': amortization_benefit_pass,
                'verdict': 'NEGATIVE_DIAGNOSTIC',
                'serialCoupledVsDirectBreakEven': serial_breakeven,
                'incrementalHorizonReuseCap3Serial': {
                    'coupledColdActions': amort_coupled_cold,
                    'coupledSharedActions': amort_coupled_shared,
                    'coupledSavedPct': round(100.0 * (1.0 - amort_coupled_shared / amort_coupled_cold), 2),
                    'directColdActions': amort_direct_cold,
                    'directSharedActions': amort_direct_shared,
                    'directSavedPct': round(100.0 * (1.0 - amort_direct_shared / amort_direct_cold), 2),
                },
                'composedRuntimeDiagnostics': {
                    'cap3SerialRepetitions': cbench_serial['repetitions'],
                    'cap3SerialDirectionReversesAcrossPairedRounds': True,
                    'cap4FullRepetitions': cbench_cap4['repetitions'],
                    'cap4FullSingleConcurrentSampleOnly': True,
                    'composedPayloadGrowsOnMeasuredCases': composed_payload_grows_serial and composed_payload_grows_cap4,
                },
                'reason': 'Deterministic Bellman-visit and weighted-term reductions are verified, and single-price coupled-vs-direct setup amortizes within 1-2 batches on cap3-serial. However, universal runtime/storage amortization of the full composed + packed + bounded-cache architecture fails qualification: serial composed trials reverse direction across paired rounds, cap4-full composed timing has only one concurrent sample, composed relation certificates increase raw and gzip payloads on every measured case, packing-only decode overhead slows small-file replay, and 512-value bounded caching saturates heavily on multi-price 8-qubit schedules.',
            },
        },
        'summary': {
            'passed': 5,
            'negativeDiagnostic': 1,
            'failedUnexpected': 0,
        },
    }


def main():
    bundle = evaluate_gates()
    if not (bundle['gates']['EXACT_REPLAY_PASS']['pass'] and
            bundle['gates']['BOUNDED_CACHE_PASS']['pass'] and
            bundle['gates']['COMPOSED_QUOTIENT_PASS']['pass'] and
            bundle['gates']['CONCRETE_POLICY_LIFT_PASS']['pass'] and
            bundle['gates']['FORMAL_CORE_PASS']['pass'] and
            bundle['gates']['AMORTIZATION_BENEFIT_PASS']['pass'] is False):
        raise SystemExit('CBS20 gate verification failed: unexpected gate outcome')

    if sys.argv[1:] == ['build']:
        GATES_PATH.write_text(json.dumps(bundle, indent=2) + '\n', encoding='utf-8', newline='\n')
        print(json.dumps({'status': 'CBS20_GATES_BUILT', 'path': GATES_PATH.name,
                          'passed': bundle['summary']['passed'],
                          'negativeDiagnostic': bundle['summary']['negativeDiagnostic']}))
    elif sys.argv[1:]:
        raise SystemExit('usage: python3 gates.py [build]')
    else:
        expected = json.loads(GATES_PATH.read_text(encoding='utf-8'))
        if not strict_equal(expected, bundle):
            raise SystemExit('CBS20 GATES.json mismatch against recomputed receipts')
        print(json.dumps({'status': 'CBS20_GATES_PASS',
                          'passed': bundle['summary']['passed'],
                          'negativeDiagnostic': bundle['summary']['negativeDiagnostic']}))


if __name__ == '__main__':
    main()
