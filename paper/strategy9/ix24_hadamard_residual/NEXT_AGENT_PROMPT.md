# IX-25 handoff: compile and cost the Hadamard residual experiment

Work in patrickdugan/semaev-index-calculus. Build the next CPU research bundle and push it with a stacked draft PR. The task ends with a reproducible native circuit comparison and a frozen prospective hardware plan. QPU usage for this task is zero.

## Pinned inputs

- IX-24 mathematical and executed CPU bundle: https://github.com/patrickdugan/semaev-index-calculus/tree/87957676d594ad03e2901afbc9b7426f50dcbfe8/paper/strategy9/ix24_hadamard_residual
- Hadamard source: https://github.com/patrickdugan/tensor-lab/tree/14e902728a77fe5fdb6a8292664e415a1d042151/experiments/hadamard_qft
- IX-23 linear quotient: https://github.com/patrickdugan/semaev-index-calculus/tree/7cb7cfcaedc7614b7454e1cca39d5dc252bf1156/paper/strategy9/ix23_linear_quotient
- IX-22 hardware diagnosis: https://github.com/patrickdugan/semaev-index-calculus/blob/77b7c8b0e9755c4240278a70de939dd422f71255/paper/strategy9/ix22_nonlinear_quantum_hybrid/single_mark_diagnosis.md

Read the IX-24 README, SOURCE_PINS.json and PREPARATIONS.json. Replay both audit.py and pilot.py with --check before building circuits. Base the new branch on the current IX-24 research head and record its exact SHA. Preserve the existing research stack and local work.

## Objective

Implement the access that IX-24 now specifies: prepare a normalized defect with a public short circuit, preserve its phase during controlled use, and compare the complete residual experiment with direct event estimation. The original two-qubit fixture has the exact classical solution p(theta)=1/2+sin(theta)/4. Use it to validate compilation and statistical analysis.

The broader research objective is a residual compiler whose classical proxy and local defect geometry come from the Hadamard shell or coset model. Every proposed extension must account for the terminal event contraction, the defect preparation and its propagated suffix.

## 1. Compile the explicit fixture

Use little-endian data qubits q0,q1. Start in |++>, apply diag(1,1,1,exp(i theta)), and measure the positive-Y event on q0. Readout can apply S-dagger then H to q0 and accept zero.

The normalized defect state is

    eta = (-|00> - |01> - |10> + 3|11>) / (2 sqrt(3)).

PREPARATIONS.json supplies its four-Ry, two-CX circuit and global phase pi. Verify the complete two-qubit unitary against the archived matrix.

For each theta in {0, pi/8, -pi/8, pi/2, pi}, retain

    z = (3 + exp(i theta))/4
    r = abs(z)
    alpha = abs(exp(i theta)-1) sqrt(3)/4
    a_c = 1/2
    R = (1+r) alpha/2.

The normalized proxy preparation carries phase z/r. The normalized defect carries phase (exp(i theta)-1)/abs(exp(i theta)-1), in addition to the global phase already stored in its preparation. Omit the zero-residual branch at theta=0.

Build the direct event circuit and both tagged overlap circuits, using W=Y on q0. Their mixture weights are 1/(1+r) and r/(1+r).

Also build one coherent mixture preparation for amplitude estimation. A separate branch selector can make this a four-qubit circuit with two data qubits, a Hadamard tag and the selector. Record its actual width. Classical selection between the two three-qubit tests supports repeated-shot estimation; an amplitude-estimation preparation requires coherent selection and its inverse.

## 2. Verify phase-sensitive behavior

Check every column of each small preparation unitary and compare each accepted flag probability with the archived formulas. Verify the complete coherent mixture and its inverse, including the relative phase on controlled branches.

Keep the deliberately dropped-pi-phase variant as a CPU regression. It must reproduce the archived sign reversal. The five angles include a zero control and opposite signed corrections.

At theta=pi/8, the expected values are

    p = 0.5956708580912722
    R = 0.16773874613324086
    h = 0.7851781722968094.

Retain the amplitude-estimation powers 0,1,2 as an initial finite schedule. Validate their ideal flags from the actual preparation operator before fitting data. Separate the estimation grid error from stochastic error.

## 3. Charge complete native resources

Transpile the direct event circuit, each tagged test and the coherent mixture against the same backend target. Current backend metadata may be read and archived for this CPU task. Freeze layout choices, seeds and objective before comparing results.

Report all active qubits, native CZ count, one-qubit pulses, depth, scheduled duration and initial/final readout mapping. Include controlled preparation, weighted selection, inverse operations, event reflection, zero reflection and cleanup in each amplified circuit. The two-CX component recipe is a count for the unconditioned defect preparation.

For each method, report cost per shot and shot-weighted cost over the declared schedule. Compute the ideal variance or RMSE at equal shot budgets and at equal native two-qubit exposure. Label those cost models explicitly. An archived calibration model can supply a sensitivity study; its fit to new outcomes would require new evidence.

## 4. Carry the Hadamard construction into the compiler interface

Represent a local defect by its step index, exact symbolic support description, complex phase, norm or upper bound, preparation circuit, and remaining unitary suffix. The proxy update must retain its norm.

Start with residue-defined partial phase masks, where

    d = (exp(i theta)-1) sqrt(f(1-f)) eta
    eta = sqrt(1-f)|C> - sqrt(f)|A\C>.

Provide the support preparations and their coherent combination. Include their construction time and workspace in the ledger. For a compressed terminal event, charge the computation of B-dagger Pi B.

Merge contributions only when their complete prepared states agree, including suffix and phase convention. Preserve the difference between actual final-state leakage and loss from repeated projection. The IX-24 accumulation regression remains a required test.

For a workload inside the Hadamard operator class, use the actual pinned HAD-QFT-18 aggregated sweep as the classical comparator. Archive the exact imported files and their hashes. An additional structured multi-layer workload is useful when its support and event access can be implemented explicitly; report a construction failure with its cost when that interface cannot be supplied.

## 5. Compare estimators under their stated access

Keep the exact symbolic answer for the two-qubit fixture as the classical reference. For the IX-17 Boolean fixture, retain the coupled classical residual baseline with its conditional-preparation charge.

Repeated Hadamard measurements are quantum shots with classical aggregation. A purely classical sampler for a general overlap needs its own implementation.

For a signed envelope R, propagate flag bias beta and statistical error eta as 2R(beta+eta), then add error in the classical offset, weights and omitted terms. Compare full-state and defect-pair estimators using their complete native preparation costs. Short noisy amplitude-estimation schedules need empirical bias and coverage checks in CPU noise simulations.

Record cases where the certified classical residual bound already meets the desired event accuracy. Their completion path uses the classical offset.

## Deliverables

Create paper/strategy9/ix25_hadamard_native with circuit builders, unitary and statevector checks, QPY or equivalent circuit artifacts, frozen native resource tables, estimator code and a concise report. Add replay CI.

Include a prospective one-job hardware plan with a fixed circuit list, equal shot counts where required by the IBM client, declared endpoints, estimated usage and a proposed ceiling. The last reported account balance was 140 seconds; live availability has not been checked by IX-24. Keep the task's execution record at zero QPU seconds.

Push the branch and open a draft PR stacked on IX-24. The completion message must include the exact head SHA, commit-pinned bundle URI, replay status, the complete cost comparison and the phase-preservation result.
