# APP04D/E/F: native parity-sector result and conditional four-arm planning

Original exact-head `b714a6c15a665a4f1be2259546fe72961a2e52a6`, [run 48066965797](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48066965797), job 147479398817. The parent CPU replay passed, byte-identical receipt (3910 float fields zero difference). Native compilation itself completed: no failures, all three resource gates true, 4608 matrix/probability checks, 48 QPY roundtrips, max error 2.545188117213641e-15. Workflow failed AFTER compilation in verify.py with KeyError 'qiskit'. The runner installed Qiskit 2.6.2 and native.py asserts that version before compilation. The original receipt writer omitted the field. Preserve the failure and raw receipt: original [artifact 16170012780](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48066965797/artifacts/16170012780), exact ZIP SHA256 87c0cbe33449005c2c3873a2a70a6f3109862c6c0d50a7f73288b45306405867, matches GitHub digest; inner native SHA256 4efe600556c121786b9c80d7b218a8dd8ee2cc0591df7aaad5d37d7a0f9bcbc0. Archived losslessly as original-native.zip.b64. Original native JSON not rewritten. Metadata-only repair `47b0d6801aca99f1f110598be68828a04252b76e` adds `'qiskit':__version__`; verifier's native source hash updated at `fc76bc94f6faa1335ddd85d6796015ea59448980`. No changes to circuit construction, resource gates or registered decision rules. Corrected hosted results must be checked separately.

Independent local receipt readback checks every selected seed, both trials for all 24 rows (16 integrated, eight isolated), width/CZ predicates, exact hashes and original gate vector; QPY byte objects not archived, only roundtrip and hash receipts. This is not a separate native compilation. Other original exact-head workflows (48066965601, 48066965815, 48066965635) passed. No applicable AGENTS.md at checked ancestor paths.

## Historical local native ledger

Selected lowest CZ, then worst-path instruction count, then seed. Identical selected counts/depth for both synthetic phase binds. All arms use their specified active widths.

| Arm | Wires | CZ | SDK depth |
|---|---:|---:|---:|
| Full coherent |7|169|489|
| Encoded coherent |6|129|430|
| Full recycled |5|140|452|
| Encoded recycled |4|103|373|
| Full recycled, full-word correction or sham |5|155|530|
| Encoded recycled, full-word correction or sham |4|107|398|

Isolated controlled multiplier powers use 31/28/31/28 CZ full vs 21/18/21/18 encoded. Encoded recycled 103 vs matched coherent169 is a 39.05% CZ reduction, and vs matched recycled140 is 26.43%. Width 7->4 is 42.86%; 5->4 is 20%. The earlier actual manuscript's 157/128 CZ counts used different compiled full-register artifacts; 103 is 19.53% fewer than 128 but this is NOT a matched hardware comparison. All counts describe a historical local topology; depth is SDK depth, not actual dynamic pulse duration. Fixed odd-parity sector equivalence is restricted to the public finite toy permutation; arbitrary full-space or parity-changing physical noise is excluded. No actual four-wire hardware result.

## Frozen conditional planning

New `FACTORIAL_PROTOCOL.md` committed at 68ecf2906d411d3196e26d6afaa1981c596bf42c and exact `factorial_plan.py` at 75e17306d0e31eed58219a00133034adb44e39d3 before numerical execution. Python/NumPy/SciPy, independent iid Bernoulli planning model only. Nine predeclared scenarios, seven shot counts per arm, 63 records. Code uses integer count cutoffs and cumulative binomial probabilities, 79,137 brute predicate checks at smaller n, maximum brute discrepancy 8.6736e-19. Two local executions byte-identical, full receipt SHA256 322a13144f772e6b50696f6b6f8063f8beedc3480b284711f327ed2a925a08bd. All predeclared null/harm sanity checks pass; maximum relevant conditional advancement probabilities across tested sample sizes for five-v-seven boundary .00262023, four-v-seven boundary .00262023, four-floor boundary .00028172, four-harm .000000332, four-v-five boundary .00170641. These checks complement the mathematical IUT argument, not a proof about dependent hardware shots. No fitting of physical four-wire rates. Raw bins 5,6,10,11 unchanged. No correction needed for this prospective uncorrected width comparison. Six-wire arm is descriptive factorial control, not part of a separate confirmatory test.

Conditional power if p7=672/2048=.328125, p5=p4=580/2048=.283203125:

| n per algorithm arm | Five vs seven primary | Add four vs seven | Add four vs five at margin -.025 |
|---:|---:|---:|---:|
|2048|.277835|.134330|.009637|
|4096|.617079|.461418|.180223|
|8192|.935706|.889731|.724826|
|16384|.999443|.998915|.988643|

The stronger extra margin may be impractical at actual rates. If p4=p5-.02, even n32768 gives .558424 power for the second joint gate and .081888 for the incremental gate. If p4=.31 with old p7/p5, n8192 gives .935706 for extension and .935703 for strict gate. If p5=p4=.33, n2048 gives .992076 extension but only .177362 strict; n16384 gives .986606 strict. Do not interpret these hypothetical rates as evidence of device improvement. At n16384 four algorithms use 65536 shots; provisional two-window, two-control-per-design per-window count 16384 additional shots, total 81920. Compile mapped coherent endpoint controls and recycled feedback controls, verify actual scheduling/width/readout and conservative billing before deciding on any real roster. No budget estimate from depth or CZ. The previous APP03 correction prerequisites remain mandatory for any actual corrected arm; four-arm uncorrected design is a separately registered proposal, not a change to the failed prior experiment. Last recorded 66s balance/64s reserve, live unknown. Zero QPU usage. Reproduce `python factorial_plan.py --out /tmp/factorial.json` and `python verify_factorial_hosted.py --fresh /tmp/factorial.json`; optional `--native` for corrected native receipt. Source/receipt pins and original hosted artifact checked before publication.
