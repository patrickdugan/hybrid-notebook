# QTP-01: Quantum readout for a compact next-token predictor

**Status: proposal only.** CPU-first, synthetic-data pilot. No hardware submission, model download, training, or result is implied.

The follow-up [QTP-02 experiment](phase_mixer/REPORT.md) tests a two-qubit phase readout on four synthetic direction tokens. It includes a [frozen protocol](phase_mixer/PROTOCOL.md), matched classical controls, simulation results and a hardware budget check. The search proposal below remains open.

[QTP-03](phase_mixer/qtp03/QTP-03.md) repeats the CPU comparison over 32 paired starts and three fresh confirmation splits. Phase beat the tanh mixer. Its estimated lead over the matched sine mixer was 0.44 percentage points with a 95% interval spanning zero.

## Hypothesis

A compact executable recurrent state might support candidate-by-candidate next-token scoring without first materializing a full logit vector. Test whether quantum search can reduce the cost of **greedy token selection** from that state. This is not a proposal to accelerate the full forward pass, replace sampling, or claim an advantage from qubit count or oracle-query count alone.

The upstream state fixture is [BPD LVMI-02](https://github.com/MoralityLabAI/BPD/tree/2aeb7e100130a404a17641c2dfd9247430383314/research/lean_mechinterp/lvmi02). Take the executable transition idea from [Cyborg Language Models](https://miv.name/clm-website/), but qualify a small stateful transition against the frozen BPD model first. If the state surrogate fails the upstream continuation/reset tests, keep QTP as an independent synthetic oracle fixture and make no model-transfer claim.

## Compare these paths

1. **Exact reference.** Freeze a 32- or 64-token synthetic vocabulary, disjoint task roots/prefixes, tie order, and an integer score function `score(state, token_id)`. Use exhaustive CPU scoring to establish the true greedy token for this oracle. Separately record the native frozen model’s greedy token. Include tied, low-margin, and out-of-family cases; do not hard-code marked answers.
2. **Classical shortcuts.** Use a shortlist or indexed lookup on the same inputs and score function. Charge shortlist construction, reference verification, uncertainty handling, and fallback. Match candidate support wherever claiming a backend-only comparison.
3. **Quantum candidate.** Use ideal CPU simulation or resource accounting for [Dürr–Høyer minimum finding](https://arxiv.org/abs/quant-ph/9607014) on negated integer scores. The oracle must compute a candidate’s score from the frozen state and token ID, with a reversible comparison and clean scratch. No lookup of precomputed per-prefix logits or winners. If ideal simulation is too large, preserve a smaller exact fixture and report the larger case as compile-only, not simulated.

Compare at equal probability of returning the correct greedy token. An approximate scorer with uniform error at most `ε` preserves a unique native winner when the native top-two gap exceeds `2ε`; report how such a bound is obtained, not just the observed margin. A predicate passing one candidate does not certify maximality. Keep exact-search fallbacks or report probabilistic errors explicitly.

## Where a Fourier step belongs

A shell transform is an **optional, separately tested** indexing or mixing step. Only add it if a pinned task and scorer exhibit real token-class structure. Test the same grouping classically, check whether it preserves winners on fresh cases, and charge both basis preparation and readout. The [RTG shell paper](https://redteamgladiatorics.org/papers/recursive-shell-qft-ibm-hardware.pdf) addresses its encoded symmetry sector, not an arbitrary vocabulary.

## Results and stop rule

Report agreement with the exhaustive oracle separately from agreement with the native model; low-margin failures, p50/p95 time to a correct token, state extraction and preparation, score-evaluation and uncompute costs, circuit width/depth, measurements/repetitions, and fallback rate. A simulator’s wall time is not a hardware runtime estimate. Include one-off and amortized costs. For any future end-to-end decoding claim, compare with [classical speculative decoding](https://arxiv.org/abs/2211.17192) when a verified drafter is available.

If the scorer first needs full native logits, the surrogate fails behavioral transfer, or the resource comparison has no plausible advantage over the strongest classical route, record the negative finding and do not spend QPU time. If a later physical experiment is explicitly authorized, freeze the minimal circuit, conditions, and resource cap before submitting. Keep this lane separate from [Grover MCP context-bundle search](https://github.com/patrickdugan/QuantumBlot/tree/30d290db7df7b61d7e8748c6f868be36b471e543/experiments/grover_mcp_context), which returns a verified evidence bundle rather than a next token.
