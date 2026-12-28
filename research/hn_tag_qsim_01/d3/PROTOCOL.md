# Fez D3 preregistration · Four-spin mean X

Does the [D2](../d2/README.md) phase signature transfer to the original two-kick observable? The primary path A is 0–1–2–3. Path B is 6–7–8–9, a simultaneous study control measured in separate circuits. All decisions use fresh data. Historical values cannot qualify a path for recovery.

## Intervention and predictions

Replay [strong-4-2-X](../pilot/strong-4-2-X.qasm) with no routing or gate optimization. Each science circuit contains 12 CZs. Use the positive small-angle representatives from the rotation-supported rows of [D2](../d2/models.csv) on logical site 1 only. A uses 0.196350 rad per left CZ and 0.058291 per right CZ. B uses 0.174874 per left CZ. Skip the unresolved right edge on B. The [plan](plan.json) gives full precision, both predictions per arm, all register mappings and circuit hashes.

* **Bare** repeats the pilot.
* **Minus** inserts virtual RZ(−θ) on the target immediately after each supported CZ. **Plus** inserts RZ(+θ) at identical positions. All three have matched nominal duration. Both signs change the noiseless circuit.
* **Echo** replaces the second CZ in each supported pair by X on the target, CZ, X on the target and RZ(π) on its partner. Conjugating CZ by X adds Z on the partner, which the frame change cancels up to global phase. **Sham** puts both X pulses after that CZ. Both arms use identical two-wire barriers enclosing the replacement and equal target durations, with eight added X pulses on A and four on B. Pulse placement and idle exposure can still matter.

Compute noiseless and illustrative D2 predictions by exact statevector simulation. The latter insert +θ after every supported physical CZ, before subsequent pulses, without decay, state dependence or readout error. Minus must reverse this surrogate. Bare, echo and sham must have the same noiseless unitary. Intervening rotations prevent a general guarantee of echo cancellation. D2 used excited neighbors and even depths, so phases are conditional and ambiguous modulo π. No D3 parameter fitting. Compare measured and predicted shifts descriptively. Recovery of this scalar alone cannot identify a microscopic error or demonstrate state recovery.

## Sampling and decision

Four blocks each contain both layouts, five arms with direct and terminal all-X inverted readout, plus all-zero and all-one preparation controls on each layout. Shuffle blocks 1 and 3 independently with seed 73111, reverse each for its successor. Request 3,072 shots per circuit, 96 circuits in one SamplerV2 job. No twirling or automatic dynamical decoupling. Use all 294,912 shots or report an incomplete run. Verify supported gates, matched durations, live 68 ns CZ and 24 ns X, active ibm_fez, unique pinned Open instance, no pending jobs, at least 135 free seconds and 2.25 remaining RU, quick and duration-based estimates within 135 s and a 135 s execution cap. No repeat submission or paid fallback.

Primary value is direct mean X, the average of 1 − popcount(bits)/2 over 12,288 shots per arm. Target 0.264465030316032. Use the original absolute tolerance 0.12. Terminals with inverted readout contribute only to descriptive half-differences (direct minus inverted)/2. Report per-site results, basis errors and block means to expose assignment bias and drift. No correction or block selection.

Assuming independent bounded shots, use a joint 95% Hoeffding screen over 26 quantities. For ten direct means use h = sqrt(2 log(2·26/0.05)/12288). For each of eight treatment comparisons (two paths × two treatments × bare and respective control), include both sum and difference of the centered means with radius sqrt(2) h. The gain |control − target| − |treatment − target| has this same radius since it is the maximum of the minima of those two quantities and of their negations, a 1-Lipschitz function in the maximum norm. Shared controls require no independence between contrasts. Temporal dependence within the data could invalidate these bounds.

* Pass if absolute error plus h ≤ 0.12. Fail if error minus h > 0.12. Otherwise report unresolved.
* A threshold crossing requires a fresh bare failure and treatment pass on that path. Call recovery only with that crossing and strictly positive lower gain bounds against both bare and the corresponding control. A passing or unresolved bare result prevents a recovery claim. B cannot rescue a negative A result.

Run `python d3/design.py` and `python d3/test_d3.py` from the study directory to verify the locked inputs and synthetic decisions offline.
