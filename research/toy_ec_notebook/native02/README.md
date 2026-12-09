# TOY-EC-NATIVE02 — precision and topology tradeoff

This fixed seven-point synthetic example has no configurable curve, production key, external ciphertext, hardware client or circuit export. The prior four-qubit native implementation preserved the full ideal distribution but exceeded the inherited resource screen. This follow-up tests fewer phase bits and topology-aware finite synthesis while preserving the original public coordinate encoding.

## Prospective comparison

Use 3, 4 and 5 phase bits per estimate (6, 8, 10 measured control bits), four abstract connected four-site graphs (path-end, path-inner, star with control at center, star with work at center), and two policies. The first reuses the frozen NATIVE01 weighted synthesis. The second uses 27 positive/negative-controlled reversible primitives on the same three-bit work labels, with isolated controlled-primitive CZ counts on the specified graph as heuristic weights. The exact finite shortest-path search covers only the eight work labels. The heuristic is charged for selection purposes and is not an optimal native synthesis claim. The actual full circuits are independently compiled at three fixed seeds; every controlled-oracle matrix column and every final histogram must agree with the original ideal reference. No hidden exponent encoding, change to point labels or key search.

The diagnostic compares 24 universal graph/policy/precision settings across all six synthetic public keys, 432 compilation and marginal replay trials. The CPU advancement screen requires every key to have at most 500 CZ, conservative depth at most 2500, and ideal verified recovery at least 65%. The precision screen was frozen from independent reference calculations before native outcomes. It is a finite quality threshold, not a hardware success prediction. Select one setting across the roster; retain every trial and the failed screen. The fixed graph labels specify control placement, so graph and placement effects are not independently identified. No hardware calibration or QPU claim.

The replay reuses the NATIVE01 dynamic trajectory evaluator with the old 10 classical bits, putting the two shorter estimates at offsets 0 and 5 and checking the unused bits stay zero. The previous 5-bit path-end baseline must reproduce the original six CZ counts. The matched ideal sham is a separately established diagnostic; no fresh hardware control is assumed here.

```sh
python -m pip install qiskit==2.6.2 numpy==2.3.5
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/toy_ec_notebook/native02/study.py --out /tmp/toy-ec-native02
```

Scope: all figures are CPU-only, for the seven-point synthetic group. A star is an abstract degree-three graph; no live Fez site mapping is claimed. Four wires are logical width, conservative depth is not scheduler duration, and a finite correctness or resource gate does not imply hardware feasibility. Standard semiclassical phase estimation is prior art. The finished order-finding paper stays unchanged.
