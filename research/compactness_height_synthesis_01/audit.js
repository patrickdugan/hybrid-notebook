"use strict";
const E = require("./engine.js");

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function runVojtaDomain() {
  const synthesis = [];
  for (const r of [2, 3, 4, 5]) {
    const naive = E.synthesizeVojtaNaive(r);
    const guided = E.synthesizeVojtaGuided(r);
    assert(naive.certified.offset === -(r * (r - 1)) / 2, `naive sharp offset for r=${r}`);
    assert(guided.certified.offset === -(r * (r - 1)) / 2, `guided sharp offset for r=${r}`);
    assert(guided.trials < naive.trials, `guided should beat naive for r=${r}`);
    synthesis.push({
      r,
      truncOrder: r - 1,
      sharpOffset: -(r * (r - 1)) / 2,
      naiveTrials: naive.trials,
      guidedTrials: guided.trials,
      trialReductionPct: Number((100 * (1 - guided.trials / naive.trials)).toFixed(2)),
      guidedTrace: guided.steps,
      certified: guided.certified,
    });
  }

  // Sharp Chebyshev extremal family: T_d^2 - (t^2 - 1) U_{d-1}^2 = 1 for d = 1..12
  const chebyshevSharp = [];
  for (let d = 1; d <= 12; d++) {
    const F = E.chebyshevTriple(d);
    const info = E.checkVojtaInstance(F, 1);
    assert(!info.wronskianZero, `Chebyshev d=${d} Wronskian nonzero`);
    assert(info.wronskianDividesExcess === true, `Chebyshev d=${d} Wronskian divides excess`);
    assert(info.maxDeg === 2 * d, `Chebyshev d=${d} maxDeg=2d`);
    assert(info.sumNTrunc === 2 * d + 1, `Chebyshev d=${d} rad=2d+1`);
    assert(info.maxDeg + 1 === info.sumNTrunc, `Chebyshev d=${d} exact Mason-Stothers equality`);
    chebyshevSharp.push({
      d,
      maxDeg: info.maxDeg,
      sumRadDeg: info.sumNTrunc,
      wronskianDeg: info.wronskianDeg,
      exactEquality: info.maxDeg + 1 === info.sumNTrunc,
    });
  }

  // Stress suite of non-degenerate coprime polynomial sums across r = 2, 3, 4, 5
  let stressChecked = 0;
  const stressByR = {};
  for (const r of [2, 3, 4, 5]) {
    let count = 0;
    let maxDegSeen = 0;
    let maxWronskianDeg = 0;
    for (let baseDeg = r; baseDeg <= r + 4; baseDeg++) {
      for (let shift = 0; shift < 3; shift++) {
        const F = [];
        let sum = E.pZero();
        for (let i = 0; i < r; i++) {
          // (t - (i + shift))^(baseDeg + i) -> distinct degrees & distinct roots -> W != 0 and coprime
          const fi = E.pPow(E.pFromInts([-(i + shift), 1]), baseDeg + i);
          F.push(fi);
          sum = E.pAdd(sum, fi);
        }
        F.push(E.pNeg(sum));
        const info = E.checkVojtaInstance(F, r - 1);
        assert(!info.wronskianZero, `stress r=${r} baseDeg=${baseDeg} shift=${shift} W != 0`);
        assert(info.wronskianDividesExcess === true, `stress divisibility`);
        assert(info.satisfiesBrownawellMasser === true, `stress Brownawell-Masser bound`);
        count++;
        stressChecked++;
        if (info.maxDeg > maxDegSeen) maxDegSeen = info.maxDeg;
        if (info.wronskianDeg > maxWronskianDeg) maxWronskianDeg = info.wronskianDeg;
      }
    }
    stressByR[r] = { instances: count, maxDegSeen, maxWronskianDeg, allDivisibilityPassed: true, allBoundsPassed: true };
  }

  return { synthesis, chebyshevSharp, stressChecked, stressByR };
}

function runTensorDomain() {
  const locusSynthesis = E.synthesizeTensorLocus();
  assert(locusSynthesis.guided.certified.loci[0] === "cayley_hyperdet", "tensor locus synthesized V(Det)");
  assert(locusSynthesis.guided.trials < locusSynthesis.naive.trials, "guided beats naive on tensor locus");

  // 1. Deterministic suite of 64 exact rank-2 integer tensors across GL_2 x GL_2 x GL_2 orbits
  //    (includes singular front-slice alpha=0 and alpha=gamma=0 cases!)
  let rank2Decomposed = 0;
  let alphaZeroCases = 0;
  let alphaGammaZeroCases = 0;
  const sampleCases = [
    [1, 0, 0, 0, 0, 0, 0, 1], // GHZ (alpha=0, gamma=0, beta=1)
    [0, 1, 0, 0, 0, 0, 1, 0], // swapped GHZ (alpha=0, gamma=0, beta=-1)
    [1, 0, 0, 1, 1, 0, 0, 2], // alpha=1, gamma=2, Det=1
    [2, 1, 1, 1, 1, 2, 1, 3], // generic positive square Det? We generate via rank2 directly!
  ];
  const rank2Orbits = [];
  // Generate 64 exact rank-2 integer tensors from integer factor pairs with det(u),det(v),det(w) != 0
  let seed = 1337;
  const nextInt = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed % 7) - 3; // in [-3, 3]
  };
  const explicitVectors = [
    // GHZ
    [[1, 0], [1, 0], [1, 0], [0, 1], [0, 1], [0, 1]],
    // Swapped GHZ
    [[1, 0], [1, 0], [0, 1], [0, 1], [0, 1], [1, 0]],
    // alpha = 0, gamma != 0 case: A0 = e0⊗e0 (rank 1), A1 = e0⊗e0 + e1⊗e1 (rank 2)
    [[1, 1], [1, 0], [1, 0], [0, 1], [0, 1], [0, 1]],
    // alpha != 0, gamma = 0 case
    [[1, 0], [1, 0], [1, 0], [1, 1], [0, 1], [0, 1]],
  ];
  function buildIntRank2([u1, v1, w1, u2, v2, w2]) {
    const t = [0, 0, 0, 0, 0, 0, 0, 0];
    const idx = (i, j, k) => i * 4 + j * 2 + k;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      t[idx(i, j, k)] = u1[i] * v1[j] * w1[k] + u2[i] * v2[j] * w2[k];
    }
    return t;
  }
  const vecSets = [...explicitVectors];
  while (vecSets.length < 64) {
    const u1 = [nextInt(), nextInt()], u2 = [nextInt(), nextInt()];
    const v1 = [nextInt(), nextInt()], v2 = [nextInt(), nextInt()];
    const w1 = [nextInt(), nextInt()], w2 = [nextInt(), nextInt()];
    const du = u1[0] * u2[1] - u1[1] * u2[0];
    const dv = v1[0] * v2[1] - v1[1] * v2[0];
    const dw = w1[0] * w2[1] - w1[1] * w2[0];
    if (du !== 0 && dv !== 0 && dw !== 0) vecSets.push([u1, v1, w1, u2, v2, w2]);
  }
  for (const vs of vecSets) {
    const T = buildIntRank2(vs);
    const alpha = BigInt(T[0]) * BigInt(T[3]) - BigInt(T[1]) * BigInt(T[2]);
    const gamma = BigInt(T[4]) * BigInt(T[7]) - BigInt(T[5]) * BigInt(T[6]);
    if (alpha === 0n && gamma === 0n) alphaGammaZeroCases++;
    else if (alpha === 0n) alphaZeroCases++;
    const res = E.decomposeRank2Exact(T);
    assert(res.ok === true, `exact rank-2 decomposition succeeded for ${JSON.stringify(T)}`);
    rank2Decomposed++;
    if (rank2Orbits.length < 4) rank2Orbits.push({ T, det: res.det, factorHeight: res.factorHeight });
  }
  void sampleCases;

  // 2. Border-rank-2 tangent family T_M = (M*e0 + e1)^3 - (M*e0)^3 approaching W-state on V(Det)
  //    T_M = [0, M^2, M^2, M, M^2, M, M, 1], scaled T_M / M^2 -> [0, 1, 1, 0, 1, 0, 0, 0] = W-state!
  //    Det(T_M) = M^6 => Det(T_M / M^2) = 1 / M^2 -> 0 while rational factor height grows as M -> infinity!
  const borderFamily = [];
  for (const M of [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]) {
    const Mb = BigInt(M);
    const TM = [0n, Mb * Mb, Mb * Mb, Mb, Mb * Mb, Mb, Mb, 1n];
    const res = E.decomposeRank2Exact(TM);
    assert(res.ok === true, `border-rank-2 M=${M} decomposed`);
    assert(BigInt(res.det) === Mb ** 6n, `Det(T_M) = M^6`);
    // Normalized factor height for T_M / M^2: dividing u_i by M^2 scales det/height by M
    borderFamily.push({
      M,
      detTM: res.det,
      scaledDetDenominator: (Mb * Mb).toString(),
      rawFactorHeight: res.factorHeight,
      approxErrorLinf: `1/${M}`,
    });
  }

  // 3. Provably non-rank-2-over-Q tensor controls
  const obstructedTensors = [
    { name: "W_state_tangent", T: [0, 1, 1, 0, 1, 0, 0, 0], expectedReason: "on_exceptional_locus_V(Det)", expectedDet: "0" },
    { name: "neg_det_real_rank3", T: [1, 0, 0, -1, 0, -1, -1, 0], expectedReason: "negative_hyperdeterminant", expectedDet: "-4" },
    { name: "nonsquare_det_5_Q_rank3", T: [1, 0, 0, 1, 0, 1, 1, 1], expectedReason: "nonsquare_hyperdeterminant_over_Q", expectedDet: "5" },
    { name: "nonsquare_det_8_Q_rank3", T: [1, 0, 0, 2, 0, 1, 1, 0], expectedReason: "nonsquare_hyperdeterminant_over_Q", expectedDet: "8" },
  ];
  const obstructionsVerified = [];
  for (const tc of obstructedTensors) {
    const res = E.decomposeRank2Exact(tc.T);
    assert(res.ok === false, `${tc.name} rejected as non-rank-2 over Q`);
    assert(res.reason === tc.expectedReason, `${tc.name} reason=${res.reason}`);
    assert(res.det === tc.expectedDet, `${tc.name} det=${res.det} expected=${tc.expectedDet}`);
    obstructionsVerified.push({ name: tc.name, det: res.det, reason: res.reason });
  }

  return {
    locusSynthesis,
    rank2Suite: {
      totalDecomposed: rank2Decomposed,
      alphaZeroCases,
      alphaGammaZeroCases,
      allReconstructionAndCayleyIdentitiesVerified: true,
      samples: rank2Orbits,
    },
    borderRank2Divergence: borderFamily,
    obstructionsVerified,
  };
}

function runNegativeControls() {
  const rejected = [];

  // Control 1: Reducible variety V(xy) join failure
  const Xpts = [];
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * y === 0) Xpts.push([x, y]);
  const z1Proper = Xpts.some(([x]) => x !== 0);
  const z2Proper = Xpts.some(([, y]) => y !== 0);
  const unionProper = Xpts.some(([x, y]) => x !== 0 && y !== 0);
  assert(z1Proper && z2Proper && !unionProper, "reducible variety V(xy) join breaks properness");
  rejected.push("reducible_variety_V(xy)_union_improper");

  // Control 2: Characteristic-p Frobenius escape (a = t^(p^k), b = 1, c = -(t+1)^(p^k) over F_p[t])
  const charPEscapes = [];
  for (const p of [2n, 3n, 5n, 7n]) {
    for (const k of [1, 2]) {
      const deg = Number(p ** BigInt(k));
      const a = E.fpPow([0n, 1n], deg, p);
      const b = [1n];
      const W = E.fpWronskian2(a, b, p);
      assert(W.length === 0, `char p=${p} k=${k} Wronskian vanishes identically`);
      assert(a.length - 1 === deg && deg >= 2, `char p=${p} k=${k} non-constant degree ${deg}`);
      charPEscapes.push({ p: Number(p), k, degree: deg, radDeg: 2, wronskianIdenticallyZero: true });
    }
  }
  rejected.push("char_p_frobenius_wronskian_vanishes");

  // Control 3: Missing subsum exceptional locus on r = 3, 4, 5
  const subsumRefutations = [];
  for (const r of [3, 4, 5]) {
    const ref = E.refuteVojtaCandidate(r, ["const"], 1, 20);
    assert(ref && ref.kind === "pair_subsum_escape", `r=${r} const-only locus refuted by pair subsum`);
    assert(ref.maxDeg > ref.bound, `r=${r} escaping height exceeds bound`);
    subsumRefutations.push({ r, n: ref.n, maxDeg: ref.maxDeg, sumN: ref.sumN, bound: ref.bound });
  }
  rejected.push("missing_subsum_locus_unbounded_escape");

  // Control 4: Tightening Mason-Stothers offset from -1 to -2 refuted by Chebyshev at EVERY degree
  const sharpRef = E.refuteVojtaCandidate(2, ["const"], 1, -2);
  assert(sharpRef && sharpRef.kind === "sharpness_counterexample", "offset -2 refuted by Chebyshev");
  rejected.push("tightened_mason_stothers_offset_minus_2");

  // Control 5: Independent certificate verifier rejects invalid candidates
  const badCandidates = [
    ["r=2 empty locus", () => E.verifyVojtaCertificate(2, ["empty"], 1, -1)],
    ["r=3 const-only locus", () => E.verifyVojtaCertificate(3, ["const"], 1, -3)],
    ["r=3 pair_subsum-only locus", () => E.verifyVojtaCertificate(3, ["pair_subsum"], 1, -3)],
    ["r=4 proper_subsum-only locus", () => E.verifyVojtaCertificate(4, ["proper_subsum"], 1, -6)],
    ["r=2 slope 0", () => E.verifyVojtaCertificate(2, ["wronskian"], 0, 10)],
    ["r=2 offset -2", () => E.verifyVojtaCertificate(2, ["wronskian"], 1, -2)],
    ["r=3 offset -4", () => E.verifyVojtaCertificate(3, ["wronskian"], 1, -4)],
    ["r=5 offset -11", () => E.verifyVojtaCertificate(5, ["wronskian"], 1, -11)],
  ];
  for (const [label, fn] of badCandidates) {
    const res = fn();
    assert(res.ok === false, `certificate verifier must reject: ${label}`);
    rejected.push(`verifier_reject:${label}`);
  }

  return {
    status: "CHS01_NEGATIVE_CONTROLS_PASS",
    rejectedCount: rejected.length,
    rejected,
    charPEscapes,
    subsumRefutations,
    sharpnessRefutation: sharpRef,
  };
}

function main() {
  const vojta = runVojtaDomain();
  const tensor = runTensorDomain();
  const controls = runNegativeControls();

  const receipt = {
    status: "CHS01_AUDIT_PASS",
    version: 1,
    domainA_functionFieldVojta: vojta,
    domainB_cayleyTensorLocus: tensor,
    negativeControls: controls,
    summary: {
      vojtaRanksSynthesized: [2, 3, 4, 5],
      chebyshevSharpEqualities: vojta.chebyshevSharp.length,
      vojtaStressInstances: vojta.stressChecked,
      exactRank2TensorsDecomposed: tensor.rank2Suite.totalDecomposed,
      borderRank2PointsVerified: tensor.borderRank2Divergence.length,
      tensorObstructionsVerified: tensor.obstructionsVerified.length,
      negativeControlsRejected: controls.rejectedCount,
    },
  };
  process.stdout.write(JSON.stringify(receipt, null, 2) + "\n");
}

main();
